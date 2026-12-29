import {
  formatINR,
  formatINRRange,
  pctOfPaise,
  roundHalfUp,
  statutoryTolerance,
  sumPaise,
  type Paise,
} from "../format";
import { PF, RULE_META } from "../rules/rule-pack";
import type { Finding } from "./types";

export interface PfMonthInfo {
  month: string;
  isSplitMonth: boolean;
  legacy: boolean;
  ceilingPaise: Paise;
  ruleId: "PF_CEILING_2026_09_17" | "PF_SPLIT_2026_09" | "PF_CEILING_LEGACY";
  ruleMeta: (typeof RULE_META)[keyof typeof RULE_META];
}

export function pfMonthInfo(month: string): PfMonthInfo {
  if (month === PF.splitMonth) {
    return {
      month,
      isSplitMonth: true,
      legacy: false,
      ceilingPaise: PF.ceilingPaiseCurrent,
      ruleId: "PF_SPLIT_2026_09",
      ruleMeta: RULE_META.PF_SPLIT_2026_09,
    };
  }
  if (month < "2026-09") {
    return {
      month,
      isSplitMonth: false,
      legacy: true,
      ceilingPaise: PF.ceilingPaiseBeforeSep2026,
      ruleId: "PF_CEILING_LEGACY",
      ruleMeta: RULE_META.PF_CEILING_LEGACY,
    };
  }
  return {
    month,
    isSplitMonth: false,
    legacy: false,
    ceilingPaise: PF.ceilingPaiseCurrent,
    ruleId: "PF_CEILING_2026_09_17",
    ruleMeta: RULE_META.PF_CEILING_2026_09_17,
  };
}

export interface PfWagesResult {
  info: PfMonthInfo;
  /** PF wages after the statutory ceiling (or split-month caps). */
  cappedPfWagesPaise: Paise;
  /** Employee PF expected on the statutory ceiling basis. */
  expectedCeilingPfPaise: Paise;
  /** 12% of full Basic+DA — maximum if the employer contributes on actual wages. */
  expectedActualBasisPfPaise: Paise;
  /** EPS cap: 8.33% of capped PF wages, never above ₹2,082.50. */
  epsCapPaise: Paise;
  math: string[];
}

/** Compute capped PF wages and expected employee PF for a pay month. */
export function pfWagesForMonth(month: string, pfWagesPaise: Paise): PfWagesResult {
  const wages = Math.max(0, Math.round(pfWagesPaise));
  const info = pfMonthInfo(month);
  const math: string[] = [];

  if (info.isSplitMonth) {
    const s = PF.split;
    const firstWages = roundHalfUp(wages * s.firstDays, s.daysInMonth);
    const secondWages = roundHalfUp(wages * s.secondDays, s.daysInMonth);
    const firstCapped = Math.min(firstWages, s.firstCapPaise);
    const secondCapped = Math.min(secondWages, s.secondCapPaise);
    const capped = sumPaise([firstCapped, secondCapped]);
    const expectedCeiling = pctOfPaise(capped, PF.employeeBps);
    const expectedActual = pctOfPaise(wages, PF.employeeBps);
    const epsCap = Math.min(pctOfPaise(capped, PF.epsBps), PF.epsCapPaise);
    math.push(
      `September 2026 split month: 1–16 Sep ceiling ₹15,000 → cap ${formatINR(s.firstCapPaise, { showPaise: true })}; 17–30 Sep ceiling ₹25,000 → cap ${formatINR(s.secondCapPaise, { showPaise: true })}`,
      `1–16 Sep: min(₹${formatWages(wages)} × 16/30 = ${formatINR(firstWages, { showPaise: true })}, ${formatINR(s.firstCapPaise, { showPaise: true })}) = ${formatINR(firstCapped, { showPaise: true })}`,
      `17–30 Sep: min(₹${formatWages(wages)} × 14/30 = ${formatINR(secondWages, { showPaise: true })}, ${formatINR(s.secondCapPaise, { showPaise: true })}) = ${formatINR(secondCapped, { showPaise: true })}`,
      `Capped PF wages = ${formatINR(capped, { showPaise: true })} → employee PF at 12% = ${formatINR(expectedCeiling, { showPaise: true })}`,
    );
    return {
      info,
      cappedPfWagesPaise: capped,
      expectedCeilingPfPaise: expectedCeiling,
      expectedActualBasisPfPaise: expectedActual,
      epsCapPaise: epsCap,
      math,
    };
  }

  const capped = Math.min(wages, info.ceilingPaise);
  const expectedCeiling = pctOfPaise(capped, PF.employeeBps);
  const expectedActual = pctOfPaise(wages, PF.employeeBps);
  const epsCap = Math.min(pctOfPaise(capped, PF.epsBps), PF.epsCapPaise);
  math.push(
    `PF wages (Basic+DA) = ${formatINR(wages, { showPaise: true })}`,
    info.legacy
      ? `Ceiling before 17 Sep 2026 = ${formatINR(info.ceilingPaise)} → capped PF wages = ${formatINR(capped)}`
      : `Ceiling from 17 Sep 2026 = ${formatINR(info.ceilingPaise)} → capped PF wages = ${formatINR(capped)}`,
    `Expected employee PF = 12% × ${formatINR(capped)} = ${formatINR(expectedCeiling, { showPaise: true })}`,
  );
  return {
    info,
    cappedPfWagesPaise: capped,
    expectedCeilingPfPaise: expectedCeiling,
    expectedActualBasisPfPaise: expectedActual,
    epsCapPaise: epsCap,
    math,
  };
}

function formatWages(paise: Paise): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(paise / 100);
}

export interface PfAuditInput {
  month: string;
  basicPlusDaPaise: Paise;
  pfEmployeePaise?: Paise;
  pfEmployerPaise?: Paise;
  epsPaise?: Paise;
  /** Default: true when PF is deducted, or when Basic+DA is within the ceiling; otherwise false. */
  pfApplicable?: boolean;
  /** Narrow the expected base: true = actual Basic+DA, false = statutory ceiling, undefined = range. */
  pfActualBasis?: boolean;
  totalRemunerationPaise?: Paise;
}

/**
 * Audit employee PF. Over-deduction is an "error" only above the highest permissible base
 * (actual Basic+DA when the employer contributes on actual wages, otherwise the ceiling).
 */
export function auditPf(input: PfAuditInput): Finding[] {
  const findings: Finding[] = [];
  const basicDa = Math.max(0, Math.round(input.basicPlusDaPaise));
  const actual = Math.max(0, Math.round(input.pfEmployeePaise ?? 0));
  const result = pfWagesForMonth(input.month, basicDa);
  const { info } = result;

  // PF applicability is only treated as "off" when the caller explicitly confirms it.
  // If PF is simply missing from the payslip and applicability is unknown, Pagar asks
  // about coverage/exclusion ("verify") rather than declaring PF not applicable.
  const applicabilityConfirmedOff = input.pfApplicable === false;

  const baseInputs = {
    month: input.month,
    pfWagesBasicPlusDaPaise: basicDa,
    pfEmployeePaise: actual,
    pfEmployerPaise: input.pfEmployerPaise ?? null,
    pfApplicable: input.pfApplicable ?? null,
    pfActualBasis: input.pfActualBasis ?? null,
    cappedPfWagesPaise: result.cappedPfWagesPaise,
    expectedCeilingPfPaise: result.expectedCeilingPfPaise,
    expectedActualBasisPfPaise: result.expectedActualBasisPfPaise,
    ceilingPaise: info.ceilingPaise,
    totalRemunerationPaise: input.totalRemunerationPaise ?? null,
  };

  if (applicabilityConfirmedOff) {
    if (actual > 0) {
      findings.push({
        id: "pf",
        ruleId: info.ruleId,
        title: "PF deducted although PF applicability is switched off",
        severity: "verify",
        kind: "under_deduction",
        result: `PF ${formatINR(actual)} was deducted while PF applicability is off`,
        explanation:
          "You marked PF as not applicable (for example an establishment under 20 employees or an excluded employee), but the payslip shows an employee PF deduction. Confirm coverage or consent with payroll. Pagar is not treating this as an over-deduction.",
        formula: "Compare payslip employee PF with the PF applicability you confirmed",
        math: [`Payslip employee PF = ${formatINR(actual)}`, "PF applicability confirmed as off"],
        inputs: baseInputs,
        sourceUrl: info.ruleMeta.sourceUrl,
        effectiveFrom: info.ruleMeta.effectiveFrom,
        confidence: info.ruleMeta.confidence,
        questionForHr: "PF is marked as not applicable for me — can you confirm why PF was still deducted?",
        caveat: info.ruleMeta.caveat,
      });
    } else {
      findings.push({
        id: "pf",
        ruleId: info.ruleId,
        title: "PF not applicable — not checked",
        severity: "ok",
        kind: "info",
        result: "No employee PF deducted; PF applicability marked off",
        explanation:
          "PF is treated as not applicable based on your confirmation, so Pagar has not flagged missing PF. If your employer is covered and you are not an excluded employee, turn PF applicability on and re-run.",
        formula: "No PF check when PF applicability is off",
        math: ["PF applicability confirmed as off", "No employee PF deducted"],
        inputs: baseInputs,
        sourceUrl: info.ruleMeta.sourceUrl,
        effectiveFrom: info.ruleMeta.effectiveFrom,
        confidence: info.ruleMeta.confidence,
        caveat: info.ruleMeta.caveat,
      });
    }
    return findings;
  }

  const ceilingExpected = result.expectedCeilingPfPaise;
  const actualExpected = Math.max(ceilingExpected, result.expectedActualBasisPfPaise);
  const rangeApplies = input.pfActualBasis === undefined && actualExpected > ceilingExpected;
  const lower = input.pfActualBasis === true ? actualExpected : ceilingExpected;
  const upper = input.pfActualBasis === false ? ceilingExpected : actualExpected;
  const expectedLabel = formatINRRange(lower, upper);
  const tolerance = statutoryTolerance(upper);

  const math = [...result.math];
  if (actualExpected > ceilingExpected) {
    math.push(
      `If the employer contributes on actual Basic+DA: 12% × ${formatINR(basicDa)} = ${formatINR(actualExpected)}`,
    );
  }
  if (input.totalRemunerationPaise && input.totalRemunerationPaise > basicDa) {
    math.push(`Total gross earnings on the payslip = ${formatINR(input.totalRemunerationPaise)}`);
  }
  math.push(
    `Expected employee PF ${rangeApplies ? "range" : "value"} = ${expectedLabel} (tolerance ±${formatINR(tolerance)})`,
    `Payslip employee PF = ${formatINR(actual)}`,
  );

  const common = {
    id: "pf",
    ruleId: info.ruleId,
    sourceUrl: info.ruleMeta.sourceUrl,
    effectiveFrom: info.ruleMeta.effectiveFrom,
    confidence: info.ruleMeta.confidence,
    caveat: info.ruleMeta.caveat,
  };

  if (actual === 0) {
    findings.push({
      ...common,
      title: "No employee PF deducted — confirm coverage or exclusion",
      severity: "verify",
      kind: "under_deduction",
      result: `No employee PF deducted; expected ${expectedLabel} if PF applies`,
      explanation:
        "No employee PF appears on this payslip. PF may not apply if the establishment is not covered or you are an excluded employee, so Pagar marks this 'verify' rather than an error. Confirm coverage with payroll; any shortfall is not money on the table for you.",
      formula: "Expected employee PF = 12% × capped PF wages",
      math,
      inputs: baseInputs,
      questionForHr: "Can you confirm whether PF applies to my establishment and whether I am an excluded employee?",
    });
    return findings;
  }

  if (actual > upper + tolerance) {
    const overMin = actual - upper;
    const overMax = actual - lower;
    const isRange = overMax > overMin;
    const explanation = rangeApplies
      ? `Employee PF of ${formatINR(actual)} is above even the highest permissible base. On Basic+DA of ${formatINR(basicDa)}, expected PF is ${formatINR(ceilingExpected)} (ceiling basis) to ${formatINR(actualExpected)} (if the employer contributes on actual Basic+DA). ${rangeApplies ? "The payslip appears to compute PF on a larger base such as gross earnings including HRA/conveyance." : "The payslip appears to compute PF on a larger base than Basic+DA."}`
      : `Employee PF of ${formatINR(actual)} is above the expected ${formatINR(upper)} for Basic+DA of ${formatINR(basicDa)}. The payslip appears to compute PF on a larger base than Basic+DA.`;
    findings.push({
      ...common,
      title: "PF over-deducted",
      severity: "error",
      kind: "over_deduction",
      amountPaise: overMin,
      amountMaxPaise: overMax,
      result: `Over-deducted ${formatINRRange(overMin, overMax)} this month`,
      explanation,
      formula: "Expected PF = 12% × capped PF wages (ceiling); maximum = 12% × actual Basic+DA; over-deduction = payslip PF − expected",
      math: [
        ...math,
        `Over-deducted ${isRange ? "range" : "amount"} = ${formatINR(actual)} − ${formatINR(upper)}${isRange ? ` (up to ${formatINR(actual)} − ${formatINR(lower)})` : ""} = ${formatINRRange(overMin, overMax)}`,
      ],
      inputs: baseInputs,
      questionForHr: `Can you confirm PF is calculated on Basic+DA (statutory ceiling) and refund the excess ${formatINRRange(overMin, overMax)} with a revised payslip?`,
      meta: { overDeductionMinPaise: overMin, overDeductionMaxPaise: overMax, expectedLowerPaise: lower, expectedUpperPaise: upper },
    });
  } else if (actual < lower - tolerance) {
    const shortfall = lower - actual;
    findings.push({
      ...common,
      title: "PF deducted below the expected amount",
      severity: "verify",
      kind: "under_deduction",
      result: `PF ${formatINR(actual)} is below the expected ${expectedLabel}`,
      explanation: `Employee PF of ${formatINR(actual)} is below the expected ${expectedLabel} for Basic+DA of ${formatINR(basicDa)}. This may reflect an excluded employee or a payroll shortfall; it is not an over-deduction. Ask payroll to confirm.`,
      formula: "Expected employee PF = 12% × capped PF wages",
      math: [...math, `Shortfall = ${expectedLabel} − ${formatINR(actual)} (up to ${formatINR(shortfall)})`],
      inputs: baseInputs,
      questionForHr: `Can you confirm why employee PF is ${formatINR(actual)} instead of the expected ${expectedLabel}?`,
    });
  } else {
    const withinRange = actual > lower + tolerance || (rangeApplies && actual > ceilingExpected + tolerance);
    findings.push({
      ...common,
      title: "PF deduction matches the expected range",
      // September 2026 is a split month: an amount above the split ceiling is consistent
      // with an actual-basis contribution but is kept "verify" so payroll confirms it.
      severity: withinRange && info.isSplitMonth ? "verify" : "ok",
      kind: "info",
      result: `PF ${formatINR(actual)} matches expected ${expectedLabel}`,
      explanation: withinRange
        ? `Employee PF of ${formatINR(actual)} is within the expected ${expectedLabel}. It is above the ceiling-basis amount, consistent with the employer contributing on actual Basic+DA; confirm the PF wage basis in payroll.`
        : `Employee PF of ${formatINR(actual)} matches the expected amount for Basic+DA of ${formatINR(basicDa)} under the ${info.isSplitMonth ? "September 2026 split-month rule" : "statutory PF ceiling"}.`,
      formula: "Expected employee PF = 12% × capped PF wages",
      math,
      inputs: baseInputs,
      questionForHr: withinRange
        ? "Can you confirm whether employer and employee PF are paid on actual Basic+DA above the statutory ceiling?"
        : undefined,
    });
  }

  // Optional EPS cap check (employer-side; never part of the employee's over-deduction headline).
  if (input.epsPaise !== undefined && input.epsPaise > 0) {
    const epsTol = statutoryTolerance(result.epsCapPaise);
    if (input.epsPaise > result.epsCapPaise + epsTol) {
      findings.push({
        ...common,
        id: "pf_eps",
        title: "EPS contribution shown above the 8.33% cap",
        severity: "verify",
        kind: "employer_cost",
        amountPaise: input.epsPaise - result.epsCapPaise,
        result: `EPS ${formatINR(input.epsPaise)} is above the cap ${formatINR(result.epsCapPaise)}`,
        explanation:
          "The employer's EPS share is 8.33% of capped PF wages (up to ₹2,082.50 at the ₹25,000 ceiling). An amount above that should be checked; this is an employer-side allocation, not an employee over-deduction.",
        formula: "EPS cap = 8.33% × capped PF wages; any employer PF above EPS goes to EPF",
        math: [
          `Capped PF wages = ${formatINR(result.cappedPfWagesPaise, { showPaise: true })}`,
          `EPS cap = 8.33% × capped PF wages = ${formatINR(result.epsCapPaise, { showPaise: true })}`,
          `EPS shown = ${formatINR(input.epsPaise)}`,
        ],
        inputs: { ...baseInputs, epsPaise: input.epsPaise, epsCapPaise: result.epsCapPaise },
        questionForHr: "Can you confirm the EPS part of employer PF is capped at 8.33% of capped PF wages?",
      });
    }
  }

  return findings;
}
