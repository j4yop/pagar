import { formatINR, pctOfPaise, roundHalfUp, type Paise } from "../format";
import { RULE_META, TDS } from "../rules/rule-pack";

export interface TdsEstimate {
  grossAnnualPaise: Paise;
  standardDeductionPaise: Paise;
  taxableIncomePaise: Paise;
  taxBeforeRebatePaise: Paise;
  rebate87APaise: Paise;
  marginalReliefPaise: Paise;
  taxAfterRebatePaise: Paise;
  cessPaise: Paise;
  totalAnnualTaxPaise: Paise;
  monthlyTdsPaise: Paise;
  assumptions: string[];
}

/**
 * FY 2026-27 new-regime sanity estimate (Income-tax Act 2025).
 * Assumes new regime, standard deduction ₹75,000, no other income, no declarations,
 * no previous-employer salary. Includes s.87A rebate up to ₹60,000 and marginal relief.
 * This is never used to declare a statutory error — only a labelled "verify" sanity check.
 */
export function estimateNewRegimeTaxAnnual(grossAnnualPaise: Paise): TdsEstimate {
  const gross = Math.max(0, Math.round(grossAnnualPaise));
  const standardDeduction = Math.min(gross, TDS.standardDeductionPaise);
  const taxable = Math.max(0, gross - standardDeduction);

  let taxBeforeRebate = 0;
  let previous = 0;
  for (const slab of TDS.slabs) {
    const upper = slab.upToPaise ?? taxable;
    const inSlab = Math.max(0, Math.min(taxable, upper) - previous);
    if (inSlab > 0 && slab.rateBps > 0) {
      taxBeforeRebate += pctOfPaise(inSlab, slab.rateBps);
    }
    if (slab.upToPaise === null || taxable <= slab.upToPaise) break;
    previous = slab.upToPaise;
  }

  let rebate = 0;
  let marginalRelief = 0;
  if (taxable <= TDS.rebate87ATaxableLimitPaise) {
    rebate = Math.min(taxBeforeRebate, TDS.rebate87ACapPaise);
  } else if (taxBeforeRebate > taxable - TDS.rebate87ATaxableLimitPaise) {
    marginalRelief = taxBeforeRebate - (taxable - TDS.rebate87ATaxableLimitPaise);
  }

  const taxAfterRebate = Math.max(0, taxBeforeRebate - rebate - marginalRelief);
  const cess = pctOfPaise(taxAfterRebate, TDS.cessBps);
  const totalAnnualTax = taxAfterRebate + cess;
  const monthlyTds = roundHalfUp(totalAnnualTax, 12);

  return {
    grossAnnualPaise: gross,
    standardDeductionPaise: standardDeduction,
    taxableIncomePaise: taxable,
    taxBeforeRebatePaise: taxBeforeRebate,
    rebate87APaise: rebate,
    marginalReliefPaise: marginalRelief,
    taxAfterRebatePaise: taxAfterRebate,
    cessPaise: cess,
    totalAnnualTaxPaise: totalAnnualTax,
    monthlyTdsPaise: monthlyTds,
    assumptions: [
      "New tax regime (default), FY 2026-27 slabs",
      "Standard deduction ₹75,000",
      "No other income, no deductions/declarations, no previous-employer salary",
      "s.87A rebate up to ₹60,000 below ₹12,00,000 taxable income, with marginal relief",
      "4% health and education cess",
    ],
  };
}

/** For offer/salary sanity explanations, kept short and explicit. */
export function tdsAssumptionLine(): string {
  return `FY 2026-27 new regime sanity estimate (standard deduction ${formatINR(TDS.standardDeductionPaise)}, rebate u/s 87A, 4% cess). Confirm with Form 16 / payroll.`;
}

export const TDS_RULE_META = RULE_META.TDS_SANITY_2026_27;
