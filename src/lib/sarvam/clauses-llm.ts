/**
 * Optional Sarvam 105B clause extraction. The LLM only reads and quotes clause facts;
 * it never computes money. Quotes are verified against the parsed document and dropped
 * when they do not match. Regex extraction always runs as the fallback and fills gaps.
 */

import { verifyQuote, type ClauseFields, type ClauseRecord, type ClauseType } from "../engine/clauses";
import { rupeesNumberToPaise } from "../extract/fields";
import { extractClauseRecordsRegex } from "../extract/clauses-regex";
import { redactPII } from "../privacy";
import { chatJSON, isSarvamConfigured, SarvamError } from "./client";

const CLAUSE_TYPES: ClauseType[] = [
  "bond",
  "clawback",
  "notice",
  "probation",
  "non_compete",
  "variable",
  "relocation",
  "esop",
  "bgv",
];

interface RawLlmClause {
  type?: unknown;
  quote?: unknown;
  amountRupees?: unknown;
  months?: unknown;
  noticeDays?: unknown;
  probationNoticeDays?: unknown;
  probationMonths?: unknown;
  trainingCostStated?: unknown;
  trainingCostRupees?: unknown;
  recoveryBasis?: unknown;
  clawbackType?: unknown;
  clawbackOnEmployerTermination?: unknown;
  extendableOnce?: unknown;
  extensionUnlimited?: unknown;
  postEmployment?: unknown;
  variablePercent?: unknown;
  discretionary?: unknown;
  minimumGuaranteed?: unknown;
  proRata?: unknown;
  buyoutUncapped?: unknown;
  vestingMonths?: unknown;
  cliffMonths?: unknown;
  anyDiscrepancyTermination?: unknown;
}

function num(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) return undefined;
  return value;
}

function bool(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function money(value: unknown): number | undefined {
  const rupees = num(value, 0, 1_000_000_000);
  return rupees === undefined ? undefined : rupeesNumberToPaise(rupees);
}

function enumValue<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

function toClauseRecord(raw: RawLlmClause, docText: string): ClauseRecord | null {
  if (typeof raw.type !== "string" || !CLAUSE_TYPES.includes(raw.type as ClauseType)) return null;
  const type = raw.type as ClauseType;
  if (typeof raw.quote !== "string") return null;
  const quote = raw.quote.replace(/\s+/g, " ").trim();
  if (quote.length < 12 || quote.length > 700) return null;
  if (verifyQuote(quote, docText) === "rejected") return null;

  const fields: ClauseFields = {};
  const months = num(raw.months, 1, 120);
  const amountPaise = money(raw.amountRupees);

  switch (type) {
    case "bond": {
      if (amountPaise !== undefined) fields.amountPaise = amountPaise;
      if (months !== undefined) fields.months = months;
      const tcStated = bool(raw.trainingCostStated);
      if (tcStated !== undefined) fields.trainingCostStated = tcStated;
      const tc = money(raw.trainingCostRupees);
      if (tc !== undefined) fields.trainingCostPaise = tc;
      const basis = enumValue(raw.recoveryBasis, ["gross", "net", "unknown"] as const);
      if (basis) fields.recoveryBasis = basis;
      break;
    }
    case "clawback": {
      if (amountPaise !== undefined) fields.bonusAmountPaise = amountPaise;
      if (months !== undefined) fields.months = months;
      const clawbackType = enumValue(raw.clawbackType, ["all_or_nothing", "pro_rata"] as const);
      if (clawbackType) fields.clawbackType = clawbackType;
      const onEmployer = bool(raw.clawbackOnEmployerTermination);
      if (onEmployer !== undefined) fields.clawbackOnEmployerTermination = onEmployer;
      const basis = enumValue(raw.recoveryBasis, ["gross", "net"] as const);
      if (basis) fields.recoveryBasis = basis;
      break;
    }
    case "notice": {
      const days = num(raw.noticeDays, 1, 365);
      const probationDays = num(raw.probationNoticeDays, 1, 365);
      if (days !== undefined) fields.noticeDays = days;
      if (probationDays !== undefined) fields.probationNoticeDays = probationDays;
      const buyout = bool(raw.buyoutUncapped);
      if (buyout !== undefined) fields.buyoutUncapped = buyout;
      break;
    }
    case "probation": {
      const probationMonths = num(raw.probationMonths, 1, 24);
      if (probationMonths !== undefined) fields.probationMonths = probationMonths;
      const once = bool(raw.extendableOnce);
      if (once !== undefined) fields.probationExtendableOnce = once;
      const unlimited = bool(raw.extensionUnlimited);
      if (unlimited !== undefined) fields.probationExtensionUnlimited = unlimited;
      break;
    }
    case "non_compete": {
      if (months !== undefined) fields.months = months;
      const post = bool(raw.postEmployment);
      if (post !== undefined) fields.postEmployment = post;
      break;
    }
    case "variable": {
      const pct = num(raw.variablePercent, 0, 100);
      if (pct !== undefined) fields.variablePercentBps = Math.round(pct * 100);
      const discretionary = bool(raw.discretionary);
      if (discretionary !== undefined) fields.variableDiscretionary = discretionary;
      const minimum = bool(raw.minimumGuaranteed);
      if (minimum !== undefined) fields.variableMinimumGuaranteed = minimum;
      const proRata = bool(raw.proRata);
      if (proRata !== undefined) fields.proRata = proRata;
      break;
    }
    case "relocation": {
      if (amountPaise !== undefined) fields.amountPaise = amountPaise;
      if (months !== undefined) fields.months = months;
      const proRata = bool(raw.proRata);
      if (proRata !== undefined) fields.proRata = proRata;
      break;
    }
    case "esop": {
      const vesting = num(raw.vestingMonths, 1, 120);
      const cliff = num(raw.cliffMonths, 1, 60);
      if (vesting !== undefined) fields.vestingMonths = vesting;
      if (cliff !== undefined) fields.cliffMonths = cliff;
      break;
    }
    case "bgv": {
      const broad = bool(raw.anyDiscrepancyTermination);
      if (broad !== undefined) fields.anyDiscrepancyTermination = broad;
      break;
    }
  }

  if (Object.keys(fields).length === 0) return null;
  return { type, quote, fields };
}

const SYSTEM_PROMPT = `You extract employment-clause facts from Indian offer letters.
Return only a JSON object with this shape:
{"clauses":[{"type":"bond|clawback|notice|probation|non_compete|variable|relocation|esop|bgv","quote":"...","amountRupees":0,"months":0,"noticeDays":0,"probationNoticeDays":0,"probationMonths":0,"trainingCostStated":false,"trainingCostRupees":0,"recoveryBasis":"gross|net|unknown","clawbackType":"all_or_nothing|pro_rata","clawbackOnEmployerTermination":false,"extendableOnce":false,"extensionUnlimited":false,"postEmployment":false,"variablePercent":0,"discretionary":false,"minimumGuaranteed":false,"proRata":false,"buyoutUncapped":false,"vestingMonths":0,"cliffMonths":0,"anyDiscrepancyTermination":false}]}
Rules:
- quote MUST be copied verbatim from the document, one or two complete sentences. Never paraphrase.
- Include a clause only when the document states it. Omit unknown fields; do not guess.
- amountRupees is the rupee figure exactly as printed (no calculations).
- months is the clawback/bond/non-compete duration in months. noticeDays is in days.
- variablePercent is the stated variable % of CTC, if printed.
- Do not give legal advice, opinions, or arithmetic. Do not include names, PAN, UAN, Aadhaar or bank details.`;

export interface ClauseExtractionResult {
  records: ClauseRecord[];
  source: "regex" | "hybrid";
  warning?: string;
}

async function extractWithLlm(docText: string): Promise<ClauseRecord[]> {
  const redacted = redactPII(docText);
  const user = `DOCUMENT (PII redacted):\n${redacted.text.slice(0, 24_000)}`;
  const parsed = await chatJSON<{ clauses?: RawLlmClause[] }>({
    system: SYSTEM_PROMPT,
    user,
    maxTokens: 2600,
    timeoutMs: 24_000,
  });
  if (!parsed || !Array.isArray(parsed.clauses)) return [];
  const records: ClauseRecord[] = [];
  const seen = new Set<ClauseType>();
  for (const raw of parsed.clauses.slice(0, 40)) {
    const record = toClauseRecord(raw, docText);
    if (record && !seen.has(record.type)) {
      seen.add(record.type);
      records.push(record);
    }
  }
  return records;
}

/** Regex-only, synchronous path. */
export function extractClauseRecords(text: string): ClauseExtractionResult {
  return { records: extractClauseRecordsRegex(text), source: "regex" };
}

/** LLM-assisted path when a key is configured; always falls back to regex records. */
export async function extractClauseRecordsHybrid(text: string, allowLlm = true): Promise<ClauseExtractionResult> {
  const regexRecords = extractClauseRecordsRegex(text);
  if (!allowLlm || !isSarvamConfigured()) {
    return { records: regexRecords, source: "regex" };
  }
  try {
    const llmRecords = await extractWithLlm(text);
    if (llmRecords.length === 0) {
      return { records: regexRecords, source: "regex", warning: "Clause model returned no verifiable quotes; deterministic clauses used." };
    }
    const byType = new Map<ClauseType, ClauseRecord>();
    for (const record of llmRecords) byType.set(record.type, record);
    for (const record of regexRecords) {
      const existing = byType.get(record.type);
      if (!existing) {
        byType.set(record.type, record);
      } else {
        // LLM wins the quote and any field it read; deterministic fields fill the gaps.
        byType.set(record.type, {
          ...record,
          ...existing,
          quote: existing.quote ?? record.quote,
          fields: { ...(record.fields ?? {}), ...(existing.fields ?? {}) },
        });
      }
    }
    const ordered = CLAUSE_TYPES.flatMap((type) => {
      const record = byType.get(type);
      return record ? [record] : [];
    });
    return { records: ordered, source: "hybrid" };
  } catch (error) {
    const warning =
      error instanceof SarvamError
        ? `Clause model unavailable (${error.code}); deterministic clauses used.`
        : "Clause model unavailable; deterministic clauses used.";
    return { records: regexRecords, source: "regex", warning };
  }
}
