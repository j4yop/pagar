import type { Paise } from "../format";
import type { Severity, Confidence } from "../rules/rule-pack";

export type { Severity, Confidence };
export type Gender = "man" | "woman" | "other";
export type FindingKind =
  | "over_deduction"
  | "under_deduction"
  | "arithmetic"
  | "statutory_gap"
  | "clause"
  | "info"
  | "employer_cost";
export type RiskLevel = "high" | "medium" | "low";

export interface MoneyRange {
  minPaise: Paise;
  maxPaise: Paise;
}

export interface Finding {
  /** Stable slug used by the report UI, HR action pack and voice routing. */
  id: string;
  ruleId: string;
  title: string;
  severity: Severity;
  kind: FindingKind;
  /** Quantified monthly / annual impact or gap. Absent when there is no rupee claim. */
  amountPaise?: Paise;
  /** Present when the impact is a range, e.g. PF ceiling basis vs actual basis. */
  amountMaxPaise?: Paise;
  /** True when amountPaise is an annual figure (e.g. gratuity, 50% retirement total). */
  amountIsAnnual?: boolean;
  /** Short result line, e.g. "Over-deducted ₹3,600–₹4,200 this month". */
  result: string;
  explanation: string;
  formula: string;
  math: string[];
  inputs: Record<string, string | number | boolean | null>;
  sourceUrl: string;
  effectiveFrom: string;
  confidence: Confidence;
  questionForHr?: string;
  caveat?: string;
  /** Clause findings only. */
  clauseType?: string;
  quote?: string;
  riskLevel?: RiskLevel;
  /** Free-form structured extras (e.g. 50% rule monthly breakdown). */
  meta?: Record<string, unknown>;
}

export interface EarningComponent {
  code?: string;
  label: string;
  amountPaise: Paise;
}

export interface DeductionComponent {
  label: string;
  amountPaise: Paise;
}

export interface PayslipInput {
  /** Pay month in YYYY-MM format. */
  month: string;
  /** Indian state/UT code, or "OTHER" when unknown. */
  state: string;
  employerName?: string;
  employeeName?: string;
  gender?: Gender;
  /** Persons with disability: ESI ceiling ₹25,000 instead of ₹21,000. */
  disability?: boolean;
  /** Default: true when PF is deducted; can be toggled off for uncovered establishments/excluded employees. */
  pfApplicable?: boolean;
  /** Employer contributes on actual Basic+DA above the statutory ceiling. */
  pfActualBasis?: boolean;
  earnings: EarningComponent[];
  /** Explicit wage components; if absent, inferred from earnings labels/codes. */
  basicPaise?: Paise;
  daPaise?: Paise;
  retainingAllowancePaise?: Paise;
  pfEmployeePaise?: Paise;
  pfEmployerPaise?: Paise;
  epsPaise?: Paise;
  esiEmployeePaise?: Paise;
  esiEmployerPaise?: Paise;
  ptPaise?: Paise;
  tdsPaise?: Paise;
  gratuityShownAsDeductionPaise?: Paise;
  otherDeductions?: DeductionComponent[];
  netPaidPaise: Paise;
}

export interface PayslipAudit {
  kind: "payslip";
  month: string;
  state: string;
  stateName: string;
  employerName?: string;
  employeeName?: string;
  totalEarningsPaise: Paise;
  totalDeductionsPaise: Paise;
  computedNetPaise: Paise;
  netPaidPaise: Paise;
  basicPlusDaPaise: Paise;
  headlines: {
    netPaidPaise: Paise;
    arithmeticOk: boolean;
    arithmeticGapPaise: Paise;
    /** Sum of clear "error" over-deduction findings only. */
    clearOverDeduction: MoneyRange;
    /** Likely annual statutory gap (e.g. 50% rule retirement impact) — never added to the clear total. */
    likelyAnnualGap: MoneyRange;
  };
  findings: Finding[];
}

export interface OfferInput {
  employerName?: string;
  employeeName?: string;
  city?: string;
  state?: string;
  annualCtcPaise: Paise;
  fixedAnnualPaise: Paise;
  variableAnnualPaise: Paise;
  /** Stated variable % as basis points of CTC, e.g. 16.4% = 1640. */
  variablePercentStatedBps?: number;
  joiningBonusPaise?: Paise;
  employerPfAnnualPaise?: Paise;
  gratuityAnnualPaise?: Paise;
  monthlyBasicPaise: Paise;
  monthlyDaPaise?: Paise;
  monthlyRetainingAllowancePaise?: Paise;
  monthlyHraPaise?: Paise;
  monthlySpecialAllowancePaise?: Paise;
  monthlyOtherAllowances?: { label: string; amountPaise: Paise }[];
  /** True when employer contributes PF on actual Basic+DA above the ₹25,000 ceiling. */
  pfActualBasis?: boolean;
  /** Default uses the offer state for the PT estimate; unknown state → PT not estimated. */
  gender?: Gender;
  noticeDays?: number;
  probationNoticeDays?: number;
  buyoutUncapped?: boolean;
  probationMonths?: number;
  probationExtendableOnce?: boolean;
  probationExtensionUnlimited?: boolean;
  bondAmountPaise?: Paise;
  bondMonths?: number;
  bondTrainingCostStated?: boolean;
  bondTrainingCostPaise?: Paise;
  bondRecoveryBasis?: "gross" | "net" | "unknown";
  joiningBonusClawbackMonths?: number;
  joiningBonusClawbackType?: "all_or_nothing" | "pro_rata";
  joiningBonusRecoveryBasis?: "gross" | "net";
  joiningBonusClawbackOnEmployerTermination?: boolean;
  nonCompeteMonths?: number;
  nonCompetePostEmployment?: boolean;
  variableDiscretionary?: boolean;
  variableConditions?: string;
  variableMinimumGuaranteed?: boolean;
  relocationAmountPaise?: Paise;
  relocationClawbackMonths?: number;
  relocationProRata?: boolean;
  esopVestingMonths?: number;
  esopCliffMonths?: number;
  bgvRequired?: boolean;
  bgvAnyDiscrepancyTermination?: boolean;
  clausesPresent?: boolean;
}

export interface OfferScenario {
  variablePayoutBps: number;
  variablePayoutPercent: string;
  fixedGrossPaise: Paise;
  variablePaidPaise: Paise;
  joiningBonusPaise: Paise;
  employeePfAnnualPaise: Paise;
  professionalTaxAnnualPaise: Paise;
  estimatedTdsAnnualPaise: Paise;
  /** Cash reaching the bank after employee PF, PT and estimated TDS. */
  estimatedBankInHandAnnualPaise: Paise;
  estimatedBankInHandMonthlyPaise: Paise;
  /** Cash + employee PF (employee PF is a retirement asset, not lost). */
  grossCashPaise: Paise;
  employerPfAnnualPaise: Paise;
  gratuityAnnualPaise: Paise;
  note: string;
}

export interface OfferDecode {
  kind: "offer";
  employerName?: string;
  employeeName?: string;
  state: string;
  stateName: string;
  annualCtcPaise: Paise;
  components: {
    fixedGrossAnnualPaise: Paise;
    variableAnnualPaise: Paise;
    joiningBonusPaise: Paise;
    employerPfAnnualPaise: Paise;
    gratuityAnnualPaise: Paise;
    computedCtcPaise: Paise;
    ctcGapPaise: Paise;
    ctcArithmeticOk: boolean;
    variablePercentActualBps: number;
    variablePercentStatedBps: number | null;
    variablePercentOk: boolean | null;
  };
  fixedMonthly: {
    totalPaise: Paise;
    basicPaise: Paise;
    daPaise: Paise;
    retainingAllowancePaise: Paise;
    basicPlusDaPaise: Paise;
    hraPaise: Paise;
    specialAllowancePaise: Paise;
    otherAllowances: { label: string; amountPaise: Paise }[];
    basicPercentOfFixedBps: number;
    basicPlusDaPercentOfFixedBps: number;
  };
  employerCostAnnual: {
    employerPfAnnualPaise: Paise;
    gratuityAnnualPaise: Paise;
    totalPaise: Paise;
  };
  firstYearScenarios: OfferScenario[];
  headlines: {
    fixedMonthlyPaise: Paise;
    annualFixedGrossPaise: Paise;
    variableAtRiskAnnualPaise: Paise;
    employerCostAnnualPaise: Paise;
    estimatedBankInHandAt0AnnualPaise: Paise;
    estimatedBankInHandAt100AnnualPaise: Paise;
    estimatedTdsAt100AnnualPaise: Paise;
  };
  findings: Finding[];
}
