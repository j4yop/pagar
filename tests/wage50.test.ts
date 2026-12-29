import { describe, expect, it } from "vitest";
import { checkWage50, gratuityAnnualAccrualPaise } from "../src/lib/engine/wage50";

describe("F3 — 50% wage-rule check (Code on Wages 2019 s.2(y) first proviso)", () => {
  it("payslip A worked example: Basic ₹18,000 of ₹50,000 → ₹840/month PF each side, ₹4,038 gratuity, ₹24,198 total", () => {
    const check = checkWage50({ totalRemunerationPaise: 5_000_000, basicPlusDaPaise: 1_800_000 });
    expect(check.ratioBps).toBe(3600);
    expect(check.floorPaise).toBe(2_500_000);
    expect(check.extraPaise).toBe(700_000);
    expect(check.employeePfDeltaMonthlyCeilingPaise).toBe(84_000);
    expect(check.employerPfDeltaMonthlyCeilingPaise).toBe(84_000);
    expect(check.employeePfDeltaMonthlyActualPaise).toBe(84_000);
    expect(check.gratuityDeltaAnnualPaise).toBe(403_846);
    expect(check.totalAnnualDeltaCeilingBasisPaise).toBe(2_419_846);
    expect(check.totalAnnualDeltaActualBasisPaise).toBe(2_419_846);

    const f = check.finding;
    expect(f.severity).toBe("likely");
    expect(f.kind).toBe("statutory_gap");
    expect(f.amountIsAnnual).toBe(true);
    expect(f.amountPaise).toBe(2_419_846);
    expect(f.amountMaxPaise).toBe(2_419_846);
    expect(f.result).toContain("₹24,198/year");
    expect(f.result).toContain("₹25,000");
    expect(f.result).toContain("₹18,000");
    expect(f.explanation).toContain("₹840");
    expect(f.explanation).toContain("₹4,038");
    expect(f.questionForHr).toContain("₹25,000");
    expect(f.ruleId).toBe("WAGE_50_2019");
    expect(f.effectiveFrom).toBe("2025-11-21");
  });

  it("offer worked example: Basic ₹30,000 of ₹75,000 → floor ₹37,500, extra ₹7,500, gratuity ₹4,327, PF ₹900/month each side only on actual basis", () => {
    const check = checkWage50({
      totalRemunerationPaise: 7_500_000,
      basicPlusDaPaise: 3_000_000,
      pfActualBasis: false,
    });
    expect(check.ratioBps).toBe(4000);
    expect(check.floorPaise).toBe(3_750_000);
    expect(check.extraPaise).toBe(750_000);
    expect(check.employeePfDeltaMonthlyCeilingPaise).toBe(0);
    expect(check.employeePfDeltaMonthlyActualPaise).toBe(90_000);
    expect(check.gratuityDeltaAnnualPaise).toBe(432_692);
    expect(check.totalAnnualDeltaCeilingBasisPaise).toBe(432_692);
    expect(check.totalAnnualDeltaActualBasisPaise).toBe(2_592_692);

    const f = check.finding;
    expect(f.severity).toBe("likely");
    expect(f.amountPaise).toBe(432_692);
    expect(f.amountMaxPaise).toBe(2_592_692);
    expect(f.result).toContain("₹4,327–₹25,927/year");
    expect(f.explanation).toContain("₹900/month each side");
    expect(f.questionForHr).toContain("₹37,500");
  });

  it("returns ok when Basic+DA meets the floor exactly (50%)", () => {
    const check = checkWage50({ totalRemunerationPaise: 6_000_000, basicPlusDaPaise: 3_000_000 });
    expect(check.finding.severity).toBe("ok");
    expect(check.extraPaise).toBe(0);
    expect(check.ratioBps).toBe(5000);
    expect(check.finding.result).toBe("Basic+DA is 50.00% of total remuneration (floor 50%)");
    expect(check.finding.amountPaise).toBeUndefined();
  });

  it("returns ok when Basic+DA is above the floor", () => {
    const check = checkWage50({ totalRemunerationPaise: 6_000_000, basicPlusDaPaise: 3_600_000 });
    expect(check.finding.severity).toBe("ok");
    expect(check.ratioBps).toBe(6000);
    expect(check.extraPaise).toBe(0);
  });

  it("returns not_checked when total remuneration is zero", () => {
    const check = checkWage50({ totalRemunerationPaise: 0, basicPlusDaPaise: 0 });
    expect(check.finding.severity).toBe("not_checked");
    expect(check.finding.amountPaise).toBeUndefined();
  });

  it("computes gratuity accrual as 15/26 of monthly Basic+DA", () => {
    expect(gratuityAnnualAccrualPaise(3_000_000)).toBe(1_730_769);
    expect(gratuityAnnualAccrualPaise(700_000)).toBe(403_846);
    expect(gratuityAnnualAccrualPaise(0)).toBe(0);
  });
});
