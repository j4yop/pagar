import { describe, expect, it } from "vitest";
import { decodeOffer } from "../src/lib/engine/offer-decode";
import type { OfferInput } from "../src/lib/engine/types";
import { formatINR } from "../src/lib/format";

/** Synthetic worked-example offer from the product spec (₹12,00,000 CTC). */
const sampleOffer: OfferInput = {
  employerName: "Synthetic Analytics Pvt. Ltd.",
  city: "Bengaluru",
  state: "KA",
  annualCtcPaise: 120_000_000,
  fixedAnnualPaise: 90_000_000,
  variableAnnualPaise: 19_669_200,
  variablePercentStatedBps: 1640,
  joiningBonusPaise: 5_000_000,
  employerPfAnnualPaise: 3_600_000,
  gratuityAnnualPaise: 1_730_800,
  monthlyBasicPaise: 3_000_000,
  monthlyHraPaise: 1_500_000,
  monthlySpecialAllowancePaise: 3_000_000,
  pfActualBasis: false,
  noticeDays: 90,
  probationNoticeDays: 30,
  probationMonths: 6,
  probationExtendableOnce: true,
  bondAmountPaise: 15_000_000,
  bondMonths: 24,
  bondTrainingCostStated: false,
  joiningBonusClawbackMonths: 12,
  joiningBonusClawbackType: "all_or_nothing",
  nonCompeteMonths: 12,
  nonCompetePostEmployment: true,
  variableDiscretionary: true,
  bgvRequired: true,
};

describe("F1 Offer Truth decode — ₹12,00,000 worked example", () => {
  const offer = decodeOffer(sampleOffer);
  const byId = (id: string) => offer.findings.find((f) => f.id === id);

  it("splits CTC into fixed, variable, one-time, employer PF and gratuity", () => {
    expect(offer.components).toMatchObject({
      fixedGrossAnnualPaise: 90_000_000,
      variableAnnualPaise: 19_669_200,
      joiningBonusPaise: 5_000_000,
      employerPfAnnualPaise: 3_600_000,
      gratuityAnnualPaise: 1_730_800,
      computedCtcPaise: 120_000_000,
      ctcGapPaise: 0,
      ctcArithmeticOk: true,
      variablePercentActualBps: 1639,
      variablePercentStatedBps: 1640,
      variablePercentOk: true,
    });
    expect(byId("offer_ctc_arith")!.severity).toBe("ok");
    expect(byId("offer_variable_pct")!.severity).toBe("ok");
  });

  it("shows monthly fixed break-up: Basic ₹30,000 (40%), HRA ₹15,000, special ₹30,000", () => {
    expect(offer.fixedMonthly.totalPaise).toBe(7_500_000);
    expect(offer.fixedMonthly.basicPlusDaPaise).toBe(3_000_000);
    expect(offer.fixedMonthly.basicPercentOfFixedBps).toBe(4000);
    expect(offer.fixedMonthly.basicPlusDaPercentOfFixedBps).toBe(4000);
    expect(offer.fixedMonthly.hraPaise).toBe(1_500_000);
    expect(offer.fixedMonthly.specialAllowancePaise).toBe(3_000_000);
  });

  it("separates employer PF + gratuity (₹53,308) as employer cost, not take-home", () => {
    expect(offer.employerCostAnnual.totalPaise).toBe(5_330_800);
    const f = byId("employer_cost")!;
    expect(f.kind).toBe("employer_cost");
    expect(f.amountPaise).toBe(5_330_800);
    expect(f.result).toContain("₹53,308");
    expect(f.result).toContain("4.44% of CTC");
  });

  it("computes first-year bank in-hand at 0% / 50% / 100% variable", () => {
    expect(offer.firstYearScenarios).toHaveLength(3);
    const [at0, at50, at100] = offer.firstYearScenarios;
    expect(at0.variablePayoutPercent).toBe("0%");
    expect(at0.employeePfAnnualPaise).toBe(3_600_000);
    expect(at0.professionalTaxAnnualPaise).toBe(250_000);
    expect(at0.estimatedTdsAnnualPaise).toBe(0);
    expect(at0.estimatedBankInHandAnnualPaise).toBe(91_150_000);
    expect(at0.estimatedBankInHandMonthlyPaise).toBe(7_595_833);

    expect(at50.variablePaidPaise).toBe(9_834_600);
    expect(at50.estimatedBankInHandAnnualPaise).toBe(100_984_600);

    expect(at100.variablePaidPaise).toBe(19_669_200);
    expect(at100.estimatedTdsAnnualPaise).toBe(0);
    expect(at100.estimatedBankInHandAnnualPaise).toBe(110_819_200);
    expect(at100.estimatedBankInHandMonthlyPaise).toBe(9_234_933);
    expect(formatINR(at100.estimatedBankInHandAnnualPaise)).toBe("₹11,08,192");
  });

  it("reports offer-stage 50% rule: floor ₹37,500, extra ₹7,500, gratuity +₹4,327, PF +₹900 only on actual basis", () => {
    const wage = byId("wage50")!;
    expect(wage.severity).toBe("likely");
    expect(wage.inputs.floorPaise).toBe(3_750_000);
    expect(wage.inputs.extraPaise).toBe(750_000);
    expect(wage.inputs.employeePfDeltaMonthlyActualBasisPaise).toBe(90_000);
    expect(wage.inputs.employeePfDeltaMonthlyCeilingPaise).toBe(0);
    expect(wage.inputs.gratuityDeltaAnnualPaise).toBe(432_692);
    expect(wage.inputs.totalAnnualDeltaCeilingBasisPaise).toBe(432_692);
    expect(wage.inputs.totalAnnualDeltaActualBasisPaise).toBe(2_592_692);
    expect(wage.result).toContain("₹4,327–₹25,927/year");
    expect(wage.result).toContain("₹37,500");
  });

  it("produces clause cards from structured fields with obligation risks and HR questions", () => {
    const clauses = offer.findings.filter((f) => f.kind === "clause");
    const risk = Object.fromEntries(clauses.map((c) => [c.clauseType, c.riskLevel]));
    expect(risk).toEqual({
      bond: "high",
      clawback: "high",
      notice: "high",
      variable: "high",
      probation: "medium",
      non_compete: "medium",
      bgv: "low",
    });
    const bond = byId("clause_bond")!;
    expect(bond.result).toContain("₹1,50,000");
    expect(bond.result).toContain("no training cost stated");
    expect(bond.questionForHr).toBe("What is the actual training cost, and is the bond amount capped at that cost?");
    expect(byId("clause_variable")!.result).toContain("16.39%");
    for (const c of clauses) {
      expect(c.questionForHr).toBeTruthy();
      expect(c.id).toBe(`clause_${c.clauseType}`);
    }
  });

  it("has no error findings for a clean, correctly summed offer", () => {
    expect(offer.findings.filter((f) => f.severity === "error")).toHaveLength(0);
    expect(offer.headlines.annualFixedGrossPaise).toBe(90_000_000);
    expect(offer.headlines.variableAtRiskAnnualPaise).toBe(19_669_200);
  });

  it("switches employee PF and bank in-hand to the actual Basic+DA basis when selected", () => {
    const actual = decodeOffer({ ...sampleOffer, pfActualBasis: true });
    expect(actual.firstYearScenarios[2].employeePfAnnualPaise).toBe(4_320_000);
    expect(actual.firstYearScenarios[2].estimatedBankInHandAnnualPaise).toBe(110_099_200);
    expect(actual.firstYearScenarios[0].estimatedBankInHandAnnualPaise).toBe(90_430_000);
  });
});

describe("Offer decode arithmetic checks and guardrails", () => {
  it("flags an unexplained CTC gap as error and names the direction", () => {
    const offer = decodeOffer({ ...sampleOffer, annualCtcPaise: 125_000_000 });
    const f = offer.findings.find((x) => x.id === "offer_ctc_arith")!;
    expect(f.severity).toBe("error");
    expect(offer.components.ctcArithmeticOk).toBe(false);
    expect(offer.components.ctcGapPaise).toBe(5_000_000);
    expect(f.result).toContain("Stated CTC is ₹50,000 higher than the listed components");
    expect(f.amountPaise).toBe(5_000_000);

    const reversed = decodeOffer({ ...sampleOffer, annualCtcPaise: 115_000_000 });
    expect(reversed.components.ctcGapPaise).toBe(-5_000_000);
    expect(reversed.findings.find((x) => x.id === "offer_ctc_arith")!.result).toContain(
      "Listed components exceed stated CTC by ₹50,000",
    );
  });

  it("uses a ₹10 CTC tolerance", () => {
    const within = decodeOffer({ ...sampleOffer, annualCtcPaise: 120_001_000 });
    expect(within.components.ctcArithmeticOk).toBe(true);
    const outside = decodeOffer({ ...sampleOffer, annualCtcPaise: 120_001_001 });
    expect(outside.components.ctcArithmeticOk).toBe(false);
    expect(outside.findings.find((x) => x.id === "offer_ctc_arith")!.severity).toBe("error");
  });

  it("flags a variable % mismatch as verify, not a hard error", () => {
    const offer = decodeOffer({ ...sampleOffer, variablePercentStatedBps: 1800 });
    const f = offer.findings.find((x) => x.id === "offer_variable_pct")!;
    expect(f.severity).toBe("verify");
    expect(offer.components.variablePercentOk).toBe(false);
    expect(f.result).toContain("16.39%");
    expect(f.result).toContain("18.00%");
  });

  it("flags monthly fixed components that do not annualise to the stated fixed pay", () => {
    const offer = decodeOffer({ ...sampleOffer, fixedAnnualPaise: 95_000_000, annualCtcPaise: 125_000_000 });
    const f = offer.findings.find((x) => x.id === "offer_fixed_arith")!;
    expect(f.severity).toBe("verify");
    expect(f.inputs.fixedGapPaise).toBe(5_000_000);
    expect(offer.findings.find((x) => x.id === "offer_ctc_arith")!.severity).toBe("ok");
  });

  it("does not estimate PT for an unknown state and never guesses", () => {
    const offer = decodeOffer({ ...sampleOffer, state: "OTHER" });
    expect(offer.firstYearScenarios[2].professionalTaxAnnualPaise).toBe(0);
    expect(offer.firstYearScenarios[2].note).toContain("PT not estimated");
  });

  it("uses the offer state for PT (Delhi has no PT)", () => {
    const offer = decodeOffer({ ...sampleOffer, state: "DL" });
    expect(offer.firstYearScenarios[2].professionalTaxAnnualPaise).toBe(0);
    expect(offer.firstYearScenarios[2].note).toContain("Delhi: no professional tax");
  });
});
