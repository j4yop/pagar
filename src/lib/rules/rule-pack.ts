/**
 * Pagar rule pack — India only, INR in integer paise, dated and cited.
 * Figures marked "verify" or with medium/low confidence must stay labelled that way in the UI.
 * This is not legal or tax advice.
 */

import type { Paise } from "../format";

export type Severity = "error" | "likely" | "verify" | "ok" | "not_checked";
export type Confidence = "high" | "medium" | "low";

const R = (rupees: number): Paise => Math.round(rupees * 100);

export interface RuleMeta {
  id: string;
  title: string;
  effectiveFrom: string;
  sourceUrl: string;
  confidence: Confidence;
  caveat?: string;
}

export const RULE_META = {
  WAGE_50_2019: {
    id: "WAGE_50_2019",
    title: "50% wage rule (Code on Wages 2019, s.2(y) first proviso)",
    effectiveFrom: "2025-11-21",
    sourceUrl: "https://www.simpletaxindia.net/2025/11/wages-under-labour-code.html",
    confidence: "high",
    caveat:
      "Rule high confidence; application to PF and gratuity is new, so Pagar labels the impact 'likely'. Special allowance is not in the statutory exclusion list, so the real impact can be larger. Not legal advice.",
  },
  PF_CEILING_2026_09_17: {
    id: "PF_CEILING_2026_09_17",
    title: "EPF wage ceiling ₹25,000 from 17 Sep 2026 (S.O. 5109(E))",
    effectiveFrom: "2026-09-17",
    sourceUrl: "https://kredily.com/pf-wage-ceiling-25000",
    confidence: "high",
    caveat:
      "Coverage: establishments with 20+ employees; excluded employees who joined above the ceiling; employer may contribute on actual wages above the ceiling — Pagar shows the ceiling-to-actual range.",
  },
  PF_CEILING_LEGACY: {
    id: "PF_CEILING_LEGACY",
    title: "EPF wage ceiling ₹15,000 before 17 Sep 2026",
    effectiveFrom: "2014-09-01",
    sourceUrl: "https://www.epfindia.gov.in/",
    confidence: "high",
    caveat: "For pay months before September 2026, the EPF wage ceiling was ₹15,000/month.",
  },
  PF_SPLIT_2026_09: {
    id: "PF_SPLIT_2026_09",
    title: "September 2026 split-month PF ceiling",
    effectiveFrom: "2026-09-01",
    sourceUrl: "https://www.indianhrm.com/blog/september-2026-pf-split-month-calculation",
    confidence: "high",
    caveat:
      "September 2026 only: 1–16 Sep uses the ₹15,000 ceiling pro-rated (₹8,000 cap); 17–30 Sep uses ₹25,000 pro-rated (₹11,666.67 cap).",
  },
  ESI_2026_11_21: {
    id: "ESI_2026_11_21",
    title: "ESI ceiling ₹21,000 under Code on Social Security 2020 (S.O. 6339(E))",
    effectiveFrom: "2026-11-21",
    sourceUrl:
      "https://www.corplawupdates.in/updates/esi-wage-ceiling-21000-code-social-security-2026",
    confidence: "high",
    caveat:
      "Ceiling and rates high confidence. The contribution base in grey zones (gross above the ceiling, Basic+DA below) is unsettled → Pagar marks 'verify' with no rupee claim.",
  },
  PT_KA: {
    id: "PT_KA",
    title: "Karnataka professional tax (Karnataka Act 33 of 2025)",
    effectiveFrom: "2025-04-01",
    sourceUrl: "https://ptax.karnataka.gov.in/",
    confidence: "high",
    caveat: "₹200/month for salary ≥ ₹25,000; ₹300 in February; ₹2,500 annual cap. First payslip or mid-year joiner may differ.",
  },
  PT_MH: {
    id: "PT_MH",
    title: "Maharashtra professional tax",
    effectiveFrom: "2026-04-01",
    sourceUrl: "https://academy.salarybox.in/professional-tax/maharashtra",
    confidence: "medium",
    caveat:
      "Women are exempt up to ₹25,000/month; above that ₹200/month (₹300 in February). Men pay ₹175 for ₹7,501–10,000. Verify against the state portal; unspecified gender below ₹25,000 is 'verify'.",
  },
  PT_WB: {
    id: "PT_WB",
    title: "West Bengal professional tax",
    effectiveFrom: "2026-04-01",
    sourceUrl: "https://hrone.cloud/blog/professional-tax-slab-rates-2026-27",
    confidence: "medium",
    caveat: "Rates from 2026 compliance summaries; verify against the state portal.",
  },
  PT_AP_TG: {
    id: "PT_AP_TG",
    title: "Andhra Pradesh / Telangana professional tax",
    effectiveFrom: "2026-04-01",
    sourceUrl: "https://hrone.cloud/blog/professional-tax-slab-rates-2026-27",
    confidence: "medium",
    caveat: "Rates from 2026 compliance summaries; verify against the state portal.",
  },
  PT_TN: {
    id: "PT_TN",
    title: "Tamil Nadu professional tax (half-yearly, reference only)",
    effectiveFrom: "2026-04-01",
    sourceUrl: "https://hrone.cloud/blog/professional-tax-slab-rates-2026-27",
    confidence: "medium",
    caveat:
      "Half-yearly liability is shown as a reference only. Monthly deduction and last-month adjustment practices vary, so Pagar never auto-flags an error for Tamil Nadu.",
  },
  PT_NIL: {
    id: "PT_NIL",
    title: "No professional tax states in the verified pack",
    effectiveFrom: "2026-04-01",
    sourceUrl:
      "https://www.esalahkaar.com/blog/what-is-professional-tax-on-your-salary-2026-india-guide",
    confidence: "medium",
    caveat:
      "Delhi's no-PT position is verified for v1 → a PT deduction there is an 'error'. Uttar Pradesh, Haryana, Rajasthan, Punjab, Himachal Pradesh and Uttarakhand → 'likely' until their state portals are checked and dated in the pack.",
  },
  PT_STATE_NOT_IN_PACK: {
    id: "PT_STATE_NOT_IN_PACK",
    title: "Professional tax — state not in the verified v1 pack",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://www.esalahkaar.com/blog/what-is-professional-tax-on-your-salary-2026-india-guide",
    confidence: "low",
    caveat:
      "Pagar v1 has verified schedules only for Karnataka, Maharashtra, West Bengal, Andhra Pradesh, Telangana, Tamil Nadu and the listed no-PT states. Other Indian states and 'Other / not sure' are reported as not checked.",
  },
  GRATUITY: {
    id: "GRATUITY",
    title: "Gratuity (Payment of Gratuity Act 1972, carried into Code on Social Security 2020)",
    effectiveFrom: "2025-11-21",
    sourceUrl: "https://labour.gov.in/",
    confidence: "high",
    caveat:
      "Formula high confidence: 15/26 × last drawn Basic+DA × years of service; eligible after 5 years (fixed-term employees after 1 year under the Code). Confirm scheme rules.",
  },
  TDS_SANITY_2026_27: {
    id: "TDS_SANITY_2026_27",
    title: "TDS sanity estimate — FY 2026-27 new regime (not tax advice)",
    effectiveFrom: "2026-04-01",
    sourceUrl: "https://taxclue.in/income-tax-slab-fy-2026-27",
    confidence: "low",
    caveat:
      "Sanity estimate only: new regime, standard deduction ₹75,000, no other income or declarations. Actual TDS depends on regime, declarations, variable pay, previous employer and other income. Never an 'error'.",
  },
  NET_ARITH: {
    id: "NET_ARITH",
    title: "Payslip net-pay arithmetic",
    effectiveFrom: "2026-01-01",
    sourceUrl: "https://www.simpletaxindia.net/2025/11/wages-under-labour-code.html",
    confidence: "high",
    caveat: "Sum of earnings − sum of deductions must equal net pay within ₹1.",
  },
  OFFER_CTC_ARITH: {
    id: "OFFER_CTC_ARITH",
    title: "Offer CTC arithmetic and variable % check",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "high",
    caveat: "Component sum must equal stated CTC within rounding; variable % is checked against stated % within 0.10 percentage points.",
  },
  CLAUSE_BOND: {
    id: "CLAUSE_BOND",
    title: "Service bond / employment bond clause",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "medium",
    caveat:
      "Obligation indicator only, not an enforceability opinion. Enforceability turns on reasonableness and actual training cost; a 2025 Supreme Court decision upheld a ₹2 lakh / 3-year bank bond on its facts.",
  },
  CLAUSE_CLAWBACK: {
    id: "CLAUSE_CLAWBACK",
    title: "Joining bonus / relocation clawback clause",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "medium",
    caveat: "Obligation indicator only; check pro-rata vs all-or-nothing and gross vs net recovery.",
  },
  CLAUSE_NOTICE: {
    id: "CLAUSE_NOTICE",
    title: "Notice period and buyout",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "medium",
    caveat: "Obligation indicator only; ask whether buyout is allowed and how it is calculated.",
  },
  CLAUSE_PROBATION: {
    id: "CLAUSE_PROBATION",
    title: "Probation and extension",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "medium",
    caveat: "Obligation indicator only; ask about confirmation criteria and notice during probation.",
  },
  CLAUSE_NON_COMPETE: {
    id: "CLAUSE_NON_COMPETE",
    title: "Post-employment non-compete (Indian Contract Act 1872, s.27)",
    effectiveFrom: "1872-09-01",
    sourceUrl: "https://www.indiacode.nic.in/",
    confidence: "high",
    caveat:
      "Agreements in restraint of trade are void under s.27; post-employment non-competes are generally unenforceable in India, while confidentiality and non-solicit terms may still apply. Not legal advice.",
  },
  CLAUSE_VARIABLE: {
    id: "CLAUSE_VARIABLE",
    title: "Variable pay / performance bonus conditions",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "medium",
    caveat: "Obligation indicator only; variable pay is not guaranteed unless the clause says so.",
  },
  CLAUSE_RELOCATION: {
    id: "CLAUSE_RELOCATION",
    title: "Relocation repayment clause",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "medium",
    caveat: "Obligation indicator only; check clawback window, pro-rata and whether recovery is gross or net.",
  },
  CLAUSE_ESOP: {
    id: "CLAUSE_ESOP",
    title: "ESOP / equity vesting",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "low",
    caveat: "Pagar does not value ESOPs; ask for vesting schedule, exercise price, dilution and leaver treatment.",
  },
  CLAUSE_BGV: {
    id: "CLAUSE_BGV",
    title: "Background verification",
    effectiveFrom: "2026-12-29",
    sourceUrl:
      "https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check",
    confidence: "medium",
    caveat: "Obligation indicator only; ask what documents are required and the timeline.",
  },
  JURISDICTION_IN: {
    id: "JURISDICTION_IN",
    title: "India-only jurisdiction gate",
    effectiveFrom: "2026-12-29",
    sourceUrl: "https://www.sarvam.ai/year-end-hackathon",
    confidence: "high",
    caveat:
      "Pagar audits Indian payroll documents in INR only. Documents in another currency, or carrying non-Indian statutory markers, are refused rather than mapped onto Indian rules.",
  },
} as const satisfies Record<string, RuleMeta>;

export type RuleId = keyof typeof RULE_META;

export const WAGE_50 = {
  minimumWageBps: 5000,
  employeePfBps: 1200,
  employerPfBps: 1200,
  gratuityDaysPerYear: 15,
  gratuityDaysBase: 26,
  /** 15/26/12 ≈ 4.81% of annual Basic+DA accrues per year. */
  annualAccrualBpsOfAnnualBasicDa: 481,
} as const;

export const PF = {
  ceilingPaiseCurrent: R(25000),
  ceilingPaiseBeforeSep2026: R(15000),
  effectiveFrom: "2026-09-17",
  previousCeilingUntil: "2026-09-16",
  employeeBps: 1200,
  employerBps: 1200,
  epsBps: 833,
  epsCapPaise: R(2082.5),
  edliBps: 50,
  adminBps: 50,
  splitMonth: "2026-09",
  split: {
    daysInMonth: 30,
    firstDays: 16,
    secondDays: 14,
    firstCeilingPaise: R(15000),
    secondCeilingPaise: R(25000),
    firstCapPaise: R(8000),
    secondCapPaise: R(11666.67),
  },
} as const;

export const ESI = {
  ceilingPaise: R(21000),
  ceilingPwdPaise: R(25000),
  employeeBps: 75,
  employerBps: 325,
  effectiveFrom: "2026-11-21",
} as const;

export const PT = {
  KA: {
    thresholdPaise: R(25000),
    monthlyPaise: R(200),
    februaryPaise: R(300),
    annualCapPaise: R(2500),
  },
  MH: {
    men: [
      { upToPaise: R(7500), monthlyPaise: R(0), februaryPaise: R(0) },
      { upToPaise: R(10000), monthlyPaise: R(175), februaryPaise: R(175) },
      { upToPaise: null, monthlyPaise: R(200), februaryPaise: R(300) },
    ],
    women: [
      { upToPaise: R(25000), monthlyPaise: R(0), februaryPaise: R(0) },
      { upToPaise: null, monthlyPaise: R(200), februaryPaise: R(300) },
    ],
  },
  WB: [
    { upToPaise: R(10000), monthlyPaise: R(0) },
    { upToPaise: R(15000), monthlyPaise: R(110) },
    { upToPaise: R(25000), monthlyPaise: R(130) },
    { upToPaise: R(40000), monthlyPaise: R(150) },
    { upToPaise: null, monthlyPaise: R(200) },
  ],
  AP_TG: [
    { upToPaise: R(15000), monthlyPaise: R(0) },
    { upToPaise: R(20000), monthlyPaise: R(150) },
    { upToPaise: null, monthlyPaise: R(200) },
  ],
  TN_HALF_YEARLY: [
    { upToPaise: R(21000), halfYearlyPaise: R(0) },
    { upToPaise: R(30000), halfYearlyPaise: R(180) },
    { upToPaise: R(45000), halfYearlyPaise: R(425) },
    { upToPaise: R(60000), halfYearlyPaise: R(930) },
    { upToPaise: R(75000), halfYearlyPaise: R(1025) },
    { upToPaise: null, halfYearlyPaise: R(1250) },
  ],
  nilVerifiedError: ["DL"] as string[],
  nilLikely: ["UP", "HR", "RJ", "PB", "HP", "UK"] as string[],
} as const;

export const GRATUITY = {
  daysPerYear: 15,
  daysBase: 26,
  eligibilityYears: 5,
  fixedTermEligibilityYears: 1,
} as const;

export const TDS = {
  effectiveFrom: "2026-04-01",
  standardDeductionPaise: R(75000),
  rebate87ACapPaise: R(60000),
  rebate87ATaxableLimitPaise: R(1200000),
  cessBps: 400,
  slabs: [
    { upToPaise: R(400000), rateBps: 0 },
    { upToPaise: R(800000), rateBps: 500 },
    { upToPaise: R(1200000), rateBps: 1000 },
    { upToPaise: R(1600000), rateBps: 1500 },
    { upToPaise: R(2000000), rateBps: 2000 },
    { upToPaise: R(2400000), rateBps: 2500 },
    { upToPaise: null, rateBps: 3000 },
  ],
} as const;

export const OFFER = {
  /** Stated variable % may differ from computed % by up to 0.10 percentage points. */
  variablePercentToleranceBps: 10,
  /** CTC component sum may differ from stated CTC by up to ₹10 (monthly × 12 rounding). */
  ctcArithmeticTolerancePaise: R(10),
  variableScenariosBps: [0, 5000, 10000] as const,
} as const;

export const JURISDICTION_MESSAGE =
  "Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document.";
