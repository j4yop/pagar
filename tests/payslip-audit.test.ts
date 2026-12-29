import { describe, expect, it } from "vitest";
import { auditPayslip, isValidPayMonth, resolveWageComponents } from "../src/lib/engine/payslip-audit";
import { formatINRRange } from "../src/lib/format";
import type { PayslipInput } from "../src/lib/engine/types";

const payslipA: PayslipInput = {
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
};

const payslipB: PayslipInput = {
  month: "2026-11",
  state: "DL",
  employerName: "Synthetic Employer B",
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

describe("F2 Payslip Truth audit — Payslip A (Karnataka, low Basic)", () => {
  const audit = auditPayslip(payslipA);
  const byId = (id: string) => audit.findings.find((f) => f.id === id);

  it("matches net-pay arithmetic", () => {
    expect(audit.totalEarningsPaise).toBe(5_000_000);
    expect(audit.totalDeductionsPaise).toBe(236_000);
    expect(audit.computedNetPaise).toBe(4_764_000);
    expect(audit.netPaidPaise).toBe(4_764_000);
    expect(audit.headlines.arithmeticOk).toBe(true);
    expect(audit.headlines.arithmeticGapPaise).toBe(0);
    expect(byId("net_arith")!.severity).toBe("ok");
  });

  it("shows no clear over-deduction and no manufactured savings", () => {
    expect(audit.headlines.clearOverDeduction).toEqual({ minPaise: 0, maxPaise: 0 });
    expect(audit.findings.filter((f) => f.severity === "error")).toHaveLength(0);
  });

  it("accepts PF ₹2,160 on Basic ₹18,000 and PT ₹200 in Karnataka", () => {
    expect(byId("pf")!.severity).toBe("ok");
    expect(byId("pf")!.result).toBe("PF ₹2,160 matches expected ₹2,160");
    expect(byId("pt")!.severity).toBe("ok");
    expect(byId("pt")!.result).toBe("PT ₹200 matches the expected ₹200");
  });

  it("reports the 50% rule as likely with the exact worked-example numbers", () => {
    const wage = byId("wage50")!;
    expect(wage.severity).toBe("likely");
    expect(wage.inputs.floorPaise).toBe(2_500_000);
    expect(wage.inputs.extraPaise).toBe(700_000);
    expect(wage.inputs.employeePfDeltaMonthlyCeilingPaise).toBe(84_000);
    expect(wage.inputs.employerPfDeltaMonthlyCeilingPaise).toBe(84_000);
    expect(wage.inputs.gratuityDeltaAnnualPaise).toBe(403_846);
    expect(wage.inputs.totalAnnualDeltaCeilingBasisPaise).toBe(2_419_846);
    expect(wage.amountPaise).toBe(2_419_846);
    expect(audit.headlines.likelyAnnualGap).toEqual({ minPaise: 2_419_846, maxPaise: 2_419_846 });
  });

  it("keeps the ESI grey zone as verify with no rupee claim", () => {
    const esi = byId("esi")!;
    expect(esi.severity).toBe("verify");
    expect(esi.amountPaise).toBeUndefined();
    expect(esi.title).toBe("ESI needs confirmation — gross above ceiling, Basic+DA below");
  });

  it("marks TDS sanity ok when no TDS is expected", () => {
    const tds = byId("tds_sanity")!;
    expect(tds.severity).toBe("ok");
    expect(tds.amountPaise).toBeUndefined();
  });
});

describe("F2 Payslip Truth audit — Payslip B (Delhi, error-laden)", () => {
  const audit = auditPayslip(payslipB);
  const byId = (id: string) => audit.findings.find((f) => f.id === id);

  it("shows clear over-deduction of ₹4,250–₹4,850/month", () => {
    expect(audit.headlines.clearOverDeduction).toEqual({ minPaise: 425_000, maxPaise: 485_000 });
    expect(formatINRRange(audit.headlines.clearOverDeduction.minPaise, audit.headlines.clearOverDeduction.maxPaise)).toBe(
      "₹4,250–₹4,850",
    );
  });

  it("finds PF over-deducted ₹3,600–₹4,200 (₹7,200 vs ₹3,000–₹3,600)", () => {
    const pf = byId("pf")!;
    expect(pf.severity).toBe("error");
    expect(pf.kind).toBe("over_deduction");
    expect(pf.amountPaise).toBe(360_000);
    expect(pf.amountMaxPaise).toBe(420_000);
    expect(pf.result).toBe("Over-deducted ₹3,600–₹4,200 this month");
    expect(pf.explanation).toContain("larger base such as gross earnings");
  });

  it("finds ESI over-deducted ₹450 above the ceiling", () => {
    const esi = byId("esi")!;
    expect(esi.severity).toBe("error");
    expect(esi.amountPaise).toBe(45_000);
    expect(esi.result).toBe("Over-deducted ₹450 this month");
  });

  it("finds Delhi PT over-deducted ₹200", () => {
    const pt = byId("pt")!;
    expect(pt.severity).toBe("error");
    expect(pt.amountPaise).toBe(20_000);
    expect(pt.result).toBe("Over-deducted ₹200 this month");
  });

  it("passes the 50% rule at exactly 50% (₹30,000 of ₹60,000)", () => {
    const wage = byId("wage50")!;
    expect(wage.severity).toBe("ok");
    expect(wage.inputs.ratioBps).toBe(5000);
    expect(audit.headlines.likelyAnnualGap).toEqual({ minPaise: 0, maxPaise: 0 });
  });

  it("has three error findings only (PF, ESI, PT) and net arithmetic ok", () => {
    expect(audit.findings.filter((f) => f.severity === "error").map((f) => f.id).sort()).toEqual(["esi", "pf", "pt"]);
    expect(audit.headlines.arithmeticOk).toBe(true);
    expect(byId("tds_sanity")!.severity).toBe("ok");
  });

  it("sorts findings error → likely → verify → ok → not_checked", () => {
    const order = { error: 0, likely: 1, verify: 2, ok: 3, not_checked: 4 } as const;
    const ranks = audit.findings.map((f) => order[f.severity]);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });
});

describe("Payslip audit guardrails and edge cases", () => {
  it("flags a net-pay arithmetic mismatch as error, without calling it an over-deduction", () => {
    const audit = auditPayslip({ ...payslipA, netPaidPaise: 4_700_000 });
    const f = audit.findings.find((x) => x.id === "net_arith")!;
    expect(f.severity).toBe("error");
    expect(f.kind).toBe("arithmetic");
    expect(f.amountPaise).toBe(64_000);
    expect(f.result).toContain("₹640");
    expect(audit.headlines.clearOverDeduction).toEqual({ minPaise: 0, maxPaise: 0 });
  });

  it("allows ₹1 net-pay tolerance and rejects ₹1.01", () => {
    expect(auditPayslip({ ...payslipA, netPaidPaise: 4_764_100 }).headlines.arithmeticOk).toBe(true);
    expect(auditPayslip({ ...payslipA, netPaidPaise: 4_764_101 }).headlines.arithmeticOk).toBe(false);
  });

  it("asks about PF coverage when PF is missing and applicability is unknown", () => {
    const audit = auditPayslip({
      month: "2026-11",
      state: "DL",
      earnings: [
        { label: "Basic", amountPaise: 2_000_000 },
        { label: "HRA", amountPaise: 1_000_000 },
        { label: "Special Allowance", amountPaise: 2_000_000 },
      ],
      netPaidPaise: 5_000_000,
    });
    const pf = audit.findings.find((f) => f.id === "pf")!;
    expect(pf.severity).toBe("verify");
    expect(pf.amountPaise).toBeUndefined();
    expect(audit.headlines.clearOverDeduction).toEqual({ minPaise: 0, maxPaise: 0 });
  });

  it("does not check PF when Basic+DA is missing", () => {
    const audit = auditPayslip({
      month: "2026-11",
      state: "DL",
      earnings: [
        { label: "HRA", amountPaise: 1_000_000 },
        { label: "Special Allowance", amountPaise: 1_000_000 },
      ],
      netPaidPaise: 2_000_000,
    });
    expect(audit.findings.find((f) => f.id === "pf")!.severity).toBe("not_checked");
    expect(audit.findings.find((f) => f.id === "wage50")!.severity).toBe("not_checked");
  });

  it("flags duplicate and unmapped other deductions as verify", () => {
    const audit = auditPayslip({
      month: "2026-11",
      state: "DL",
      earnings: [{ label: "Basic", amountPaise: 3_000_000 }],
      pfEmployeePaise: 0,
      pfApplicable: false,
      otherDeductions: [
        { label: "Canteen", amountPaise: 10_000 },
        { label: "canteen", amountPaise: 10_000 },
      ],
      netPaidPaise: 2_980_000,
    });
    const dup = audit.findings.find((f) => f.id === "other_duplicate_canteen")!;
    expect(dup.severity).toBe("verify");
    expect(dup.amountPaise).toBeUndefined();
    const other = audit.findings.find((f) => f.id === "other_deductions")!;
    expect(other.severity).toBe("verify");
    expect(other.kind).toBe("info");
    expect(audit.headlines.clearOverDeduction).toEqual({ minPaise: 0, maxPaise: 0 });
    expect(audit.headlines.arithmeticOk).toBe(true);
  });

  it("flags gratuity shown as an employee deduction as verify, not a clear over-deduction", () => {
    const audit = auditPayslip({
      ...payslipA,
      gratuityShownAsDeductionPaise: 50_000,
      netPaidPaise: 4_714_000,
    });
    const g = audit.findings.find((f) => f.id === "gratuity_deduction")!;
    expect(g.severity).toBe("verify");
    expect(g.kind).toBe("employer_cost");
    expect(g.amountPaise).toBeUndefined();
    expect(audit.headlines.clearOverDeduction).toEqual({ minPaise: 0, maxPaise: 0 });
  });

  it("validates pay month and resolves wage components from labels/codes", () => {
    expect(isValidPayMonth("2026-11")).toBe(true);
    expect(isValidPayMonth("2026-13")).toBe(false);
    expect(isValidPayMonth("11-2026")).toBe(false);
    expect(() => auditPayslip({ ...payslipA, month: "Nov 2026" })).toThrow();

    const wage = resolveWageComponents({
      month: "2026-11",
      state: "KA",
      earnings: [
        { code: "BASIC", label: "Basic Pay", amountPaise: 1_200_000 },
        { code: "DA", label: "Dearness Allowance", amountPaise: 300_000 },
        { code: "RET", label: "Retaining Allowance", amountPaise: 100_000 },
        { code: "HRA", label: "HRA", amountPaise: 500_000 },
      ],
      netPaidPaise: 2_100_000,
    });
    expect(wage.basicPaise).toBe(1_200_000);
    expect(wage.daPaise).toBe(300_000);
    expect(wage.retainingAllowancePaise).toBe(100_000);
    expect(wage.basicPlusDaPaise).toBe(1_600_000);
  });
});
