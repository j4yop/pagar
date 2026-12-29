import { describe, expect, it } from "vitest";
import { estimateNewRegimeTaxAnnual } from "../src/lib/engine/tds";
import { formatINR } from "../src/lib/format";

describe("TDS sanity estimate — FY 2026-27 new regime (never an error)", () => {
  it("is zero at ₹9,00,000 gross thanks to the s.87A rebate", () => {
    const est = estimateNewRegimeTaxAnnual(90_000_000);
    expect(est.taxableIncomePaise).toBe(82_500_000);
    expect(est.taxBeforeRebatePaise).toBe(2_250_000);
    expect(est.rebate87APaise).toBe(2_250_000);
    expect(est.totalAnnualTaxPaise).toBe(0);
    expect(est.monthlyTdsPaise).toBe(0);
  });

  it("is zero up to ₹12,75,000 gross (₹12,00,000 taxable)", () => {
    const est = estimateNewRegimeTaxAnnual(127_500_000);
    expect(est.taxableIncomePaise).toBe(120_000_000);
    expect(est.taxBeforeRebatePaise).toBe(6_000_000);
    expect(est.rebate87APaise).toBe(6_000_000);
    expect(est.totalAnnualTaxPaise).toBe(0);
  });

  it("applies marginal relief just above ₹12,75,000 gross", () => {
    // Gross ₹12,80,000 → taxable ₹12,05,000 → slab tax ₹60,750; relief caps tax at excess income ₹5,000; + 4% cess.
    const est = estimateNewRegimeTaxAnnual(128_000_000);
    expect(est.taxBeforeRebatePaise).toBe(6_075_000);
    expect(est.rebate87APaise).toBe(0);
    expect(est.marginalReliefPaise).toBe(5_575_000);
    expect(est.taxAfterRebatePaise).toBe(500_000);
    expect(est.cessPaise).toBe(20_000);
    expect(est.totalAnnualTaxPaise).toBe(520_000);
    expect(est.monthlyTdsPaise).toBe(43_333);
  });

  it("applies marginal relief at ₹13,00,000 gross", () => {
    // Taxable ₹12,25,000 → slab tax ₹63,750; excess income ₹25,000; tax ₹25,000; cess ₹1,000.
    const est = estimateNewRegimeTaxAnnual(130_000_000);
    expect(est.taxBeforeRebatePaise).toBe(6_375_000);
    expect(est.marginalReliefPaise).toBe(3_875_000);
    expect(est.totalAnnualTaxPaise).toBe(2_600_000);
    expect(est.monthlyTdsPaise).toBe(216_667);
  });

  it("computes slab tax above the rebate threshold (₹15,00,000 gross)", () => {
    // Taxable ₹14,25,000 → 20,000 + 40,000 + 33,750 = ₹93,750; cess ₹3,750 → ₹97,500; monthly ₹8,125.
    const est = estimateNewRegimeTaxAnnual(150_000_000);
    expect(est.taxableIncomePaise).toBe(142_500_000);
    expect(est.taxBeforeRebatePaise).toBe(9_375_000);
    expect(est.rebate87APaise).toBe(0);
    expect(est.marginalReliefPaise).toBe(0);
    expect(est.cessPaise).toBe(375_000);
    expect(est.totalAnnualTaxPaise).toBe(9_750_000);
    expect(est.monthlyTdsPaise).toBe(812_500);
  });

  it("computes slab tax at ₹20,00,000 gross", () => {
    // Taxable ₹19,25,000 → 20,000 + 40,000 + 60,000 + 65,000 = ₹1,85,000; cess ₹7,400 → ₹1,92,400.
    const est = estimateNewRegimeTaxAnnual(200_000_000);
    expect(est.taxBeforeRebatePaise).toBe(18_500_000);
    expect(est.cessPaise).toBe(740_000);
    expect(est.totalAnnualTaxPaise).toBe(19_240_000);
    expect(est.monthlyTdsPaise).toBe(1_603_333);
  });

  it("caps the standard deduction at gross income and stays zero for low incomes", () => {
    const est = estimateNewRegimeTaxAnnual(30_000_000);
    expect(est.standardDeductionPaise).toBe(7_500_000);
    expect(est.taxableIncomePaise).toBe(22_500_000);
    expect(est.totalAnnualTaxPaise).toBe(0);
  });

  it("returns explicit assumptions with Indian formatting", () => {
    const est = estimateNewRegimeTaxAnnual(150_000_000);
    expect(est.assumptions.join(" ")).toContain("New tax regime");
    expect(est.assumptions.join(" ")).toContain("₹75,000");
    expect(formatINR(est.monthlyTdsPaise)).toBe("₹8,125");
  });
});
