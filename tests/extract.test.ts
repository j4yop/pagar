import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it } from "vitest";
import { evaluateClauses } from "../src/lib/engine/clauses";
import { extractClauseRecordsRegex } from "../src/lib/extract/clauses-regex";
import { extractOffer } from "../src/lib/extract/offer";
import { extractPayslip } from "../src/lib/extract/payslip";

async function sampleText(name: string): Promise<string> {
  const bytes = new Uint8Array(readFileSync(resolve(process.cwd(), "public/samples", name)));
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

describe("deterministic payslip extraction from the synthetic sample PDFs", () => {
  it("reads every field of Payslip A (Karnataka)", async () => {
    const ext = extractPayslip(await sampleText("sample-payslip-a.pdf"));
    expect(ext.month).toBe("2026-11");
    expect(ext.state).toBe("KA");
    expect(ext.employerName).toBe("Sample Employer A Pvt. Ltd.");
    expect(ext.employeeName).toBe("Sample Employee A");
    expect(ext.earnings).toEqual([
      { label: "Basic Salary", amountPaise: 1_800_000 },
      { label: "House Rent Allowance", amountPaise: 900_000 },
      { label: "Special Allowance", amountPaise: 2_300_000 },
    ]);
    expect(ext.grossPaise).toBe(5_000_000);
    expect(ext.pfEmployeePaise).toBe(216_000);
    expect(ext.pfEmployerPaise).toBe(216_000);
    expect(ext.esiEmployeePaise).toBe(0);
    expect(ext.ptPaise).toBe(20_000);
    expect(ext.tdsPaise).toBe(0);
    expect(ext.otherDeductions).toEqual([]);
    expect(ext.netPaidPaise).toBe(4_764_000);
    expect(ext.confidence.netPaidPaise).toBe("high");
    expect(ext.confidence.month).toBe("high");
    expect(ext.confidence.state).toBe("high");
  });

  it("reads every field of Payslip B (Delhi) including employer ESI", async () => {
    const ext = extractPayslip(await sampleText("sample-payslip-b.pdf"));
    expect(ext.month).toBe("2026-11");
    expect(ext.state).toBe("DL");
    expect(ext.employerName).toBe("Sample Employer B Pvt. Ltd.");
    expect(ext.earnings).toEqual([
      { label: "Basic Salary", amountPaise: 3_000_000 },
      { label: "House Rent Allowance", amountPaise: 1_500_000 },
      { label: "Conveyance Allowance", amountPaise: 1_500_000 },
    ]);
    expect(ext.grossPaise).toBe(6_000_000);
    expect(ext.pfEmployeePaise).toBe(720_000);
    expect(ext.pfEmployerPaise).toBe(720_000);
    expect(ext.esiEmployeePaise).toBe(45_000);
    expect(ext.esiEmployerPaise).toBe(195_000);
    expect(ext.ptPaise).toBe(20_000);
    expect(ext.netPaidPaise).toBe(5_215_000);
  });
});

describe("deterministic offer extraction from the synthetic sample PDF", () => {
  it("reads CTC, fixed, variable, bonus, employer PF, gratuity and monthly break-up", async () => {
    const ext = extractOffer(await sampleText("sample-offer.pdf"));
    expect(ext.employerName).toBe("Northstar Analytics Pvt. Ltd.");
    expect(ext.employeeName).toBe("Sample Candidate");
    expect(ext.state).toBe("KA");
    expect(ext.city).toBe("Bengaluru");
    expect(ext.annualCtcPaise).toBe(120_000_000);
    expect(ext.fixedAnnualPaise).toBe(90_000_000);
    expect(ext.variableAnnualPaise).toBe(19_669_200);
    expect(ext.variablePercentStatedBps).toBe(1640);
    expect(ext.joiningBonusPaise).toBe(5_000_000);
    expect(ext.employerPfAnnualPaise).toBe(3_600_000);
    expect(ext.gratuityAnnualPaise).toBe(1_730_800);
    expect(ext.monthlyBasicPaise).toBe(3_000_000);
    expect(ext.monthlyHraPaise).toBe(1_500_000);
    expect(ext.monthlySpecialAllowancePaise).toBe(3_000_000);
    expect(ext.monthlyOtherAllowances).toEqual([]);
    expect(ext.pfActualBasis).toBe(false);
  });

  it("extracts verified clause records with expected fields and drops nothing from the sample", async () => {
    const text = await sampleText("sample-offer.pdf");
    const records = extractClauseRecordsRegex(text);
    const byType = Object.fromEntries(records.map((r) => [r.type, r]));
    expect(byType.bond?.fields).toMatchObject({
      amountPaise: 15_000_000,
      months: 24,
      trainingCostStated: false,
    });
    expect(byType.clawback?.fields).toMatchObject({
      months: 12,
      clawbackType: "all_or_nothing",
      clawbackOnEmployerTermination: false,
    });
    expect(byType.notice?.fields).toMatchObject({
      noticeDays: 90,
      probationNoticeDays: 30,
      buyoutUncapped: true,
    });
    expect(byType.probation?.fields).toMatchObject({
      probationMonths: 6,
      probationExtendableOnce: true,
    });
    expect(byType.non_compete?.fields).toMatchObject({ months: 12, postEmployment: true });
    expect(byType.variable?.fields).toMatchObject({
      variablePercentBps: 1640,
      variableDiscretionary: true,
      variableMinimumGuaranteed: false,
    });
    expect(byType.bgv).toBeTruthy();

    const findings = evaluateClauses(records, text);
    const risk = Object.fromEntries(findings.filter((f) => f.kind === "clause").map((f) => [f.clauseType, f.riskLevel]));
    expect(risk.bond).toBe("high");
    expect(risk.clawback).toBe("high");
    expect(risk.notice).toBe("high");
    expect(risk.variable).toBe("high");
    expect(risk.probation).toBe("medium");
    expect(risk.non_compete).toBe("medium");
    expect(risk.bgv).toBe("low");
    for (const f of findings) {
      expect(f.quote).toBeTruthy();
      expect(f.inputs.quoteStatus).toBe("verified");
    }
  });
});

describe("extractor robustness (fresh text, not samples)", () => {
  it("parses a differently-formatted payslip with a header-less two-column layout", () => {
    const text = `ACME Industries Limited
Salary Slip for the Month of October 2026
Employee Name: Rohan Verma
Location: Pune, Maharashtra
Basic 25000.00
Dearness Allowance 5000.00
HRA 12000.00
Conveyance Allowance 2000.00
Gross Earnings ₹44,000
PF Employee ₹1,800
ESI ₹0
Professional Tax ₹200
TDS ₹0
Net Pay ₹42,000`;
    const ext = extractPayslip(text);
    expect(ext.month).toBe("2026-10");
    expect(ext.state).toBe("MH");
    expect(ext.employerName).toBe("ACME Industries Limited");
    expect(ext.earnings).toEqual([
      { label: "Basic", amountPaise: 2_500_000 },
      { label: "Dearness Allowance", amountPaise: 500_000 },
      { label: "HRA", amountPaise: 1_200_000 },
      { label: "Conveyance Allowance", amountPaise: 200_000 },
    ]);
    expect(ext.grossPaise).toBe(4_400_000);
    expect(ext.pfEmployeePaise).toBe(180_000);
    expect(ext.ptPaise).toBe(20_000);
    expect(ext.netPaidPaise).toBe(4_200_000);
  });

  it("flags missing fields as low confidence instead of inventing values", () => {
    const ext = extractPayslip("Some random note with no salary details.");
    expect(ext.month).toBeNull();
    expect(ext.state).toBeNull();
    expect(ext.netPaidPaise).toBeNull();
    expect(ext.earnings).toEqual([]);
    expect(ext.confidence.netPaidPaise).toBe("low");
    expect(ext.warnings.length).toBeGreaterThan(0);
  });

  it("parses an offer with annual basic rows in the CTC table and no monthly block", () => {
    const text = `Offer letter from Zenith Softtech Pvt. Ltd.
Candidate: Asha Nair · Work location: Kochi, Kerala
Total annual CTC ₹18,00,000
Basic salary ₹7,20,000 per year
HRA ₹3,60,000 per year
Special Allowance ₹3,60,000 per year
Annual fixed gross ₹14,40,000
Performance bonus ₹2,00,000 (11.1% of CTC)
Employer PF contribution ₹43,200
Gratuity ₹36,000
Joining bonus ₹1,00,000`;
    const ext = extractOffer(text);
    expect(ext.state).toBe("KL");
    expect(ext.annualCtcPaise).toBe(180_000_000);
    expect(ext.fixedAnnualPaise).toBe(144_000_000);
    expect(ext.variableAnnualPaise).toBe(20_000_000);
    expect(ext.variablePercentStatedBps).toBe(1110);
    expect(ext.joiningBonusPaise).toBe(10_000_000);
    expect(ext.employerPfAnnualPaise).toBe(4_320_000);
    expect(ext.gratuityAnnualPaise).toBe(3_600_000);
    expect(ext.monthlyBasicPaise).toBe(6_000_000);
    expect(ext.monthlyHraPaise).toBe(3_000_000);
    expect(ext.monthlySpecialAllowancePaise).toBe(3_000_000);
  });
});
