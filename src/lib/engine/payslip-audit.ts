import {
  formatINR,
  formatINRRange,
  statutoryTolerance,
  sumPaise,
  type Paise,
} from "../format";
import { PF, RULE_META } from "../rules/rule-pack";
import { getStateName } from "../rules/states";
import { auditEsi } from "./esi";
import { auditPf, pfMonthInfo } from "./pf";
import { auditPt } from "./pt";
import { sortFindings } from "./sort";
import { estimateNewRegimeTaxAnnual, tdsAssumptionLine } from "./tds";
import type { Finding, MoneyRange, PayslipAudit, PayslipInput } from "./types";
import { checkWage50 } from "./wage50";

export { sortFindings };

export function isValidPayMonth(month: string): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return false;
  const year = Number(month.slice(0, 4));
  return year >= 2000 && year <= 2100;
}

export interface WageComponents {
  basicPaise: Paise;
  daPaise: Paise;
  retainingAllowancePaise: Paise;
  basicPlusDaPaise: Paise;
}

/** Resolve Basic, DA and retaining allowance from explicit values or earnings labels/codes. */
export function resolveWageComponents(input: PayslipInput): WageComponents {
  const find = (patterns: RegExp[]): Paise => {
    for (const component of input.earnings) {
      const code = (component.code ?? "").toUpperCase();
      const label = component.label.toLowerCase();
      if (patterns.some((p) => p.test(code) || p.test(label))) {
        return component.amountPaise;
      }
    }
    return 0;
  };

  const basicPaise =
    input.basicPaise ??
    find([/^basic$/, /^basic\b(?!.*da)/, /\bbasic\b(?!.*da)/]);
  const daPaise =
    input.daPaise ??
    find([/^da$/, /\bda\b/, /dearness/]);
  const retainingAllowancePaise =
    input.retainingAllowancePaise ??
    find([/^retaining/, /retaining allowance/]);

  return {
    basicPaise,
    daPaise,
    retainingAllowancePaise,
    basicPlusDaPaise: sumPaise([basicPaise, daPaise, retainingAllowancePaise]),
  };
}

/**
 * F2 + F3 — deterministic payslip audit.
 * Only clear "error" over-deductions sum into the "clear over-deduction" headline.
 * "likely" items form a separate annualised gap; "verify" items carry no over-deduction claim.
 */
export function auditPayslip(input: PayslipInput): PayslipAudit {
  if (!isValidPayMonth(input.month)) {
    throw new Error(`Invalid pay month (expected YYYY-MM): ${input.month}`);
  }

  const wage = resolveWageComponents(input);
  const totalEarnings = sumPaise(input.earnings.map((e) => e.amountPaise));
  const pfEmployee = Math.max(0, Math.round(input.pfEmployeePaise ?? 0));
  const esiEmployee = Math.max(0, Math.round(input.esiEmployeePaise ?? 0));
  const pt = Math.max(0, Math.round(input.ptPaise ?? 0));
  const tds = Math.max(0, Math.round(input.tdsPaise ?? 0));
  const gratuityAsDeduction = Math.max(0, Math.round(input.gratuityShownAsDeductionPaise ?? 0));
  const otherDeductions = input.otherDeductions ?? [];
  const otherTotal = sumPaise(otherDeductions.map((d) => d.amountPaise));

  const totalDeductions = sumPaise([pfEmployee, esiEmployee, pt, tds, gratuityAsDeduction, otherTotal]);
  const computedNet = totalEarnings - totalDeductions;
  const arithmeticGap = input.netPaidPaise - computedNet;
  const arithmeticOk = Math.abs(arithmeticGap) <= 100;

  const findings: Finding[] = [];
  const netMeta = RULE_META.NET_ARITH;

  // 1. Net-pay arithmetic
  findings.push({
    id: "net_arith",
    ruleId: netMeta.id,
    title: arithmeticOk ? "Net pay arithmetic matches" : "Net pay does not match arithmetic",
    severity: arithmeticOk ? "ok" : "error",
    kind: "arithmetic",
    amountPaise: arithmeticOk ? undefined : Math.abs(arithmeticGap),
    amountMaxPaise: arithmeticOk ? undefined : Math.abs(arithmeticGap),
    result: arithmeticOk
      ? `Net paid ${formatINR(input.netPaidPaise)} matches earnings minus deductions`
      : `Net paid ${formatINR(input.netPaidPaise)} differs from computed net ${formatINR(computedNet)} by ${formatINR(Math.abs(arithmeticGap))}`,
    explanation: arithmeticOk
      ? "Total earnings minus total deductions equals the net pay shown on the payslip (within ₹1)."
      : `Total earnings ${formatINR(totalEarnings)} minus total deductions ${formatINR(totalDeductions)} gives ${formatINR(computedNet)}, but the payslip shows net paid ${formatINR(input.netPaidPaise)}. This is an arithmetic mismatch, not a statutory over-deduction; ask payroll to reconcile it.`,
    formula: "Net paid = total earnings − total deductions (tolerance ₹1)",
    math: [
      `Total earnings = ${formatINR(totalEarnings)}`,
      `Total deductions = ${formatINR(totalDeductions)}`,
      `Computed net = ${formatINR(totalEarnings)} − ${formatINR(totalDeductions)} = ${formatINR(computedNet)}`,
      `Net paid on payslip = ${formatINR(input.netPaidPaise)} → difference ${formatINR(arithmeticGap)}`,
    ],
    inputs: {
      totalEarningsPaise: totalEarnings,
      totalDeductionsPaise: totalDeductions,
      computedNetPaise: computedNet,
      netPaidPaise: input.netPaidPaise,
      arithmeticGapPaise: arithmeticGap,
    },
    sourceUrl: netMeta.sourceUrl,
    effectiveFrom: netMeta.effectiveFrom,
    confidence: netMeta.confidence,
    questionForHr: arithmeticOk ? undefined : "Can you reconcile the net pay on my payslip with the earnings and deductions shown?",
    caveat: netMeta.caveat,
  });

  // 2. Gratuity wrongly shown as an employee deduction
  if (gratuityAsDeduction > 0) {
    const meta = RULE_META.GRATUITY;
    findings.push({
      id: "gratuity_deduction",
      ruleId: meta.id,
      title: "Gratuity shown as an employee deduction",
      severity: "verify",
      kind: "employer_cost",
      result: `Gratuity ${formatINR(gratuityAsDeduction)} appears in deductions`,
      explanation:
        "Gratuity is normally an employer cost, not a deduction from the employee's salary. Confirm what this line represents; Pagar is not counting it as a clear over-deduction.",
      formula: "Gratuity is employer cost: 15/26 × last drawn Basic+DA × years of service",
      math: [`Gratuity line in deductions = ${formatINR(gratuityAsDeduction)}`, "Expected treatment: employer cost in CTC, not employee deduction"],
      inputs: { gratuityShownAsDeductionPaise: gratuityAsDeduction },
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      questionForHr: "Gratuity is showing as a deduction from my salary. Is this an employer-cost line, and if not, can you explain and refund it?",
      caveat: meta.caveat,
    });
  }

  // 3. PF
  const hasWageBase = wage.basicPlusDaPaise > 0;
  if (hasWageBase) {
    findings.push(
      ...auditPf({
        month: input.month,
        basicPlusDaPaise: wage.basicPlusDaPaise,
        pfEmployeePaise: input.pfEmployeePaise,
        pfEmployerPaise: input.pfEmployerPaise,
        epsPaise: input.epsPaise,
        pfApplicable: input.pfApplicable,
        pfActualBasis: input.pfActualBasis,
        totalRemunerationPaise: totalEarnings,
      }),
    );
  } else {
    const meta = RULE_META.PF_CEILING_2026_09_17;
    findings.push({
      id: "pf",
      ruleId: meta.id,
      title: "PF not checked — Basic+DA missing",
      severity: "not_checked",
      kind: "info",
      result: "Enter or confirm Basic+DA to check PF",
      explanation:
        "The PF wage base (Basic+DA) is missing or zero, so Pagar cannot check PF without guessing. Confirm the Basic and DA components and re-run.",
      formula: "PF is checked on Basic+DA, capped at the statutory ceiling",
      math: ["Basic+DA = ₹0 (missing)", `Payslip employee PF = ${formatINR(pfEmployee)}`],
      inputs: { basicPlusDaPaise: 0, pfEmployeePaise: pfEmployee },
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      caveat: meta.caveat,
    });
  }

  // 4. ESI
  findings.push(
    ...auditEsi({
      totalGrossPaise: totalEarnings,
      basicPlusDaPaise: wage.basicPlusDaPaise,
      esiEmployeePaise: input.esiEmployeePaise,
      esiEmployerPaise: input.esiEmployerPaise,
      disability: input.disability,
    }),
  );

  // 5. Professional tax
  findings.push(
    ...auditPt({
      state: input.state,
      month: input.month,
      grossPaise: totalEarnings,
      gender: input.gender,
      ptPaise: input.ptPaise,
    }),
  );

  // 6. TDS sanity — never an error
  findings.push(auditTdsSanity(totalEarnings, tds));

  // 7. 50% wage rule
  if (hasWageBase) {
    const pfInfo = pfMonthInfo(input.month);
    const wage50 = checkWage50({
      totalRemunerationPaise: totalEarnings,
      basicPlusDaPaise: wage.basicPlusDaPaise,
      pfCeilingPaise: pfInfo.ceilingPaise,
      pfActualBasis: input.pfActualBasis,
      contextLabel: "total remuneration",
    });
    findings.push(wage50.finding);
  } else {
    const meta = RULE_META.WAGE_50_2019;
    findings.push({
      id: "wage50",
      ruleId: meta.id,
      title: "50% wage rule could not be checked",
      severity: "not_checked",
      kind: "statutory_gap",
      result: "Enter or confirm Basic+DA to run the 50% check",
      explanation: "Basic+DA is missing or zero, so the 50% wage-rule check cannot run without guessing.",
      formula: "extra = max(0, 50% × total remuneration − (Basic + DA))",
      math: [`Total remuneration = ${formatINR(totalEarnings)}`, "Basic+DA = ₹0 (missing)"],
      inputs: { totalRemunerationPaise: totalEarnings, basicPlusDaPaise: 0 },
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      caveat: meta.caveat,
    });
  }

  // 8. Other deductions: duplicates / unmapped
  const pushOtherFindings = () => {
    if (otherDeductions.length === 0) return;
    const byLabel = new Map<string, number>();
    for (const d of otherDeductions) {
      const key = d.label.trim().toLowerCase().replace(/\s+/g, " ");
      byLabel.set(key, (byLabel.get(key) ?? 0) + 1);
    }
    for (const [label, count] of byLabel) {
      if (count > 1) {
        findings.push({
          id: `other_duplicate_${label.replace(/[^a-z0-9]+/g, "_")}`,
          ruleId: "NET_ARITH",
          title: "Duplicate deduction label",
          severity: "verify",
          kind: "info",
          result: `"${label}" appears ${count} times in other deductions`,
          explanation: `The same deduction label appears ${count} times. Check whether this is intentional or a duplicate payroll entry; no rupee claim is made without confirmation.`,
          formula: "Group other deductions by normalised label",
          math: [`Label "${label}" appears ${count} times`, `Combined amount = ${formatINR(sumPaise(otherDeductions.filter((d) => d.label.trim().toLowerCase().replace(/\s+/g, " ") === label).map((d) => d.amountPaise)))}`],
          inputs: { label, count },
          sourceUrl: RULE_META.NET_ARITH.sourceUrl,
          effectiveFrom: RULE_META.NET_ARITH.effectiveFrom,
          confidence: "high",
          questionForHr: `Can you confirm why "${label}" appears ${count} times in my deductions?`,
        });
      }
    }
    findings.push({
      id: "other_deductions",
      ruleId: "NET_ARITH",
      title: "Unmapped deductions on the payslip",
      severity: "verify",
      kind: "info",
      result: `Other deductions total ${formatINR(otherTotal)} — asked to confirm`,
      explanation: "These deduction labels are not one of the statutory lines Pagar checks. They are included in net-pay arithmetic; ask payroll to explain them if you do not recognise them.",
      formula: "Other deductions are listed, not classified as statutory",
      math: [...otherDeductions.map((d) => `${d.label}: ${formatINR(d.amountPaise)}`), `Total other deductions = ${formatINR(otherTotal)}`],
      inputs: { otherDeductions: otherDeductions.map((d) => `${d.label}:${d.amountPaise}`).join("; "), otherTotalPaise: otherTotal },
      sourceUrl: RULE_META.NET_ARITH.sourceUrl,
      effectiveFrom: RULE_META.NET_ARITH.effectiveFrom,
      confidence: "high",
      questionForHr: `Can you explain these deductions on my payslip: ${otherDeductions.map((d) => d.label).join(", ")}?`,
    });
  };
  pushOtherFindings();

  const sorted = sortFindings(findings);

  // Headlines: only clear "error" over-deductions count as money on the table.
  let clearMin = 0;
  let clearMax = 0;
  let likelyMin = 0;
  let likelyMax = 0;
  for (const f of sorted) {
    if (f.amountPaise === undefined) continue;
    const max = f.amountMaxPaise ?? f.amountPaise;
    if (f.severity === "error" && f.kind === "over_deduction") {
      clearMin += f.amountPaise;
      clearMax += max;
    }
    if (f.severity === "likely") {
      const factor = f.amountIsAnnual ? 1 : 12;
      likelyMin += f.amountPaise * factor;
      likelyMax += max * factor;
    }
  }

  return {
    kind: "payslip",
    month: input.month,
    state: input.state,
    stateName: getStateName(input.state),
    employerName: input.employerName,
    employeeName: input.employeeName,
    totalEarningsPaise: totalEarnings,
    totalDeductionsPaise: totalDeductions,
    computedNetPaise: computedNet,
    netPaidPaise: input.netPaidPaise,
    basicPlusDaPaise: wage.basicPlusDaPaise,
    headlines: {
      netPaidPaise: input.netPaidPaise,
      arithmeticOk,
      arithmeticGapPaise: arithmeticGap,
      clearOverDeduction: { minPaise: clearMin, maxPaise: clearMax },
      likelyAnnualGap: { minPaise: likelyMin, maxPaise: likelyMax },
    },
    findings: sorted,
  };
}

function auditTdsSanity(monthlyGrossPaise: Paise, actualTdsPaise: Paise): Finding {
  const meta = RULE_META.TDS_SANITY_2026_27;
  const annualGross = monthlyGrossPaise * 12;
  const est = estimateNewRegimeTaxAnnual(annualGross);
  const expectedMonthly = est.monthlyTdsPaise;
  const tolerance = Math.max(200, Math.round(expectedMonthly * 0.1));
  const diff = actualTdsPaise - expectedMonthly;
  const inputs = {
    monthlyGrossPaise,
    annualGrossPaise: annualGross,
    standardDeductionPaise: est.standardDeductionPaise,
    taxableIncomePaise: est.taxableIncomePaise,
    taxBeforeRebatePaise: est.taxBeforeRebatePaise,
    rebate87APaise: est.rebate87APaise,
    marginalReliefPaise: est.marginalReliefPaise,
    estimatedAnnualTaxPaise: est.totalAnnualTaxPaise,
    estimatedMonthlyTdsPaise: expectedMonthly,
    payslipTdsPaise: actualTdsPaise,
  };
  const math = [
    `Monthly gross ${formatINR(monthlyGrossPaise)} × 12 = ${formatINR(annualGross)} annual gross`,
    `Standard deduction = ${formatINR(est.standardDeductionPaise)} → taxable income = ${formatINR(est.taxableIncomePaise)}`,
    `Tax before rebate = ${formatINR(est.taxBeforeRebatePaise)}; s.87A rebate = ${formatINR(est.rebate87APaise)}${est.marginalReliefPaise > 0 ? `; marginal relief = ${formatINR(est.marginalReliefPaise)}` : ""}`,
    `Add 4% cess = ${formatINR(est.cessPaise)} → estimated annual tax = ${formatINR(est.totalAnnualTaxPaise)} → monthly ≈ ${formatINR(expectedMonthly)}`,
    `Payslip TDS = ${formatINR(actualTdsPaise)}; difference ${formatINR(diff)} (sanity tolerance ±${formatINR(tolerance)})`,
  ];
  const common = {
    id: "tds_sanity",
    ruleId: meta.id,
    sourceUrl: meta.sourceUrl,
    effectiveFrom: meta.effectiveFrom,
    confidence: meta.confidence,
    caveat: meta.caveat,
    inputs,
  };

  if (expectedMonthly === 0 && actualTdsPaise === 0) {
    return {
      ...common,
      title: "TDS sanity check — no TDS expected on these assumptions",
      severity: "ok",
      kind: "info",
      result: "Payslip TDS ₹0 matches the new-regime sanity estimate",
      explanation: `The FY 2026-27 new-regime sanity estimate is ₹0/month at this gross income (s.87A rebate applies), and the payslip deducts no TDS. ${tdsAssumptionLine()}`,
      formula: "Annual gross → standard deduction → slab tax → s.87A rebate → 4% cess → ÷ 12",
      math,
    };
  }

  if (Math.abs(diff) <= tolerance) {
    return {
      ...common,
      title: "TDS sanity check matches",
      severity: "ok",
      kind: "info",
      result: `Payslip TDS ${formatINR(actualTdsPaise)} is within the sanity estimate ${formatINR(expectedMonthly)}/month`,
      explanation: `The payslip TDS is within tolerance of a rough FY 2026-27 new-regime estimate. ${tdsAssumptionLine()}`,
      formula: "Annual gross → standard deduction → slab tax → s.87A rebate → 4% cess → ÷ 12",
      math,
    };
  }

  return {
    ...common,
    title: "TDS sanity check — confirm with payroll",
    severity: "verify",
    kind: "info",
    result: `Payslip TDS ${formatINR(actualTdsPaise)} differs from the rough estimate ${formatINR(expectedMonthly)}/month`,
    explanation: `The payslip TDS differs from a rough FY 2026-27 new-regime estimate by ${formatINR(Math.abs(diff))}/month. This is not an error: TDS depends on your regime, declarations, variable pay, previous employer and other income. Confirm with payroll or Form 16. ${tdsAssumptionLine()}`,
    formula: "Annual gross → standard deduction → slab tax → s.87A rebate → 4% cess → ÷ 12",
    math,
    questionForHr: "Can you share the TDS working (regime, declarations, exemptions) used for my monthly deduction?",
  };
}

/** Re-export helper so UI/tests can show the statutory tolerance used. */
export function displayTolerance(expectedPaise: Paise): string {
  return formatINR(statutoryTolerance(expectedPaise));
}

/** Format the clear over-deduction headline consistently. */
export function clearOverDeductionText(range: MoneyRange): string {
  if (range.maxPaise === 0) return "No clear over-deduction found";
  return formatINRRange(range.minPaise, range.maxPaise);
}

/** Keep PF imported for rule pack completeness in tests. */
export const PF_CEILING_FOR_TESTS = PF.ceilingPaiseCurrent;
