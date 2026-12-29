import {
  formatINR,
  formatINRRange,
  pctOfPaise,
  statutoryTolerance,
  type Paise,
} from "../format";
import { ESI, RULE_META } from "../rules/rule-pack";
import type { Finding } from "./types";

export interface EsiAuditInput {
  totalGrossPaise: Paise;
  basicPlusDaPaise: Paise;
  esiEmployeePaise?: Paise;
  esiEmployerPaise?: Paise;
  disability?: boolean;
}

/**
 * Audit employee ESI.
 * - "error" over-deduction only when both gross AND Basic+DA are clearly above the ceiling.
 * - grey zone (gross above, Basic+DA below) → "verify" with no rupee claim.
 * - missing ESI → "verify" (coverage/excluded-employee questions), never an error.
 */
export function auditEsi(input: EsiAuditInput): Finding[] {
  const meta = RULE_META.ESI_2026_11_21;
  const gross = Math.max(0, Math.round(input.totalGrossPaise));
  const basicDa = Math.max(0, Math.round(input.basicPlusDaPaise));
  const actual = Math.max(0, Math.round(input.esiEmployeePaise ?? 0));
  const ceiling = input.disability ? ESI.ceilingPwdPaise : ESI.ceilingPaise;

  const inputs = {
    totalGrossPaise: gross,
    basicPlusDaPaise: basicDa,
    ceilingPaise: ceiling,
    disability: Boolean(input.disability),
    esiEmployeePaise: actual,
    esiEmployerPaise: input.esiEmployerPaise ?? null,
  };

  const common = {
    id: "esi",
    ruleId: meta.id,
    sourceUrl: meta.sourceUrl,
    effectiveFrom: meta.effectiveFrom,
    confidence: meta.confidence,
    caveat: meta.caveat,
    inputs,
  };

  const grossAbove = gross > ceiling;
  const basicDaAbove = basicDa > ceiling;

  if (grossAbove && basicDaAbove) {
    if (actual > 0) {
      return [
        {
          ...common,
          title: "ESI over-deducted — not due above the ceiling",
          severity: "error",
          kind: "over_deduction",
          amountPaise: actual,
          amountMaxPaise: actual,
          result: `Over-deducted ${formatINR(actual)} this month`,
          explanation: `Both gross (${formatINR(gross)}) and Basic+DA (${formatINR(basicDa)}) exceed the ESI ceiling of ${formatINR(ceiling)}${input.disability ? " (persons with disability)" : ""}. ESI is not due, so the employee contribution of ${formatINR(actual)} should not have been deducted.`,
          formula: "ESI applies only when wages are at or below the ceiling; expected employee ESI = ₹0 above the ceiling",
          math: [
            `Gross earnings = ${formatINR(gross)} > ceiling ${formatINR(ceiling)}`,
            `Basic+DA = ${formatINR(basicDa)} > ceiling ${formatINR(ceiling)}`,
            "Employee ESI expected = ₹0",
            `Payslip employee ESI = ${formatINR(actual)}`,
            `Over-deducted = ${formatINR(actual)}`,
          ],
          questionForHr: `Both my gross and Basic+DA are above the ESI ceiling of ${formatINR(ceiling)}. Can you stop the ESI deduction of ${formatINR(actual)} and refund it with a revised payslip?`,
        },
      ];
    }
    return [
      {
        ...common,
        title: "ESI not applicable — above the ceiling",
        severity: "ok",
        kind: "info",
        result: `No ESI deducted; gross and Basic+DA exceed ${formatINR(ceiling)}`,
        explanation: `Both gross (${formatINR(gross)}) and Basic+DA (${formatINR(basicDa)}) exceed the ESI ceiling of ${formatINR(ceiling)}${input.disability ? " (persons with disability)" : ""}. No employee ESI is expected.`,
        formula: "ESI applies only when wages are at or below the ceiling",
        math: [
          `Gross earnings = ${formatINR(gross)} > ceiling ${formatINR(ceiling)}`,
          `Basic+DA = ${formatINR(basicDa)} > ceiling ${formatINR(ceiling)}`,
          "Employee ESI expected = ₹0; payslip employee ESI = ₹0",
        ],
      },
    ];
  }

  if (gross <= ceiling) {
    const expected = pctOfPaise(gross, ESI.employeeBps);
    const tolerance = statutoryTolerance(expected);
    const baseMath = [
      `Gross earnings = ${formatINR(gross)} ≤ ceiling ${formatINR(ceiling)} → ESI applies`,
      `Expected employee ESI = 0.75% × ${formatINR(gross)} = ${formatINR(expected)} (tolerance ±${formatINR(tolerance)})`,
      `Payslip employee ESI = ${formatINR(actual)}`,
    ];

    if (actual === 0) {
      return [
        {
          ...common,
          title: "No employee ESI deducted — confirm coverage",
          severity: "verify",
          kind: "under_deduction",
          result: `No employee ESI deducted; expected ${formatINR(expected)} if ESI applies`,
          explanation: `Gross earnings of ${formatINR(gross)} are within the ESI ceiling of ${formatINR(ceiling)}, so employee ESI of ${formatINR(expected)} would normally apply. ESI may not apply if the establishment is not covered or you are an excluded employee; confirm with payroll. This is not an over-deduction.`,
          formula: "Expected employee ESI = 0.75% × gross wages",
          math: baseMath,
          questionForHr: "Can you confirm whether ESI applies to my establishment and whether I am covered?",
        },
      ];
    }

    if (actual > expected + tolerance) {
      const excess = actual - expected;
      return [
        {
          ...common,
          title: "ESI over-deducted",
          severity: "error",
          kind: "over_deduction",
          amountPaise: excess,
          amountMaxPaise: excess,
          result: `Over-deducted ${formatINR(excess)} this month`,
          explanation: `Employee ESI of ${formatINR(actual)} is above 0.75% of gross wages (${formatINR(expected)}). The excess of ${formatINR(excess)} is an over-deduction.`,
          formula: "Expected employee ESI = 0.75% × gross wages; over-deduction = payslip ESI − expected",
          math: [...baseMath, `Over-deducted = ${formatINR(actual)} − ${formatINR(expected)} = ${formatINR(excess)}`],
          questionForHr: `Can you confirm the ESI deduction and refund the excess ${formatINR(excess)} with a revised payslip?`,
        },
      ];
    }

    if (actual < expected - tolerance) {
      return [
        {
          ...common,
          title: "ESI deducted below the expected amount",
          severity: "verify",
          kind: "under_deduction",
          result: `ESI ${formatINR(actual)} is below the expected ${formatINR(expected)}`,
          explanation: `Employee ESI of ${formatINR(actual)} is below 0.75% of gross wages (${formatINR(expected)}). This may be a payroll shortfall or an excluded-employee case; confirm with payroll. It is not an over-deduction.`,
          formula: "Expected employee ESI = 0.75% × gross wages",
          math: [...baseMath, `Shortfall = ${formatINR(expected)} − ${formatINR(actual)} = ${formatINR(expected - actual)}`],
          questionForHr: `Can you confirm why employee ESI is ${formatINR(actual)} instead of ${formatINR(expected)}?`,
        },
      ];
    }

    return [
      {
        ...common,
        title: "ESI deduction matches the expected amount",
        severity: "ok",
        kind: "info",
        result: `ESI ${formatINR(actual)} matches 0.75% of gross wages`,
        explanation: `Employee ESI of ${formatINR(actual)} matches 0.75% of gross wages of ${formatINR(gross)} within rounding tolerance.`,
        formula: "Expected employee ESI = 0.75% × gross wages",
        math: baseMath,
      },
    ];
  }

  // Grey zone: gross above ceiling, Basic+DA at or below ceiling.
  return [
    {
      ...common,
      title: "ESI needs confirmation — gross above ceiling, Basic+DA below",
      severity: "verify",
      kind: "info",
      result: `ESI not auto-judged: gross ${formatINR(gross)} > ${formatINR(ceiling)}, Basic+DA ${formatINR(basicDa)} ≤ ${formatINR(ceiling)}`,
      explanation: `Gross earnings are above the ESI ceiling of ${formatINR(ceiling)}, but Basic+DA is not. The contribution base in this grey zone depends on how 'wages' are determined under the Code on Social Security and the establishment's practice, so Pagar makes no rupee claim. Confirm the ESI wage base with payroll; the current payslip shows employee ESI of ${formatINR(actual)}.`,
      formula: "ESI error only when both gross and Basic+DA clearly exceed the ceiling",
      math: [
        `Gross earnings = ${formatINR(gross)} > ceiling ${formatINR(ceiling)}`,
        `Basic+DA = ${formatINR(basicDa)} ≤ ceiling ${formatINR(ceiling)}`,
        `Payslip employee ESI = ${formatINR(actual)}`,
        "No over-deduction or shortfall claimed in the grey zone",
      ],
      questionForHr: "My gross is above the ESI ceiling but Basic+DA is below it. Can you confirm the ESI wage base used for my deduction?",
    },
  ];
}

/** Format ESI expected range helper for action pack/tests. */
export function esiExpectedRangeText(expectedPaise: Paise): string {
  return formatINRRange(expectedPaise, expectedPaise);
}
