import { describe, expect, it } from "vitest";
import { checkJurisdiction, isIndianCurrencyLabel } from "../src/lib/engine/jurisdiction";
import { JURISDICTION_MESSAGE } from "../src/lib/rules/rule-pack";

const DOLLAR = String.fromCharCode(36);

describe("India-only jurisdiction gate", () => {
  it("accepts Indian payroll documents (₹, INR, Rs., Indian state)", () => {
    const text = "Payslip for November 2026. Employer: Synthetic India Pvt. Ltd., Bengaluru, Karnataka. Basic ₹30,000; HRA ₹15,000; PF ₹3,600; net pay INR 45,000. PAN and UAN on record.";
    expect(checkJurisdiction(text)).toEqual({ allowed: true });
  });

  it("does not misread lowercase 'us' in ordinary English as a US marker", () => {
    const text = "Please contact us for any questions about your salary of ₹50,000 in Karnataka.";
    expect(checkJurisdiction(text)).toEqual({ allowed: true });
  });

  it("refuses a dollar-denominated document with the exact India-only message", () => {
    const result = checkJurisdiction(`Monthly salary ${DOLLAR}5,000`);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("NON_INDIAN_DOCUMENT");
    expect(result.message).toBe(
      "Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document.",
    );
    expect(result.message).toBe(JURISDICTION_MESSAGE);
    expect(result.matched).toContain("dollar_currency");
  });

  it("refuses USD currency codes and US markers", () => {
    const markers = [
      "Salary USD 5,000 per month",
      "W-2 earnings statement",
      "401(k) employer match",
      "FICA withheld",
      "IRS Form 1040",
      "SSN 123-45-6789",
      "State income tax withheld",
      "Social Security Number on file",
    ];
    for (const text of markers) {
      const result = checkJurisdiction(text);
      expect(result.allowed, text).toBe(false);
      expect(result.reason).toBe("NON_INDIAN_DOCUMENT");
    }
  });

  it("refuses US state names in document text and nested extracted fields", () => {
    expect(checkJurisdiction("Employer registered in California").allowed).toBe(false);
    expect(checkJurisdiction("").allowed).toBe(true);
    const nested = checkJurisdiction("", {
      currency: "INR",
      extraction: { employer: { address: { state: "New York" } }, note: "₹50,000" },
    });
    expect(nested.allowed).toBe(false);
    expect(nested.matched).toContain("us_state_name");
  });

  it("refuses a non-INR currency field even when the text looks Indian", () => {
    const result = checkJurisdiction("Basic ₹30,000, HRA ₹15,000, Karnataka", { currency: "USD" });
    expect(result.allowed).toBe(false);
    expect(result.matched).toContain("usd_code");
  });

  it("refuses a constructed non-INR fixture end to end", () => {
    const fields = {
      currency: "US" + "D",
      state: "Tex" + "as",
      annualCtc: `${DOLLAR}120,000`,
    };
    const result = checkJurisdiction("", fields);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("NON_INDIAN_DOCUMENT");
    expect(result.matched).toEqual(expect.arrayContaining(["dollar_currency", "usd_code", "us_state_name"]));
  });

  it("recognises Indian currency labels only", () => {
    expect(isIndianCurrencyLabel("₹")).toBe(true);
    expect(isIndianCurrencyLabel("INR")).toBe(true);
    expect(isIndianCurrencyLabel("Rs.")).toBe(true);
    expect(isIndianCurrencyLabel("rupees")).toBe(true);
    expect(isIndianCurrencyLabel(undefined)).toBe(true);
    expect(isIndianCurrencyLabel("USD")).toBe(false);
    expect(isIndianCurrencyLabel("€")).toBe(false);
  });
});
