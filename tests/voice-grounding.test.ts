import { describe, expect, it } from "vitest";
import type { Finding } from "../src/lib/engine/types";
import {
  compactFindings,
  deterministicAnswer,
  numericGuard,
  routeQuestion,
  validateAiAnswer,
  type VoiceContext,
  type VoiceFinding,
} from "../src/lib/voice";

const findings: Finding[] = [
  {
    id: "pf",
    ruleId: "PF_CEILING_2026_09_17",
    title: "PF over-deducted",
    severity: "error",
    kind: "over_deduction",
    amountPaise: 360_000,
    amountMaxPaise: 420_000,
    result: "Over-deducted ₹3,600–₹4,200 this month",
    explanation: "PF was calculated on gross instead of Basic. The employer should apply the statutory wage ceiling.",
    formula: "12% of ₹30,000",
    math: [],
    inputs: {},
    sourceUrl: "https://example.com",
    effectiveFrom: "2026-09-17",
    confidence: "high",
    questionForHr: "Can you confirm my PF is calculated on Basic and capped at the statutory ceiling?",
  },
  {
    id: "wage50",
    ruleId: "WAGE_50_2019",
    title: "50% wage rule likely applies",
    severity: "likely",
    kind: "statutory_gap",
    amountPaise: 2_419_846,
    amountIsAnnual: true,
    result: "Likely statutory gap ₹24,198/year",
    explanation: "Basic+DA is below 50% of total remuneration.",
    formula: "floor",
    math: [],
    inputs: {},
    sourceUrl: "https://example.com",
    effectiveFrom: "2025-11-21",
    confidence: "high",
    questionForHr: "Can Basic+DA be restructured to at least 50% of remuneration?",
  },
];

const compact: VoiceFinding[] = compactFindings(findings);
const context: VoiceContext = {
  kind: "payslip",
  meta: { month: "2026-11", stateName: "Delhi", netPaidPaise: 5_215_000 },
  findings: compact,
};

describe("F9 grounded voice routing", () => {
  it("routes money questions to the matching finding ID", () => {
    expect(routeQuestion("Why is my PF deduction so high?", compact)).toEqual({ type: "finding", id: "pf" });
    expect(routeQuestion("Explain the 50% wage rule", compact)).toEqual({ type: "finding", id: "wage50" });
  });

  it("routes a general question to overview and refuses tax filing, investments and legal action", () => {
    expect(routeQuestion("What is the biggest issue in this report?", compact)).toEqual({ type: "overview" });
    expect(routeQuestion("Can you file my tax return?", compact)).toEqual({ type: "out_of_scope" });
    expect(routeQuestion("Should I invest in mutual funds?", compact)).toEqual({ type: "out_of_scope" });
    expect(routeQuestion("Can I sue my employer?", compact)).toEqual({ type: "out_of_scope" });
  });

  it("refuses when there is no completed audit to explain", () => {
    const empty = deterministicAnswer({ ...context, findings: [] }, "What is wrong?", { type: "none" });
    expect(empty.refusal).toBe(true);
    expect(empty.citations).toEqual([]);
  });

  it("builds a deterministic answer with finding citations and no arithmetic", () => {
    const answer = deterministicAnswer(context, "Why is PF high?", { type: "finding", id: "pf" });
    expect(answer.citations).toEqual(["pf"]);
    expect(answer.answer).toContain("PF over-deducted");
    expect(answer.answer).toContain("₹3,600–₹4,200");
    expect(answer.answer).not.toMatch(/\b(?:sum|total|calculated as|therefore)\b/i);
  });
});

describe("F9 numeric and citation guard", () => {
  it("rejects any rupee amount that is not already in the audit context", () => {
    const allowed = "PF over-deducted ₹3,600–₹4,200 this month. Rule PF_CEILING_2026_09_17.";
    expect(numericGuard("Your PF is over by ₹4,000 this month.", allowed).ok).toBe(false);
    expect(numericGuard("Your PF is over by ₹3,600 this month.", allowed).ok).toBe(true);
    expect(numericGuard("The rule is PF_CEILING_2026_09_17.", allowed).ok).toBe(true);
  });

  it("accepts a model answer only when it cites an allowed finding and reuses supported numbers", () => {
    const deterministic = deterministicAnswer(context, "Why is PF high?", { type: "finding", id: "pf" });
    const accepted = validateAiAnswer({
      raw: { answer: "Your PF was over-deducted by ₹3,600–₹4,200 this month [pf]. Ask HR to confirm the PF wage basis.", citationIds: ["pf"] },
      context,
      question: "Why is PF high?",
      deterministic,
    });
    expect(accepted.accepted).toBe(true);
    expect(accepted.citations).toEqual(["pf"]);

    const noCitation = validateAiAnswer({
      raw: { answer: "Your PF was over-deducted by ₹3,600–₹4,200 this month.", citationIds: [] },
      context,
      question: "Why is PF high?",
      deterministic,
    });
    expect(noCitation.accepted).toBe(false);
    expect(noCitation.reason).toBe("no_citation");

    const invented = validateAiAnswer({
      raw: { answer: "Your PF was over-deducted by ₹9,999 this month [pf].", citationIds: ["pf"] },
      context,
      question: "Why is PF high?",
      deterministic,
    });
    expect(invented.accepted).toBe(false);
    expect(invented.reason).toBe("unsupported_number");
    expect(invented.answer).toBe(deterministic.answer);
  });

  it("drops citations that are not in the audit", () => {
    const deterministic = deterministicAnswer(context, "Why is PF high?", { type: "finding", id: "pf" });
    const result = validateAiAnswer({
      raw: { answer: "Your PF is over-deducted by ₹3,600–₹4,200 [made_up]. Ask HR about the PF wage basis.", citationIds: ["made_up"] },
      context,
      question: "Why is PF high?",
      deterministic,
    });
    expect(result.accepted).toBe(false);
    expect(result.citations).toEqual(["pf"]);
  });
});
