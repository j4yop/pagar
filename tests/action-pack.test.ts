import { describe, expect, it } from "vitest";
import { buildOfferActionPack, buildPayslipActionPack, selectedClearTotal } from "../src/lib/action-pack";
import { auditPayslip } from "../src/lib/engine/payslip-audit";
import { clausesFromOffer, evaluateClauses } from "../src/lib/engine/clauses";
import { decodeOffer } from "../src/lib/engine/offer-decode";
import type { OfferInput, PayslipInput } from "../src/lib/engine/types";

const payslipB: PayslipInput = {
  month: "2026-11",
  state: "DL",
  employerName: "Synthetic Employer B",
  employeeName: "Synthetic Employee B",
  earnings: [
    { code: "BASIC", label: "Basic", amountPaise: 3_000_000 },
    { code: "HRA", label: "House Rent Allowance", amountPaise: 1_500_000 },
    { label: "Conveyance Allowance", amountPaise: 1_500_000 },
  ],
  pfEmployeePaise: 720_000,
  pfEmployerPaise: 720_000,
  esiEmployeePaise: 45_000,
  ptPaise: 20_000,
  tdsPaise: 0,
  netPaidPaise: 5_215_000,
};

const offerInput: OfferInput = {
  employerName: "Synthetic Analytics Pvt. Ltd.",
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

describe("F10 HR action pack", () => {
  it("builds a payslip email from selected findings only, with rule IDs, dates and rupee amounts", () => {
    const audit = auditPayslip(payslipB);
    const pack = buildPayslipActionPack({
      employerName: audit.employerName,
      employeeName: audit.employeeName,
      month: audit.month,
      stateName: audit.stateName,
      audit,
      selectedFindingIds: ["pf", "esi", "pt"],
    });
    expect(pack).not.toBeNull();
    expect(pack!.subject).toBe("Payslip query — 2026-11 — Synthetic Employer B");
    expect(pack!.body).toContain("PF over-deducted");
    expect(pack!.body).toContain("Rule: PF_CEILING_2026_09_17");
    expect(pack!.body).toContain("₹3,600–₹4,200");
    expect(pack!.body).toContain("7 working days");
    expect(pack!.body).toContain("[Name]");
    expect(pack!.body).toContain("not legal or tax advice");
    expect(pack!.body).not.toContain("50% wage rule");
    expect(pack!.followUpBody).toContain("following up");
    expect(pack!.evidenceChecklist.length).toBeGreaterThanOrEqual(5);
  });

  it("returns null when no actionable finding is selected and never sums likely into clear totals", () => {
    const audit = auditPayslip(payslipB);
    expect(
      buildPayslipActionPack({
        employerName: audit.employerName,
        month: audit.month,
        stateName: audit.stateName,
        audit,
        selectedFindingIds: ["wage50"],
      }),
    ).toBeNull();
    const auditA = auditPayslip({
      month: "2026-11",
      state: "KA",
      employerName: "Synthetic Employer A",
      earnings: [
        { code: "BASIC", label: "Basic", amountPaise: 1_800_000 },
        { code: "HRA", label: "House Rent Allowance", amountPaise: 900_000 },
        { label: "Special Allowance", amountPaise: 2_300_000 },
      ],
      pfEmployeePaise: 216_000,
      pfEmployerPaise: 216_000,
      esiEmployeePaise: 0,
      ptPaise: 20_000,
      tdsPaise: 0,
      netPaidPaise: 4_764_000,
    });
    expect(
      buildPayslipActionPack({
        employerName: auditA.employerName,
        month: auditA.month,
        stateName: auditA.stateName,
        audit: auditA,
        selectedFindingIds: ["wage50"],
      })?.body,
    ).toContain("50% wage rule");
    const cleared = selectedClearTotal(audit.findings.filter((f) => ["pf", "esi", "pt"].includes(f.id)));
    expect(cleared).toBe(425_000);
    expect(
      buildPayslipActionPack({
        employerName: audit.employerName,
        month: audit.month,
        stateName: audit.stateName,
        audit,
        selectedFindingIds: ["net_arith"],
      }),
    ).toBeNull();
  });

  it("builds an offer clarification email with the clause questions", () => {
    const inputClauses = clausesFromOffer(offerInput);
    const decoded = decodeOffer(offerInput, evaluateClauses(inputClauses));
    const pack = buildOfferActionPack({
      employerName: decoded.employerName,
      decode: decoded,
      selectedFindingIds: ["clause_bond", "clause_notice", "wage50"],
    });
    expect(pack).not.toBeNull();
    expect(pack!.subject).toContain("Offer clarification");
    expect(pack!.body.toLowerCase()).toContain("service bond");
    expect(pack!.body).toContain("What is the actual training cost");
    expect(pack!.body).toContain("pro-rated");
    expect(pack!.followUpBody).toContain("acceptance date");
    expect(pack!.evidenceChecklist.some((item) => /bond|training/i.test(item))).toBe(true);
  });
});
