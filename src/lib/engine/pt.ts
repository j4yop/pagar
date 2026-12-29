import {
  formatINR,
  roundHalfUp,
  statutoryTolerance,
  type Paise,
} from "../format";
import { PT, RULE_META } from "../rules/rule-pack";
import { INDIAN_STATE_CODES, getStateName, isIndianStateCode } from "../rules/states";
import type { Finding, Gender } from "./types";

export interface PtAuditInput {
  state: string;
  month: string;
  /** Monthly gross salary/wages used for the PT slab. */
  grossPaise: Paise;
  gender?: Gender;
  ptPaise?: Paise;
}

type Slab = { upToPaise: number | null; monthlyPaise: number; februaryPaise?: number };

function pickSlab(slabs: readonly Slab[], grossPaise: Paise): Slab | undefined {
  return slabs.find((s) => s.upToPaise === null || grossPaise <= s.upToPaise);
}

function pickNilSlab(slabs: readonly { upToPaise: number | null; halfYearlyPaise: number }[], grossPaise: Paise) {
  return slabs.find((s) => s.upToPaise === null || grossPaise <= s.upToPaise);
}

/**
 * Audit employee professional tax for the verified Indian state packs.
 * Unknown/other Indian states → not_checked; grey zones → verify with no rupee claim.
 */
export function auditPt(input: PtAuditInput): Finding[] {
  const gross = Math.max(0, Math.round(input.grossPaise));
  const actual = Math.max(0, Math.round(input.ptPaise ?? 0));
  const isFebruary = input.month.endsWith("-02");
  const state = String(input.state || "OTHER");
  const inputs = {
    state,
    month: input.month,
    grossPaise: gross,
    gender: input.gender ?? null,
    ptPaise: actual,
  };

  if (state === "OTHER" || !isIndianStateCode(state)) {
    const meta = RULE_META.PT_STATE_NOT_IN_PACK;
    const known = isIndianStateCode(state);
    return [
      {
        id: "pt",
        ruleId: meta.id,
        title: "Professional tax not checked for this state",
        severity: "not_checked",
        kind: "info",
        result: known
          ? `No verified professional tax pack for ${getStateName(state)} yet`
          : "Select the Indian state/UT to check professional tax",
        explanation: known
          ? `Pagar v1 does not have a dated, verified professional tax schedule for ${getStateName(state)}. Nothing is claimed about the ${formatINR(actual)} PT deduction on this payslip.`
          : "The state is unknown or not selected, so professional tax has not been checked. Pick the Indian state/UT from the list and re-run.",
        formula: "Professional tax is checked only against verified state packs",
        math: [`State on payslip = ${known ? getStateName(state) : "unknown / not selected"}`, `Payslip PT = ${formatINR(actual)}`, "No PT conclusion is made"],
        inputs,
        sourceUrl: meta.sourceUrl,
        effectiveFrom: meta.effectiveFrom,
        confidence: meta.confidence,
        caveat: meta.caveat,
      },
    ];
  }

  // Delhi and other no-PT states in the verified pack.
  if (PT.nilVerifiedError.includes(state)) {
    const meta = RULE_META.PT_NIL;
    if (actual > 0) {
      return [
        {
          id: "pt",
          ruleId: meta.id,
          title: "Professional tax over-deducted — Delhi levies no PT",
          severity: "error",
          kind: "over_deduction",
          amountPaise: actual,
          amountMaxPaise: actual,
          result: `Over-deducted ${formatINR(actual)} this month`,
          explanation: `Delhi does not levy professional tax. The payslip's PT deduction of ${formatINR(actual)} should not have been made.`,
          formula: "Expected Delhi PT = ₹0; over-deduction = payslip PT",
          math: [`State = Delhi (no professional tax)`, "Expected PT = ₹0", `Payslip PT = ${formatINR(actual)}`, `Over-deducted = ${formatINR(actual)}`],
          inputs,
          sourceUrl: meta.sourceUrl,
          effectiveFrom: meta.effectiveFrom,
          confidence: "high",
          questionForHr: `Delhi does not levy professional tax. Can you stop the PT deduction of ${formatINR(actual)} and refund it with a revised payslip?`,
          caveat: meta.caveat,
        },
      ];
    }
    return [
      {
        id: "pt",
        ruleId: meta.id,
        title: "Professional tax correct — Delhi levies no PT",
        severity: "ok",
        kind: "info",
        result: "No PT deducted; Delhi levies no professional tax",
        explanation: "Delhi does not levy professional tax, and the payslip shows no PT deduction.",
        formula: "Expected Delhi PT = ₹0",
        math: ["State = Delhi (no professional tax)", "Expected PT = ₹0", "Payslip PT = ₹0"],
        inputs,
        sourceUrl: meta.sourceUrl,
        effectiveFrom: meta.effectiveFrom,
        confidence: "high",
        caveat: meta.caveat,
      },
    ];
  }

  if (PT.nilLikely.includes(state)) {
    const meta = RULE_META.PT_NIL;
    const name = getStateName(state);
    if (actual > 0) {
      return [
        {
          id: "pt",
          ruleId: meta.id,
          title: `Professional tax likely over-deducted — ${name} does not levy PT`,
          severity: "likely",
          kind: "over_deduction",
          amountPaise: actual,
          amountMaxPaise: actual,
          result: `Likely over-deducted ${formatINR(actual)} this month`,
          explanation: `${name} is listed as a no-professional-tax state in Pagar's 2026 pack. The ${formatINR(actual)} PT deduction is likely wrong. Pagar keeps this 'likely' until the state portal source is dated in the pack.`,
          formula: "Expected PT = ₹0 in a no-PT state; likely over-deduction = payslip PT",
          math: [`State = ${name} (no professional tax per 2026 pack)`, "Expected PT = ₹0", `Payslip PT = ${formatINR(actual)}`, `Likely over-deducted = ${formatINR(actual)}`],
          inputs,
          sourceUrl: meta.sourceUrl,
          effectiveFrom: meta.effectiveFrom,
          confidence: "medium",
          questionForHr: `Can you confirm whether ${name} levies professional tax on my salary and why ${formatINR(actual)} was deducted?`,
          caveat: meta.caveat,
        },
      ];
    }
    return [
      {
        id: "pt",
        ruleId: meta.id,
        title: `Professional tax correct — ${name} is a no-PT state`,
        severity: "ok",
        kind: "info",
        result: `No PT deducted; ${name} is a no-PT state`,
        explanation: `${name} is listed as a no-professional-tax state in the 2026 pack and the payslip shows no PT deduction.`,
        formula: "Expected PT = ₹0 in a no-PT state",
        math: [`State = ${name} (no professional tax per 2026 pack)`, "Expected PT = ₹0", "Payslip PT = ₹0"],
        inputs,
        sourceUrl: meta.sourceUrl,
        effectiveFrom: meta.effectiveFrom,
        confidence: "medium",
        caveat: meta.caveat,
      },
    ];
  }

  if (state === "KA") {
    const meta = RULE_META.PT_KA;
    const expected = gross >= PT.KA.thresholdPaise ? (isFebruary ? PT.KA.februaryPaise : PT.KA.monthlyPaise) : 0;
    return [compareExact({ state, name: "Karnataka", meta, inputs, gross, actual, expected, isFebruary, tolerance: statutoryTolerance(expected), math: [
      `Karnataka monthly salary/wages = ${formatINR(gross)} ${gross >= PT.KA.thresholdPaise ? "≥" : "<"} ${formatINR(PT.KA.thresholdPaise)}`,
      `Expected PT = ${gross >= PT.KA.thresholdPaise ? (isFebruary ? "₹300 (February)" : "₹200/month") : "₹0 (below threshold)"}`,
      `Payslip PT = ${formatINR(actual)}`,
    ], question: "Can you confirm the Karnataka professional tax deduction against the current schedule?" })];
  }

  if (state === "MH") {
    const meta = RULE_META.PT_MH;
    const men = pickSlab(PT.MH.men, gross)!;
    const women = pickSlab(PT.MH.women, gross)!;
    const menExpected = isFebruary ? (men.februaryPaise ?? men.monthlyPaise) : men.monthlyPaise;
    const womenExpected = isFebruary ? (women.februaryPaise ?? women.monthlyPaise) : women.monthlyPaise;

    if (!input.gender && gross <= PT.MH.women[0].upToPaise!) {
      return [
        {
          id: "pt",
          ruleId: meta.id,
          title: "Maharashtra PT needs gender to check",
          severity: "verify",
          kind: "info",
          result: `Maharashtra PT depends on gender below ₹25,000; payslip PT ${formatINR(actual)}`,
          explanation: `In Maharashtra, women are exempt from professional tax up to ₹25,000/month while men pay ₹175 for ₹7,501–10,000 and ₹200 above ₹10,000. With salary ${formatINR(gross)} and gender not specified, Pagar cannot decide whether ${formatINR(actual)} is correct and makes no rupee claim. Select gender to check.`,
          formula: "Maharashtra PT depends on gender and monthly salary slab",
          math: [
            `Salary = ${formatINR(gross)}`,
            `Men's schedule expected = ${formatINR(menExpected)}${isFebruary ? " (February)" : ""}`,
            `Women's schedule expected = ${formatINR(womenExpected)}${isFebruary ? " (February)" : ""}`,
            `Payslip PT = ${formatINR(actual)} — not auto-judged`,
          ],
          inputs,
          sourceUrl: meta.sourceUrl,
          effectiveFrom: meta.effectiveFrom,
          confidence: meta.confidence,
          questionForHr: "Can you confirm Maharashtra PT after recording my gender as declared for payroll records?",
          caveat: meta.caveat,
        },
      ];
    }

    const expected = input.gender === "woman" ? womenExpected : menExpected;
    const genderLabel = input.gender === "woman" ? "women's" : input.gender ? "men's/other" : "standard (> ₹25,000)";
    return [compareExact({
      state,
      name: "Maharashtra",
      meta,
      inputs,
      gross,
      actual,
      expected,
      isFebruary,
      tolerance: statutoryTolerance(expected),
      math: [
        `Salary = ${formatINR(gross)}; ${genderLabel} schedule`,
        `Expected PT = ${formatINR(expected)}${isFebruary ? " (February)" : ""}`,
        `Payslip PT = ${formatINR(actual)}`,
      ],
      question: "Can you confirm the Maharashtra professional tax deduction against the current schedule?",
    })];
  }

  if (state === "WB" || state === "AP" || state === "TS") {
    const isWB = state === "WB";
    const meta = isWB ? RULE_META.PT_WB : RULE_META.PT_AP_TG;
    const slabs = isWB ? PT.WB : PT.AP_TG;
    const slab = pickSlab(slabs, gross)!;
    const expected = slab.monthlyPaise;
    const name = getStateName(state);
    return [compareExact({
      state,
      name,
      meta,
      inputs,
      gross,
      actual,
      expected,
      isFebruary,
      tolerance: statutoryTolerance(expected),
      math: [
        `${name} monthly salary/wages = ${formatINR(gross)} → slab expected PT = ${formatINR(expected)}`,
        `Payslip PT = ${formatINR(actual)}`,
      ],
      question: `Can you confirm the ${name} professional tax deduction against the current schedule?`,
    })];
  }

  if (state === "TN") {
    const meta = RULE_META.PT_TN;
    const slab = pickNilSlab(PT.TN_HALF_YEARLY, gross)!;
    const halfYearly = slab.halfYearlyPaise;
    const monthlyRef = roundHalfUp(halfYearly, 6);
    return [
      {
        id: "pt",
        ruleId: meta.id,
        title: "Tamil Nadu PT — half-yearly reference only",
        severity: "verify",
        kind: "info",
        result: `TN PT reference: ${formatINR(halfYearly)} per half-year (≈ ${formatINR(monthlyRef)}/month); payslip shows ${formatINR(actual)}`,
        explanation: `Tamil Nadu professional tax is levied half-yearly. For monthly salary ${formatINR(gross)}, the half-yearly reference liability is ${formatINR(halfYearly)} (≈ ${formatINR(monthlyRef)}/month). Monthly deduction and last-month adjustment practices vary, so Pagar does not flag an error. Verify the payslip's PT against the half-yearly demand.`,
        formula: "Tamil Nadu PT slabs are half-yearly; monthly ≈ half-yearly liability / 6 (reference only)",
        math: [
          `Monthly salary/wages = ${formatINR(gross)} → half-yearly PT slab = ${formatINR(halfYearly)}`,
          `Monthly reference = ${formatINR(halfYearly)} / 6 ≈ ${formatINR(monthlyRef)}`,
          `Payslip PT = ${formatINR(actual)} — no error auto-flagged`,
        ],
        inputs: { ...inputs, halfYearlyReferencePaise: halfYearly, monthlyReferencePaise: monthlyRef },
        sourceUrl: meta.sourceUrl,
        effectiveFrom: meta.effectiveFrom,
        confidence: meta.confidence,
        questionForHr: "Can you share the half-yearly Tamil Nadu PT deduction and how it is adjusted across months?",
        caveat: meta.caveat,
      },
    ];
  }

  // Other Indian states with a PT levy but not yet in the verified pack.
  const meta = RULE_META.PT_STATE_NOT_IN_PACK;
  return [
    {
      id: "pt",
      ruleId: meta.id,
      title: "Professional tax not checked for this state",
      severity: "not_checked",
      kind: "info",
      result: `No verified professional tax pack for ${getStateName(state)} yet`,
      explanation: `Pagar v1 does not have a dated, verified professional tax schedule for ${getStateName(state)}. No conclusion is made about the ${formatINR(actual)} PT deduction.`,
      formula: "Professional tax is checked only against verified state packs",
      math: [`State = ${getStateName(state)}`, `Payslip PT = ${formatINR(actual)}`, "No PT conclusion is made"],
      inputs,
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      caveat: meta.caveat,
    },
  ];
}

interface CompareArgs {
  state: string;
  name: string;
  meta: (typeof RULE_META)[keyof typeof RULE_META];
  inputs: Record<string, string | number | boolean | null>;
  gross: Paise;
  actual: Paise;
  expected: Paise;
  isFebruary: boolean;
  tolerance: Paise;
  math: string[];
  question: string;
}

function compareExact(args: CompareArgs): Finding {
  const { name, meta, inputs, actual, expected, tolerance, math, question } = args;
  const monthNote = args.isFebruary ? " (February top-up applies where notified)" : "";
  const common = {
    id: "pt",
    ruleId: meta.id,
    sourceUrl: meta.sourceUrl,
    effectiveFrom: meta.effectiveFrom,
    confidence: meta.confidence,
    caveat: meta.caveat,
    inputs: { ...inputs, expectedPtPaise: expected, tolerancePaise: tolerance },
  };

  if (actual > expected + tolerance) {
    const excess = actual - expected;
    return {
      ...common,
      title: `Professional tax over-deducted — ${name}`,
      severity: "error",
      kind: "over_deduction",
      amountPaise: excess,
      amountMaxPaise: excess,
      result: `Over-deducted ${formatINR(excess)} this month`,
      explanation: `For ${name}, the expected professional tax for salary ${formatINR(args.gross)} is ${formatINR(expected)}${monthNote}. The payslip deducts ${formatINR(actual)}, which is ${formatINR(excess)} above the expected amount.`,
      formula: "Over-deduction = payslip PT − expected PT for the verified state slab",
      math: [...math, `Expected tolerance = ±${formatINR(tolerance)}`, `Over-deducted = ${formatINR(actual)} − ${formatINR(expected)} = ${formatINR(excess)}`],
      questionForHr: `${question} My salary is ${formatINR(args.gross)}; expected PT is ${formatINR(expected)}${monthNote}, but ${formatINR(actual)} was deducted. Can you refund ${formatINR(excess)} with a revised payslip?`,
    };
  }

  if (actual < expected - tolerance) {
    const shortfall = expected - actual;
    return {
      ...common,
      title: `Professional tax below the expected amount — ${name}`,
      severity: "verify",
      kind: "under_deduction",
      result: `PT ${formatINR(actual)} is below the expected ${formatINR(expected)}${monthNote}`,
      explanation: `For ${name}, expected PT for salary ${formatINR(args.gross)} is ${formatINR(expected)}${monthNote}, while the payslip shows ${formatINR(actual)}. This may be an employer shortfall, a mid-year joiner/first-payslip adjustment, or a different state registration; it is not an over-deduction. Confirm with payroll.`,
      formula: "Expected PT = verified state slab; below expected is marked verify",
      math: [...math, `Expected tolerance = ±${formatINR(tolerance)}`, `Shortfall = ${formatINR(expected)} − ${formatINR(actual)} = ${formatINR(shortfall)}`],
      questionForHr: `${question} My salary is ${formatINR(args.gross)}; expected PT is ${formatINR(expected)}${monthNote}, but ${formatINR(actual)} was deducted. Can you confirm whether this will be adjusted later?`,
    };
  }

  return {
    ...common,
    title: `Professional tax matches — ${name}`,
    severity: "ok",
    kind: "info",
    result: `PT ${formatINR(actual)} matches the expected ${formatINR(expected)}${monthNote}`,
    explanation: `For ${name}, the expected professional tax for salary ${formatINR(args.gross)} is ${formatINR(expected)}${monthNote}. The payslip deduction of ${formatINR(actual)} is within tolerance.`,
    formula: "Expected PT = verified state slab; payslip PT is within tolerance",
    math: [...math, `Tolerance = ±${formatINR(tolerance)} → within range`],
    inputs: { ...inputs, expectedPtPaise: expected, tolerancePaise: tolerance },
  };
}

export interface AnnualPtEstimate {
  annualPaise: Paise;
  estimated: boolean;
  note: string;
}

/**
 * Annual professional tax estimate for offer in-hand math, using only the verified state packs.
 * Includes the February top-up where notified. Unknown/unverified states → estimated: false, ₹0.
 */
export function estimateAnnualPt(
  state: string,
  monthlyGrossPaise: Paise,
  gender?: Gender,
): AnnualPtEstimate {
  const gross = Math.max(0, Math.round(monthlyGrossPaise));
  if (!isIndianStateCode(state)) {
    return { annualPaise: 0, estimated: false, note: "PT not estimated (state not selected)" };
  }
  if (PT.nilVerifiedError.includes(state) || PT.nilLikely.includes(state)) {
    return {
      annualPaise: 0,
      estimated: true,
      note: `${getStateName(state)}: no professional tax`,
    };
  }
  if (state === "KA") {
    const applies = gross >= PT.KA.thresholdPaise;
    const annual = applies ? 11 * PT.KA.monthlyPaise + PT.KA.februaryPaise : 0;
    return {
      annualPaise: annual,
      estimated: true,
      note: applies
        ? "Karnataka PT ₹200/month + ₹300 in February = ₹2,500/year"
        : "Karnataka PT: salary below the ₹25,000 threshold",
    };
  }
  if (state === "MH") {
    if (!gender && gross <= PT.MH.women[0].upToPaise!) {
      return {
        annualPaise: 0,
        estimated: false,
        note: "Maharashtra PT not estimated (gender needed below ₹25,000)",
      };
    }
    const slabs = gender === "woman" ? PT.MH.women : PT.MH.men;
    const slab = pickSlab(slabs, gross)!;
    const feb = slab.februaryPaise ?? slab.monthlyPaise;
    return {
      annualPaise: 11 * slab.monthlyPaise + feb,
      estimated: true,
      note: `Maharashtra PT (${gender === "woman" ? "women's" : "men's"} schedule): ₹${slab.monthlyPaise / 100}/month + February top-up`,
    };
  }
  if (state === "WB" || state === "AP" || state === "TS") {
    const slabs = state === "WB" ? PT.WB : PT.AP_TG;
    const slab = pickSlab(slabs, gross)!;
    return {
      annualPaise: 12 * slab.monthlyPaise,
      estimated: true,
      note: `${getStateName(state)} PT: ₹${slab.monthlyPaise / 100}/month × 12`,
    };
  }
  if (state === "TN") {
    const slab = pickNilSlab(PT.TN_HALF_YEARLY, gross)!;
    return {
      annualPaise: 2 * slab.halfYearlyPaise,
      estimated: true,
      note: "Tamil Nadu PT: half-yearly liability × 2 (reference only)",
    };
  }
  return {
    annualPaise: 0,
    estimated: false,
    note: `PT not estimated (no verified ${getStateName(state)} pack)`,
  };
}

/** Convenience for tests / UI: number of Indian states and UTs covered by the picker. */
export const STATE_COUNT = INDIAN_STATE_CODES.length;
