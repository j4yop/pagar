import {
  basisPointsOf,
  formatINR,
  formatPercentBps,
  pctOfPaise,
  roundHalfUp,
  sumPaise,
  type Paise,
} from "../format";
import { OFFER, PF, RULE_META } from "../rules/rule-pack";
import { getStateName } from "../rules/states";
import { clausesFromOffer, evaluateClauses } from "./clauses";
import { estimateAnnualPt } from "./pt";
import { sortFindings } from "./sort";
import { estimateNewRegimeTaxAnnual } from "./tds";
import type { Finding, OfferDecode, OfferInput, OfferScenario } from "./types";
import { checkWage50, gratuityAnnualAccrualPaise } from "./wage50";

const nn = (value: number | undefined): Paise => Math.max(0, Math.round(value ?? 0));

/**
 * F1 — Offer Truth decode. Pure deterministic function over integer paise.
 *
 * Conventions:
 * - fixedAnnualPaise is the annual fixed gross (sum of monthly fixed components × 12).
 * - Employer PF and gratuity are inside CTC but are not take-home cash.
 * - Joining bonus is assumed paid in month 1 of the first year and is taxable salary.
 * - TDS is the FY 2026-27 new-regime sanity estimate, never a promise or advice.
 */
export function decodeOffer(input: OfferInput, clauseFindings?: Finding[]): OfferDecode {
  const annualCtc = nn(input.annualCtcPaise);
  const fixedAnnual = nn(input.fixedAnnualPaise);
  const variableAnnual = nn(input.variableAnnualPaise);
  const joiningBonus = nn(input.joiningBonusPaise);
  const basic = nn(input.monthlyBasicPaise);
  const da = nn(input.monthlyDaPaise);
  const retaining = nn(input.monthlyRetainingAllowancePaise);
  const hra = nn(input.monthlyHraPaise);
  const special = nn(input.monthlySpecialAllowancePaise);
  const otherAllowances = (input.monthlyOtherAllowances ?? []).map((o) => ({
    label: o.label,
    amountPaise: nn(o.amountPaise),
  }));

  const basicPlusDa = sumPaise([basic, da, retaining]);
  const fixedMonthly = sumPaise([
    basicPlusDa,
    hra,
    special,
    ...otherAllowances.map((o) => o.amountPaise),
  ]);

  // Employer PF (on Basic+DA capped at the current statutory ceiling unless stated).
  const pfCeilingWages = Math.min(basicPlusDa, PF.ceilingPaiseCurrent);
  const computedEmployerPfMonthly = pctOfPaise(pfCeilingWages, PF.employerBps);
  const employerPfAnnual = input.employerPfAnnualPaise ?? computedEmployerPfMonthly * 12;
  const gratuityAnnual = input.gratuityAnnualPaise ?? gratuityAnnualAccrualPaise(basicPlusDa);

  // Employee PF for in-hand math: ceiling basis unless PF is paid on actual Basic+DA.
  const employeePfAnnual = input.pfActualBasis
    ? pctOfPaise(basicPlusDa, PF.employeeBps) * 12
    : computedEmployerPfMonthly * 12;

  const computedCtc = sumPaise([fixedAnnual, variableAnnual, joiningBonus, employerPfAnnual, gratuityAnnual]);
  const ctcGap = annualCtc - computedCtc;
  const ctcArithmeticOk = Math.abs(ctcGap) <= OFFER.ctcArithmeticTolerancePaise;

  const variablePercentActualBps = basisPointsOf(variableAnnual, annualCtc);
  const variablePercentStatedBps = input.variablePercentStatedBps;
  let variablePercentOk: boolean | null = null;
  if (variablePercentStatedBps !== undefined) {
    variablePercentOk =
      Math.abs(variablePercentActualBps - variablePercentStatedBps) <= OFFER.variablePercentToleranceBps;
  }

  const state = input.state && input.state.trim() !== "" ? input.state : "OTHER";
  const ptEstimate = estimateAnnualPt(state, fixedMonthly, input.gender);

  const firstYearScenarios: OfferScenario[] = OFFER.variableScenariosBps.map((bps) => {
    const variablePaid = pctOfPaise(variableAnnual, bps);
    const tds = estimateNewRegimeTaxAnnual(fixedAnnual + variablePaid + joiningBonus);
    const pt = ptEstimate.annualPaise;
    const bankInHand =
      fixedAnnual + variablePaid + joiningBonus - employeePfAnnual - pt - tds.totalAnnualTaxPaise;
    const pctLabel = `${bps / 100}%`;
    return {
      variablePayoutBps: bps,
      variablePayoutPercent: pctLabel,
      fixedGrossPaise: fixedAnnual,
      variablePaidPaise: variablePaid,
      joiningBonusPaise: joiningBonus,
      employeePfAnnualPaise: employeePfAnnual,
      professionalTaxAnnualPaise: pt,
      estimatedTdsAnnualPaise: tds.totalAnnualTaxPaise,
      estimatedBankInHandAnnualPaise: bankInHand,
      estimatedBankInHandMonthlyPaise: roundHalfUp(bankInHand, 12),
      grossCashPaise: bankInHand + employeePfAnnual,
      employerPfAnnualPaise: employerPfAnnual,
      gratuityAnnualPaise: gratuityAnnual,
      note:
        `Variable at ${pctLabel} payout${bps === 0 ? " (nothing paid)" : ""}; joining bonus assumed paid in month 1 and taxed as salary; ` +
        `employee PF on ${input.pfActualBasis ? "actual Basic+DA" : "Basic+DA capped at the ₹25,000 PF ceiling"}; ` +
        `${ptEstimate.note}; TDS is the FY 2026-27 new-regime sanity estimate.`,
    };
  });

  const at0 = firstYearScenarios.find((s) => s.variablePayoutBps === 0) ?? firstYearScenarios[0];
  const at100 =
    firstYearScenarios.find((s) => s.variablePayoutBps === 10000) ??
    firstYearScenarios[firstYearScenarios.length - 1];

  const findings: Finding[] = [];

  // 1. CTC arithmetic
  {
    const meta = RULE_META.OFFER_CTC_ARITH;
    const absGap = Math.abs(ctcGap);
    const direction =
      ctcGap > 0
        ? `Stated CTC is ${formatINR(absGap)} higher than the listed components`
        : `Listed components exceed stated CTC by ${formatINR(absGap)}`;
    findings.push({
      id: "offer_ctc_arith",
      ruleId: meta.id,
      title: ctcArithmeticOk ? "Offer CTC components add up" : "Offer CTC does not add up",
      severity: ctcArithmeticOk ? "ok" : "error",
      kind: "arithmetic",
      amountPaise: ctcArithmeticOk ? undefined : absGap,
      amountMaxPaise: ctcArithmeticOk ? undefined : absGap,
      result: ctcArithmeticOk
        ? `Components sum to ${formatINR(computedCtc)}, matching stated CTC ${formatINR(annualCtc)}`
        : `${direction} — unexplained gap ${formatINR(absGap)}`,
      explanation: ctcArithmeticOk
        ? `Fixed gross ${formatINR(fixedAnnual)} + variable ${formatINR(variableAnnual)} + joining bonus ${formatINR(joiningBonus)} + employer PF ${formatINR(employerPfAnnual)} + gratuity ${formatINR(gratuityAnnual)} = ${formatINR(computedCtc)}, matching the stated CTC within ${formatINR(OFFER.ctcArithmeticTolerancePaise)}.`
        : `${direction}. Ask the recruiter which component is missing from the CTC sheet, or whether the stated CTC is inflated.`,
      formula:
        "Stated CTC = annual fixed gross + variable pay + joining/retention bonus + employer PF + gratuity accrual (tolerance ±₹10 for monthly × 12 rounding)",
      math: [
        `Annual fixed gross = ${formatINR(fixedAnnual)}`,
        `Variable pay = ${formatINR(variableAnnual)}`,
        `Joining / retention bonus = ${formatINR(joiningBonus)}`,
        `Employer PF = ${formatINR(employerPfAnnual)}`,
        `Gratuity accrual = ${formatINR(gratuityAnnual)}`,
        `Sum of components = ${formatINR(computedCtc)}`,
        `Stated CTC = ${formatINR(annualCtc)} → gap ${ctcGap >= 0 ? "+" : "−"}${formatINR(absGap)} (tolerance ±${formatINR(OFFER.ctcArithmeticTolerancePaise)})`,
      ],
      inputs: {
        annualCtcPaise: annualCtc,
        fixedAnnualPaise: fixedAnnual,
        variableAnnualPaise: variableAnnual,
        joiningBonusPaise: joiningBonus,
        employerPfAnnualPaise: employerPfAnnual,
        gratuityAnnualPaise: gratuityAnnual,
        computedCtcPaise: computedCtc,
        ctcGapPaise: ctcGap,
      },
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      questionForHr: ctcArithmeticOk
        ? undefined
        : `The CTC components listed add up to ${formatINR(computedCtc)}, not the stated CTC of ${formatINR(annualCtc)}. Can you share the missing component or correct the CTC?`,
      caveat: meta.caveat,
    });
  }

  // 2. Variable % check
  if (variablePercentStatedBps !== undefined) {
    const meta = RULE_META.OFFER_CTC_ARITH;
    const ok = variablePercentOk === true;
    findings.push({
      id: "offer_variable_pct",
      ruleId: meta.id,
      title: ok ? "Variable pay % matches the stated share" : "Variable pay % does not match the stated share",
      severity: ok ? "ok" : "verify",
      kind: "arithmetic",
      result: ok
        ? `Variable ${formatINR(variableAnnual)} = ${formatPercentBps(variablePercentActualBps)} of CTC (stated ${formatPercentBps(variablePercentStatedBps)})`
        : `Variable is ${formatPercentBps(variablePercentActualBps)} of CTC, not the stated ${formatPercentBps(variablePercentStatedBps)}`,
      explanation: ok
        ? `Variable pay of ${formatINR(variableAnnual)} divided by total CTC of ${formatINR(annualCtc)} is ${formatPercentBps(variablePercentActualBps)}, within ±0.10 percentage points of the stated ${formatPercentBps(variablePercentStatedBps)}.`
        : `Variable pay of ${formatINR(variableAnnual)} is ${formatPercentBps(variablePercentActualBps)} of total CTC of ${formatINR(annualCtc)}, which differs from the stated ${formatPercentBps(variablePercentStatedBps)} by more than 0.10 percentage points. Confirm which figure is correct.`,
      formula: "Actual variable % = variable pay ÷ total CTC × 100; tolerance ±0.10 percentage points",
      math: [
        `Variable pay = ${formatINR(variableAnnual)}`,
        `Total CTC = ${formatINR(annualCtc)}`,
        `Actual share = ${formatINR(variableAnnual)} ÷ ${formatINR(annualCtc)} = ${formatPercentBps(variablePercentActualBps)}`,
        `Stated share = ${formatPercentBps(variablePercentStatedBps)}; tolerance ±0.10 percentage points`,
      ],
      inputs: {
        variableAnnualPaise: variableAnnual,
        annualCtcPaise: annualCtc,
        variablePercentActualBps,
        variablePercentStatedBps,
      },
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      questionForHr: ok
        ? undefined
        : `The offer says variable pay is ${formatPercentBps(variablePercentStatedBps)} of CTC, but ${formatINR(variableAnnual)} on ${formatINR(annualCtc)} is ${formatPercentBps(variablePercentActualBps)}. Which is correct?`,
      caveat: meta.caveat,
    });
  }

  // 3. Monthly fixed components vs annual fixed gross
  if (fixedMonthly > 0) {
    const meta = RULE_META.OFFER_CTC_ARITH;
    const monthlyAnnualised = fixedMonthly * 12;
    const fixedGap = fixedAnnual - monthlyAnnualised;
    const ok = Math.abs(fixedGap) <= OFFER.ctcArithmeticTolerancePaise;
    if (!ok || fixedAnnual > 0) {
      findings.push({
        id: "offer_fixed_arith",
        ruleId: meta.id,
        title: ok
          ? "Monthly fixed components match annual fixed gross"
          : "Monthly fixed components differ from annual fixed gross",
        severity: ok ? "ok" : "verify",
        kind: "arithmetic",
        result: ok
          ? `Monthly fixed ${formatINR(fixedMonthly)} × 12 = ${formatINR(monthlyAnnualised)} matches annual fixed gross`
          : `Monthly fixed ${formatINR(fixedMonthly)} × 12 = ${formatINR(monthlyAnnualised)}, vs annual fixed gross ${formatINR(fixedAnnual)} (gap ${formatINR(Math.abs(fixedGap))})`,
        explanation: ok
          ? `The monthly fixed components add up to ${formatINR(fixedMonthly)} and annualise to ${formatINR(monthlyAnnualised)}, matching the annual fixed gross within ${formatINR(OFFER.ctcArithmeticTolerancePaise)}.`
          : `Basic, DA, retaining allowance, HRA, special allowance and other monthly allowances add up to ${formatINR(fixedMonthly)} per month (${formatINR(monthlyAnnualised)} per year), which differs from the stated annual fixed gross of ${formatINR(fixedAnnual)}. Confirm whether the annual fixed figure or the monthly break-up is correct.`,
        formula: "Annual fixed gross = sum of monthly fixed components × 12 (tolerance ±₹10)",
        math: [
          `Basic = ${formatINR(basic)}; DA = ${formatINR(da)}; retaining allowance = ${formatINR(retaining)}`,
          `HRA = ${formatINR(hra)}; special allowance = ${formatINR(special)}; other allowances = ${formatINR(sumPaise(otherAllowances.map((o) => o.amountPaise)))}`,
          `Monthly fixed total = ${formatINR(fixedMonthly)} × 12 = ${formatINR(monthlyAnnualised)}`,
          `Annual fixed gross stated = ${formatINR(fixedAnnual)} → gap ${fixedGap >= 0 ? "+" : "−"}${formatINR(Math.abs(fixedGap))}`,
        ],
        inputs: {
          monthlyFixedPaise: fixedMonthly,
          monthlyFixedAnnualisedPaise: monthlyAnnualised,
          fixedAnnualPaise: fixedAnnual,
          fixedGapPaise: fixedGap,
        },
        sourceUrl: meta.sourceUrl,
        effectiveFrom: meta.effectiveFrom,
        confidence: meta.confidence,
        questionForHr: ok
          ? undefined
          : `The monthly fixed break-up adds up to ${formatINR(monthlyAnnualised)} a year, but the offer states annual fixed pay of ${formatINR(fixedAnnual)}. Can you confirm the correct figure?`,
        caveat: meta.caveat,
      });
    }
  }

  // 4. Employer PF + gratuity are inside CTC, not take-home
  const employerCostTotal = sumPaise([employerPfAnnual, gratuityAnnual]);
  if (employerCostTotal > 0) {
    const meta = RULE_META.GRATUITY;
    findings.push({
      id: "employer_cost",
      ruleId: meta.id,
      title: "Employer PF and gratuity are inside CTC — not take-home",
      severity: "ok",
      kind: "employer_cost",
      amountPaise: employerCostTotal,
      amountMaxPaise: employerCostTotal,
      result: `Employer PF ${formatINR(employerPfAnnual)} + gratuity ${formatINR(gratuityAnnual)} = ${formatINR(employerCostTotal)} (${formatPercentBps(basisPointsOf(employerCostTotal, annualCtc))} of CTC) is employer cost, not monthly cash`,
      explanation: `Employer PF and gratuity are included in CTC but are not paid into your bank account each month. Gratuity accrues as an employer cost and is normally payable on exit after the statutory eligibility period. If your CTC does not include these lines, treat them as informational.`,
      formula:
        "Employer PF = 12% × min(monthly Basic+DA, ₹25,000) × 12; gratuity accrual = 15/26 × monthly Basic+DA per year",
      math: [
        `Monthly Basic+DA = ${formatINR(basicPlusDa)}; PF-capped wages = ${formatINR(pfCeilingWages)}`,
        `Employer PF (ceiling basis) = 12% × ${formatINR(pfCeilingWages)} × 12 = ${formatINR(computedEmployerPfMonthly * 12)}${input.employerPfAnnualPaise !== undefined ? "; offer states " + formatINR(employerPfAnnual) : ""}`,
        `Gratuity accrual = 15/26 × ${formatINR(basicPlusDa)} = ${formatINR(gratuityAnnualAccrualPaise(basicPlusDa))}${input.gratuityAnnualPaise !== undefined ? "; offer states " + formatINR(gratuityAnnual) : ""}`,
        `Total employer cost inside CTC = ${formatINR(employerCostTotal)}`,
      ],
      inputs: {
        basicPlusDaPaise: basicPlusDa,
        employerPfAnnualPaise: employerPfAnnual,
        gratuityAnnualPaise: gratuityAnnual,
        annualCtcPaise: annualCtc,
      },
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      caveat: meta.caveat,
    });
  }

  // 5. First-year bank in-hand scenarios (0% / 50% / 100% variable)
  {
    const meta = RULE_META.TDS_SANITY_2026_27;
    const lines = firstYearScenarios.map(
      (s) =>
        `At ${s.variablePayoutPercent} variable: bank in-hand ${formatINR(s.estimatedBankInHandAnnualPaise)}/year ≈ ${formatINR(s.estimatedBankInHandMonthlyPaise)}/month ` +
        `(fixed ${formatINR(s.fixedGrossPaise)} + variable ${formatINR(s.variablePaidPaise)} + joining bonus ${formatINR(s.joiningBonusPaise)} − employee PF ${formatINR(s.employeePfAnnualPaise)} − PT ${formatINR(s.professionalTaxAnnualPaise)} − TDS ${formatINR(s.estimatedTdsAnnualPaise)})`,
    );
    const s50 = firstYearScenarios.find((s) => s.variablePayoutBps === 5000);
    findings.push({
      id: "takehome_scenarios",
      ruleId: meta.id,
      title: "First-year bank in-hand at 0%, 50% and 100% variable",
      severity: "ok",
      kind: "info",
      result: `Estimated bank in-hand: ${formatINR(at0.estimatedBankInHandAnnualPaise)}/year at 0% variable${s50 ? `, ${formatINR(s50.estimatedBankInHandAnnualPaise)} at 50%` : ""}, ${formatINR(at100.estimatedBankInHandAnnualPaise)} at 100%`,
      explanation:
        "These are estimates, not a promise. They assume the joining bonus is paid in month 1, employee PF is paid on " +
        (input.pfActualBasis ? "actual Basic+DA" : "Basic+DA capped at the ₹25,000 PF ceiling") +
        ", and TDS follows the FY 2026-27 new-regime sanity estimate (standard deduction ₹75,000, s.87A rebate, 4% cess, no other income or declarations). " +
        `Professional tax assumption: ${ptEstimate.note}. Actual TDS depends on your regime, declarations, variable payout and previous employer.`,
      formula: "Bank in-hand = fixed gross + variable paid + joining bonus − employee PF − professional tax − estimated TDS",
      math: [...lines, `Employer PF and gratuity inside CTC (${formatINR(employerCostTotal)}) are excluded from bank in-hand.`],
      inputs: {
        annualCtcPaise: annualCtc,
        fixedAnnualPaise: fixedAnnual,
        variableAnnualPaise: variableAnnual,
        joiningBonusPaise: joiningBonus,
        employeePfAnnualPaise: employeePfAnnual,
        professionalTaxAnnualPaise: ptEstimate.annualPaise,
        pfActualBasis: Boolean(input.pfActualBasis),
        state,
      },
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      caveat: meta.caveat,
    });
  }

  // 6. 50% wage rule on the fixed structure (offer stage)
  if (fixedMonthly > 0) {
    const wage50 = checkWage50({
      totalRemunerationPaise: fixedMonthly,
      basicPlusDaPaise: basicPlusDa,
      pfCeilingPaise: PF.ceilingPaiseCurrent,
      pfActualBasis: input.pfActualBasis,
      contextLabel: "monthly fixed gross",
    });
    findings.push(wage50.finding);
  }

  // 7. Clause risk cards (verified quotes when supplied, structured fields otherwise)
  const clauseResults = clauseFindings ?? evaluateClauses(clausesFromOffer(input));
  findings.push(...clauseResults);

  const sorted = sortFindings(findings);

  return {
    kind: "offer",
    employerName: input.employerName,
    employeeName: input.employeeName,
    state,
    stateName: getStateName(state),
    annualCtcPaise: annualCtc,
    components: {
      fixedGrossAnnualPaise: fixedAnnual,
      variableAnnualPaise: variableAnnual,
      joiningBonusPaise: joiningBonus,
      employerPfAnnualPaise: employerPfAnnual,
      gratuityAnnualPaise: gratuityAnnual,
      computedCtcPaise: computedCtc,
      ctcGapPaise: ctcGap,
      ctcArithmeticOk,
      variablePercentActualBps,
      variablePercentStatedBps: variablePercentStatedBps ?? null,
      variablePercentOk,
    },
    fixedMonthly: {
      totalPaise: fixedMonthly,
      basicPaise: basic,
      daPaise: da,
      retainingAllowancePaise: retaining,
      basicPlusDaPaise: basicPlusDa,
      hraPaise: hra,
      specialAllowancePaise: special,
      otherAllowances,
      basicPercentOfFixedBps: basisPointsOf(basic, fixedMonthly),
      basicPlusDaPercentOfFixedBps: basisPointsOf(basicPlusDa, fixedMonthly),
    },
    employerCostAnnual: {
      employerPfAnnualPaise: employerPfAnnual,
      gratuityAnnualPaise: gratuityAnnual,
      totalPaise: employerCostTotal,
    },
    firstYearScenarios,
    headlines: {
      fixedMonthlyPaise: fixedMonthly,
      annualFixedGrossPaise: fixedAnnual,
      variableAtRiskAnnualPaise: variableAnnual,
      employerCostAnnualPaise: employerCostTotal,
      estimatedBankInHandAt0AnnualPaise: at0.estimatedBankInHandAnnualPaise,
      estimatedBankInHandAt100AnnualPaise: at100.estimatedBankInHandAnnualPaise,
      estimatedTdsAt100AnnualPaise: at100.estimatedTdsAnnualPaise,
    },
    findings: sorted,
  };
}
