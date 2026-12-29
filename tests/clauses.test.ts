import { describe, expect, it } from "vitest";
import {
  clausesFromOffer,
  evaluateClauses,
  normalizeForQuote,
  verifyQuote,
  type ClauseRecord,
  type ClauseType,
} from "../src/lib/engine/clauses";
import { RULE_META } from "../src/lib/rules/rule-pack";
import type { OfferInput } from "../src/lib/engine/types";

const DOC = `SYNTHETIC OFFER LETTER — SAMPLE DOCUMENT
The Employee shall serve a bond of ₹1,50,000 for a period of 24 months from the date of joining.
If the Employee resigns within 12 months of joining, the joining bonus of ₹50,000 shall be repaid in full on an all-or-nothing basis.
Notice period after confirmation is 90 days and 30 days during probation.
The Employee will complete a background verification before joining.
`;

describe("Quote integrity", () => {
  it("normalises case, curly quotes and whitespace", () => {
    expect(normalizeForQuote("  The   Employee’s\nBond  ")).toBe("the employee's bond");
  });

  it("verifies an exact substring after normalisation", () => {
    const quote = "the employee shall serve a bond of ₹1,50,000 for a period of 24 months";
    expect(verifyQuote(quote, DOC)).toBe("verified");
  });

  it("marks a single-character OCR garble as an approximate quote", () => {
    const quote = "the employee shall serve a bond of ₹1,60,000 for a period of 24 months";
    expect(verifyQuote(quote, DOC)).toBe("approx");
  });

  it("rejects a quote that is not in the document", () => {
    expect(verifyQuote("The Employee shall repay the relocation amount of ₹75,000 within 24 months.", DOC)).toBe(
      "rejected",
    );
    expect(verifyQuote("", DOC)).toBe("rejected");
    expect(verifyQuote("bond", "")).toBe("rejected");
  });
});

describe("evaluateClauses — quote verification and dropping", () => {
  const records: ClauseRecord[] = [
    {
      type: "bond",
      quote: "The Employee shall serve a bond of ₹1,50,000 for a period of 24 months",
      fields: { amountPaise: 15_000_000, months: 24, trainingCostStated: false },
    },
    {
      type: "clawback",
      quote: "The joining bonus is non-refundable under all circumstances whatsoever.",
      fields: { bonusAmountPaise: 5_000_000, months: 12, clawbackType: "all_or_nothing" },
    },
    {
      type: "probation",
      fields: { probationMonths: 6, probationExtendableOnce: true },
    },
  ];

  it("keeps verified quotes and structured clauses, drops unverified quotes", () => {
    const findings = evaluateClauses(records, DOC);
    expect(findings.map((f) => f.id)).toEqual(["clause_bond", "clause_probation"]);
    const bond = findings[0];
    expect(bond.quote).toContain("₹1,50,000");
    expect(bond.meta).toMatchObject({ quoteStatus: "verified", riskLevel: "high" });
    expect(bond.clauseType).toBe("bond");
    expect(bond.questionForHr).toBeTruthy();
  });

  it("labels an approximate quote as approx and still keeps the clause", () => {
    const findings = evaluateClauses(
      [
        {
          type: "notice",
          quote: "Notice period after confirmation is 80 days and 30 days during probation.",
          fields: { noticeDays: 90, probationNoticeDays: 30 },
        },
      ],
      DOC,
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].meta).toMatchObject({ quoteStatus: "approx", riskLevel: "high" });
  });

  it("drops a clause whose quote cannot be checked because no document text was supplied", () => {
    const findings = evaluateClauses([records[0]]);
    expect(findings).toHaveLength(0);
  });

  it("keeps clauses without quotes (manual entry) with quoteStatus none", () => {
    const findings = evaluateClauses([{ type: "bgv", fields: {} }]);
    expect(findings).toHaveLength(1);
    expect(findings[0].meta).toMatchObject({ quoteStatus: "none", riskLevel: "low" });
    expect(findings[0].quote).toBeUndefined();
  });

  it("uses rule metadata and never exposes a rupee over-deduction amount", () => {
    const findings = evaluateClauses(records, DOC);
    for (const f of findings) {
      expect(f.kind).toBe("clause");
      expect(f.amountPaise).toBeUndefined();
      expect(f.sourceUrl).toMatch(/^https?:\/\//);
      expect(f.effectiveFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const meta = Object.values(RULE_META).find((m) => m.id === f.ruleId);
      expect(meta).toBeDefined();
    }
  });
});

describe("Clause risk thresholds", () => {
  const riskOf = (type: ClauseType, fields: ClauseRecord["fields"]) =>
    evaluateClauses([{ type, fields }])[0].riskLevel;

  it("bond: high above 24 months or when no training cost is stated", () => {
    expect(riskOf("bond", { amountPaise: 15_000_000, months: 36, trainingCostStated: true, trainingCostPaise: 20_000_000 })).toBe("high");
    expect(riskOf("bond", { amountPaise: 15_000_000, months: 24, trainingCostStated: false })).toBe("high");
    expect(riskOf("bond", { amountPaise: 15_000_000, months: 12, trainingCostStated: true, trainingCostPaise: 20_000_000 })).toBe("medium");
    expect(riskOf("bond", { amountPaise: 15_000_000, months: 12, trainingCostStated: true, trainingCostPaise: 5_000_000 })).toBe("high");
  });

  it("clawback: all-or-nothing, > 12 months or gross recovery is high; pro-rata is medium", () => {
    expect(riskOf("clawback", { months: 12, clawbackType: "all_or_nothing" })).toBe("high");
    expect(riskOf("clawback", { months: 18, clawbackType: "pro_rata" })).toBe("high");
    expect(riskOf("clawback", { months: 12, clawbackType: "pro_rata", recoveryBasis: "gross" })).toBe("high");
    expect(riskOf("clawback", { months: 12, clawbackType: "pro_rata", recoveryBasis: "net" })).toBe("medium");
  });

  it("notice: 90 days or dual standards is high; > 60 days is medium; equal short notice is low", () => {
    expect(riskOf("notice", { noticeDays: 90, probationNoticeDays: 90 })).toBe("high");
    expect(riskOf("notice", { noticeDays: 60, probationNoticeDays: 30 })).toBe("high");
    expect(riskOf("notice", { noticeDays: 75, probationNoticeDays: 75 })).toBe("medium");
    expect(riskOf("notice", { noticeDays: 45, probationNoticeDays: 45 })).toBe("low");
    expect(riskOf("notice", { noticeDays: 30, buyoutUncapped: true })).toBe("high");
  });

  it("probation: unlimited extension is high, extendable once is medium", () => {
    expect(riskOf("probation", { probationMonths: 6, probationExtensionUnlimited: true })).toBe("high");
    expect(riskOf("probation", { probationMonths: 6, probationExtendableOnce: true })).toBe("medium");
    expect(riskOf("probation", { probationMonths: 3 })).toBe("low");
  });

  it("non-compete: post-employment is restrictive (medium), > 12 months high", () => {
    expect(riskOf("non_compete", { months: 18, postEmployment: true })).toBe("high");
    expect(riskOf("non_compete", { months: 12, postEmployment: true })).toBe("medium");
    expect(riskOf("non_compete", { months: 6, postEmployment: false })).toBe("low");
  });

  it("variable: > 20% or discretionary with no minimum is high; conditional is medium", () => {
    expect(riskOf("variable", { variablePercentBps: 2500, variableDiscretionary: false, variableConditions: "KPI based" })).toBe("high");
    expect(riskOf("variable", { variablePercentBps: 1640, variableDiscretionary: true })).toBe("high");
    expect(riskOf("variable", { variablePercentBps: 1000, variableDiscretionary: false, variableConditions: "KPI based" })).toBe("medium");
    expect(riskOf("variable", { variablePercentBps: 0 })).toBe("low");
  });

  it("relocation, ESOP and BGV thresholds", () => {
    expect(riskOf("relocation", { amountPaise: 5_000_000, months: 24, proRata: false })).toBe("high");
    expect(riskOf("relocation", { amountPaise: 5_000_000, months: 24, proRata: true })).toBe("medium");
    expect(riskOf("esop", { vestingMonths: 48, cliffMonths: 12 })).toBe("medium");
    expect(riskOf("bgv", { anyDiscrepancyTermination: true })).toBe("high");
    expect(riskOf("bgv", {})).toBe("low");
  });

  it("never uses verdict words like 'illegal' or 'unenforceable' to label a bond", () => {
    const bond = evaluateClauses([{ type: "bond", fields: { amountPaise: 15_000_000, months: 24 } }])[0];
    expect(bond.result.toLowerCase()).not.toContain("illegal");
    expect(bond.result.toLowerCase()).not.toContain("void");
    expect(bond.explanation.toLowerCase()).toContain("not automatically illegal or unenforceable");
  });
});

describe("clausesFromOffer", () => {
  const base: OfferInput = {
    annualCtcPaise: 0,
    fixedAnnualPaise: 0,
    variableAnnualPaise: 0,
    monthlyBasicPaise: 0,
    state: "KA",
  };

  it("returns no clause records when no clause fields are present", () => {
    expect(clausesFromOffer(base)).toEqual([]);
  });

  it("maps structured offer fields into clause records", () => {
    const records = clausesFromOffer({
      ...base,
      annualCtcPaise: 120_000_000,
      variableAnnualPaise: 19_669_200,
      variableDiscretionary: true,
      bondAmountPaise: 15_000_000,
      bondMonths: 24,
      bondTrainingCostStated: false,
      noticeDays: 90,
      probationNoticeDays: 30,
      probationMonths: 6,
      probationExtendableOnce: true,
      joiningBonusClawbackMonths: 12,
      joiningBonusClawbackType: "all_or_nothing",
      nonCompeteMonths: 12,
      nonCompetePostEmployment: true,
      bgvRequired: true,
    });
    expect(records.map((r) => r.type)).toEqual(["bond", "clawback", "notice", "probation", "non_compete", "variable", "bgv"]);
    const variable = records.find((r) => r.type === "variable")!;
    expect(variable.fields!.variablePercentBps).toBe(1639);
  });
});
