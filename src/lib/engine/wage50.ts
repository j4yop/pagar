import {
  basisPointsOf,
  formatINR,
  formatINRRange,
  formatPercentBps,
  pctOfPaise,
  roundHalfUp,
  type Paise,
} from "../format";
import { PF, RULE_META, WAGE_50 } from "../rules/rule-pack";
import type { Finding } from "./types";

/** Gratuity accrued per year on a monthly Basic+DA wage base: 15/26 × monthly Basic+DA. */
export function gratuityAnnualAccrualPaise(monthlyBasicDaPaise: Paise): Paise {
  return roundHalfUp(monthlyBasicDaPaise * WAGE_50.gratuityDaysPerYear, WAGE_50.gratuityDaysBase);
}

export interface Wage50Input {
  /** Monthly total remuneration (gross earnings / fixed gross). */
  totalRemunerationPaise: Paise;
  /** Monthly Basic + DA + retaining allowance. */
  basicPlusDaPaise: Paise;
  /** Statutory PF wage ceiling for the month; defaults to ₹25,000. */
  pfCeilingPaise?: Paise;
  /** Whether employer contributes on actual wages above the ceiling. */
  pfActualBasis?: boolean;
  /** Used only in the HR question, e.g. "fixed gross" or "total remuneration". */
  contextLabel?: string;
}

export interface Wage50Check {
  finding: Finding;
  ratioBps: number;
  floorPaise: Paise;
  extraPaise: Paise;
  employeePfDeltaMonthlyCeilingPaise: Paise;
  employerPfDeltaMonthlyCeilingPaise: Paise;
  employeePfDeltaMonthlyActualPaise: Paise;
  employerPfDeltaMonthlyActualPaise: Paise;
  gratuityDeltaAnnualPaise: Paise;
  totalAnnualDeltaCeilingBasisPaise: Paise;
  totalAnnualDeltaActualBasisPaise: Paise;
}

/**
 * F3 — 50% wage rule (Code on Wages 2019, s.2(y) first proviso).
 * Conservative floor: if Basic+DA is below 50% of total remuneration, statutory wages
 * are at least 50% of total remuneration. PF (12% each side, ceiling-aware) and
 * gratuity (15/26 × extra) are quantified as a "likely" gap, never a clear error.
 */
export function checkWage50(input: Wage50Input): Wage50Check {
  const total = Math.max(0, Math.round(input.totalRemunerationPaise));
  const basicDa = Math.max(0, Math.round(input.basicPlusDaPaise));
  const ceiling = input.pfCeilingPaise ?? PF.ceilingPaiseCurrent;
  const contextLabel = input.contextLabel ?? "total remuneration";

  const floorPaise = roundHalfUp(total * WAGE_50.minimumWageBps, 10_000);
  const extraPaise = Math.max(0, floorPaise - basicDa);
  const ratioBps = basisPointsOf(basicDa, total);

  const currentPfWagesCeiling = Math.min(basicDa, ceiling);
  const deemedPfWagesCeiling = Math.min(basicDa + extraPaise, ceiling);
  const pfDeltaCeiling = Math.max(
    0,
    pctOfPaise(deemedPfWagesCeiling, WAGE_50.employeePfBps) -
      pctOfPaise(currentPfWagesCeiling, WAGE_50.employeePfBps),
  );
  const pfDeltaActual = pctOfPaise(extraPaise, WAGE_50.employeePfBps);
  const gratuityDelta = gratuityAnnualAccrualPaise(extraPaise);
  const totalAnnualCeiling = 2 * pfDeltaCeiling * 12 + gratuityDelta;
  const totalAnnualActual = 2 * pfDeltaActual * 12 + gratuityDelta;

  const meta = RULE_META.WAGE_50_2019;
  const baseInputs = {
    totalRemunerationPaise: total,
    basicPlusDaPaise: basicDa,
    floorPaise,
    extraPaise,
    ratioBps,
    pfCeilingPaise: ceiling,
    employeePfDeltaMonthlyCeilingPaise: pfDeltaCeiling,
    employerPfDeltaMonthlyCeilingPaise: pfDeltaCeiling,
    employeePfDeltaMonthlyActualBasisPaise: pfDeltaActual,
    employerPfDeltaMonthlyActualBasisPaise: pfDeltaActual,
    gratuityDeltaAnnualPaise: gratuityDelta,
    totalAnnualDeltaCeilingBasisPaise: totalAnnualCeiling,
    totalAnnualDeltaActualBasisPaise: totalAnnualActual,
  };

  if (total === 0) {
    return {
      finding: {
        id: "wage50",
        ruleId: meta.id,
        title: "50% wage rule could not be checked",
        severity: "not_checked",
        kind: "statutory_gap",
        result: "Total remuneration is zero",
        explanation: "Enter Basic+DA and total remuneration to run the 50% wage-rule check.",
        formula: "extra = max(0, 50% × total remuneration − (Basic + DA))",
        math: ["Total remuneration = ₹0"],
        inputs: baseInputs,
        sourceUrl: meta.sourceUrl,
        effectiveFrom: meta.effectiveFrom,
        confidence: meta.confidence,
        caveat: meta.caveat,
      },
      ratioBps: 0,
      floorPaise: 0,
      extraPaise: 0,
      employeePfDeltaMonthlyCeilingPaise: 0,
      employerPfDeltaMonthlyCeilingPaise: 0,
      employeePfDeltaMonthlyActualPaise: 0,
      employerPfDeltaMonthlyActualPaise: 0,
      gratuityDeltaAnnualPaise: 0,
      totalAnnualDeltaCeilingBasisPaise: 0,
      totalAnnualDeltaActualBasisPaise: 0,
    };
  }

  if (extraPaise === 0) {
    return {
      finding: {
        id: "wage50",
        ruleId: meta.id,
        title: "50% wage rule: Basic+DA meets the floor",
        severity: "ok",
        kind: "statutory_gap",
        result: `Basic+DA is ${formatPercentBps(ratioBps)} of ${contextLabel} (floor 50%)`,
        explanation: `Basic+DA of ${formatINR(basicDa)} is at least 50% of ${contextLabel} of ${formatINR(total)}. No deemed-wage add-back is needed on the current wage structure.`,
        formula: "Basic+DA ≥ 50% × total remuneration",
        math: [
          `Basic+DA = ${formatINR(basicDa)}`,
          `${contextLabel} = ${formatINR(total)}`,
          `50% floor = ${formatINR(floorPaise)}`,
          `Basic+DA share = ${formatPercentBps(ratioBps)} → meets the floor`,
        ],
        inputs: baseInputs,
        sourceUrl: meta.sourceUrl,
        effectiveFrom: meta.effectiveFrom,
        confidence: meta.confidence,
        caveat: meta.caveat,
      },
      ratioBps,
      floorPaise,
      extraPaise: 0,
      employeePfDeltaMonthlyCeilingPaise: 0,
      employerPfDeltaMonthlyCeilingPaise: 0,
      employeePfDeltaMonthlyActualPaise: 0,
      employerPfDeltaMonthlyActualPaise: 0,
      gratuityDeltaAnnualPaise: 0,
      totalAnnualDeltaCeilingBasisPaise: 0,
      totalAnnualDeltaActualBasisPaise: 0,
    };
  }

  const hasActualBasisDifference = totalAnnualActual !== totalAnnualCeiling;
  const rangeText = formatINRRange(totalAnnualCeiling, totalAnnualActual);
  const pfMonthlyText =
    pfDeltaCeiling === pfDeltaActual
      ? `${formatINR(pfDeltaCeiling)}/month each side`
      : `${formatINR(pfDeltaCeiling)}/month each side on the ceiling basis (${formatINR(pfDeltaActual)}/month each side if PF is on actual Basic+DA)`;

  const question = `Can you confirm the statutory wage base and whether Basic+DA can be restructured to at least ${formatINR(floorPaise)} per month (the 50% floor)?`;

  const math: string[] = [
    `Basic+DA = ${formatINR(basicDa)}`,
    `${contextLabel} = ${formatINR(total)}`,
    `50% floor = 50% × ${formatINR(total)} = ${formatINR(floorPaise)}`,
    `Shortfall added back = ${formatINR(floorPaise)} − ${formatINR(basicDa)} = ${formatINR(extraPaise)}`,
    `PF impact each side (12%): ${formatINR(pfDeltaCeiling)}/month on the ceiling basis` +
      (hasActualBasisDifference
        ? `; ${formatINR(pfDeltaActual)}/month on actual Basic+DA`
        : ""),
    `Gratuity accrual = 15/26 × ${formatINR(extraPaise)} = ${formatINR(gratuityDelta)}/year`,
    `Total retirement impact = 2 × PF/month × 12 + gratuity = ${formatINRRange(totalAnnualCeiling, totalAnnualActual)}/year`,
  ];

  const finding: Finding = {
    id: "wage50",
    ruleId: meta.id,
    title: "50% wage rule likely applies — Basic+DA is below the floor",
    severity: "likely",
    kind: "statutory_gap",
    amountPaise: totalAnnualCeiling,
    amountMaxPaise: totalAnnualActual,
    amountIsAnnual: true,
    result: `Likely statutory gap ${rangeText}/year — statutory wages at least ${formatINR(floorPaise)}, not ${formatINR(basicDa)}`,
    explanation:
      `Basic+DA is ${formatPercentBps(ratioBps)} of ${contextLabel}, below the 50% floor. ` +
      `Under the 50% wage rule, statutory wages are at least ${formatINR(floorPaise)}, not ${formatINR(basicDa)}. ` +
      `On that floor: PF difference ${pfMonthlyText}; gratuity accrual difference ${formatINR(gratuityDelta)}/year; ` +
      `total retirement impact about ${rangeText}/year. Confirm the wage base with payroll.`,
    formula:
      "extra = max(0, 50% × total remuneration − (Basic + DA)); PF delta = 12% × extra each side (ceiling-aware); gratuity delta = 15/26 × extra",
    math,
    inputs: baseInputs,
    sourceUrl: meta.sourceUrl,
    effectiveFrom: meta.effectiveFrom,
    confidence: meta.confidence,
    questionForHr: question,
    caveat: meta.caveat,
    meta: {
      ...baseInputs,
      pfActualBasis: Boolean(input.pfActualBasis),
      contextLabel,
    },
  };

  return {
    finding,
    ratioBps,
    floorPaise,
    extraPaise,
    employeePfDeltaMonthlyCeilingPaise: pfDeltaCeiling,
    employerPfDeltaMonthlyCeilingPaise: pfDeltaCeiling,
    employeePfDeltaMonthlyActualPaise: pfDeltaActual,
    employerPfDeltaMonthlyActualPaise: pfDeltaActual,
    gratuityDeltaAnnualPaise: gratuityDelta,
    totalAnnualDeltaCeilingBasisPaise: totalAnnualCeiling,
    totalAnnualDeltaActualBasisPaise: totalAnnualActual,
  };
}
