import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { STATE_COUNT } from "../src/lib/engine/pt";
import { formatINR } from "../src/lib/format";
import { US_STATE_NAMES } from "../src/lib/rules/non-indian-markers";
import { PT, RULE_META } from "../src/lib/rules/rule-pack";
import { INDIAN_STATE_CODES, INDIAN_STATES, isIndianStateCode } from "../src/lib/rules/states";

const ROOT = process.cwd();

function listTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listTsFiles(full));
    else if (entry.endsWith(".ts") || entry.endsWith(".tsx")) out.push(full);
  }
  return out;
}

/** Engine + rule-pack source files, excluding the jurisdiction denylist itself. */
function scannedSources(): { file: string; content: string }[] {
  const files = [
    ...listTsFiles(resolve(ROOT, "src/lib/engine")),
    ...listTsFiles(resolve(ROOT, "src/lib/rules")),
  ].filter((f) => !f.endsWith("non-indian-markers.ts"));
  return files.map((file) => ({ file: relative(ROOT, file), content: readFileSync(file, "utf8") }));
}

describe("India-only guardrails (enforced by tests, not promises)", () => {
  it("has no non-Indian law, currency, agency or state names in engine/rules", () => {
    const forbidden: { id: string; pattern: RegExp }[] = [
      { id: "USD", pattern: /\bUSD\b/ },
      { id: "US$", pattern: /US\$/ },
      { id: "dollar amount", pattern: /\$\s?\d/ },
      { id: "United States", pattern: /\bUnited States\b/i },
      { id: "USA", pattern: /\bU\.?S\.?A\.?\b/ },
      { id: "US acronym", pattern: /\bUS\b/ },
      { id: "FLSA", pattern: /\bFLSA\b/ },
      { id: "FICA", pattern: /\bFICA\b/ },
      { id: "IRS", pattern: /\bIRS\b/ },
      { id: "W-2", pattern: /\bW-2\b/ },
      { id: "401(k)", pattern: /\b401\(k\)\b/i },
      { id: "SSN", pattern: /\bSSN\b/ },
      { id: "state income tax", pattern: /\bstate income tax\b/i },
      { id: "en-US locale", pattern: /en-US/ },
    ];
    const sources = scannedSources();
    expect(sources.length).toBeGreaterThanOrEqual(12);
    for (const { file, content } of sources) {
      for (const rule of forbidden) {
        expect(rule.pattern.test(content), `${rule.id} found in ${file}`).toBe(false);
      }
      for (const stateName of US_STATE_NAMES) {
        const pattern = new RegExp(`\\b${stateName}\\b`, "i");
        expect(pattern.test(content), `US state "${stateName}" found in ${file}`).toBe(false);
      }
    }
  });

  it("contains no sample names or sample amounts in engine/rules (anti-hardcoding)", () => {
    const sampleTokens = [
      "northstar",
      "analytics",
      "1,96,692",
      "196692",
      "47,640",
      "47640",
      "52,150",
      "52150",
      "1,50,000",
      "150000",
      "6,427",
    ];
    for (const { file, content } of scannedSources()) {
      const lower = content.toLowerCase();
      for (const token of sampleTokens) {
        expect(lower.includes(token), `sample token "${token}" found in ${file}`).toBe(false);
      }
    }
  });

  it("has valid, dated and cited metadata for every rule", () => {
    for (const [key, meta] of Object.entries(RULE_META)) {
      expect(meta.id, key).toBe(key);
      expect(meta.title.length, key).toBeGreaterThan(3);
      expect(meta.effectiveFrom, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(meta.sourceUrl, key).toMatch(/^https?:\/\//);
      expect(["high", "medium", "low"], key).toContain(meta.confidence);
    }
    expect(Object.keys(RULE_META).length).toBeGreaterThanOrEqual(20);
  });

  it("uses only Indian states and UTs in the picker and PT rule pack", () => {
    expect(INDIAN_STATES).toHaveLength(36);
    expect(STATE_COUNT).toBe(36);
    expect(new Set(INDIAN_STATE_CODES).size).toBe(36);
    const indianNames = new Set<string>(INDIAN_STATES.map((s) => s.name));
    for (const usState of US_STATE_NAMES) {
      expect(indianNames.has(usState)).toBe(false);
    }
    expect(INDIAN_STATE_CODES).toContain("DL");
    expect(INDIAN_STATE_CODES).toContain("KA");
    expect(INDIAN_STATE_CODES).toContain("LA"); // Ladakh
    expect(INDIAN_STATE_CODES).not.toContain("CA");
    expect(INDIAN_STATE_CODES).not.toContain("NY");
    expect(INDIAN_STATE_CODES).not.toContain("TX");

    for (const code of PT.nilVerifiedError) expect(isIndianStateCode(code)).toBe(true);
    for (const code of PT.nilLikely) expect(isIndianStateCode(code)).toBe(true);
  });

  it("formats every fixture amount as ₹ with en-IN grouping, never en-US", () => {
    expect(formatINR(10_000_000)).toBe("₹1,00,000");
    expect(formatINR(120_000_000)).toBe("₹12,00,000");
    expect(formatINR(2_419_846)).toBe("₹24,198");
    const enUs = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(100_000);
    expect(formatINR(10_000_000)).not.toBe(enUs);
    expect(formatINR(10_000_000).startsWith("₹")).toBe(true);
    expect(formatINR(10_000_000)).not.toContain("$");
  });

  it("rule pack IDs are unique and cover every P0 rule family", () => {
    const ids = Object.values(RULE_META).map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const required of [
      "WAGE_50_2019",
      "PF_CEILING_2026_09_17",
      "PF_SPLIT_2026_09",
      "ESI_2026_11_21",
      "PT_KA",
      "PT_MH",
      "PT_WB",
      "PT_AP_TG",
      "PT_TN",
      "PT_NIL",
      "GRATUITY",
      "TDS_SANITY_2026_27",
      "NET_ARITH",
      "OFFER_CTC_ARITH",
      "CLAUSE_BOND",
      "CLAUSE_CLAWBACK",
      "CLAUSE_NOTICE",
      "CLAUSE_PROBATION",
      "CLAUSE_NON_COMPETE",
      "CLAUSE_VARIABLE",
      "CLAUSE_RELOCATION",
      "CLAUSE_ESOP",
      "CLAUSE_BGV",
    ]) {
      expect(ids).toContain(required);
    }
  });
});
