/**
 * Deterministic offer-letter field extractor for Indian offers in INR.
 * Clause-specific terms (bond, notice, clawback, probation, non-compete, variable
 * discretion) are extracted separately as verified clause records.
 */

import {
  cleanLabel,
  extractCompanyName,
  extractLineItems,
  extractState,
  getLines,
  normalizeText,
  tokenToPaise,
  type ExtractedLineItem,
  type FieldConfidence,
} from "./fields";

export interface OfferExtraction {
  employerName: string | null;
  employeeName: string | null;
  city: string | null;
  state: string | null;
  stateRaw: string | null;
  annualCtcPaise: number | null;
  fixedAnnualPaise: number | null;
  variableAnnualPaise: number | null;
  variablePercentStatedBps: number | null;
  joiningBonusPaise: number | null;
  employerPfAnnualPaise: number | null;
  gratuityAnnualPaise: number | null;
  monthlyBasicPaise: number | null;
  monthlyHraPaise: number | null;
  monthlySpecialAllowancePaise: number | null;
  monthlyOtherAllowances: { label: string; amountPaise: number }[];
  pfActualBasis: boolean | null;
  confidence: Record<string, FieldConfidence>;
  evidence: Record<string, string>;
  warnings: string[];
}

function matches(label: string, include: RegExp[], exclude: RegExp[] = []): boolean {
  if (exclude.some((re) => re.test(label))) return false;
  return include.some((re) => re.test(label));
}

function findItem(items: ExtractedLineItem[], include: RegExp[], exclude: RegExp[] = []): ExtractedLineItem | null {
  return items.find((item) => matches(item.label, include, exclude)) ?? null;
}

function extractEmployeeName(text: string): string | null {
  const candidate = text.match(/\b(?:candidate|employee(?:\s+name)?|name of (?:the )?(?:candidate|employee))\s*[:\-]\s*([^·|\n]+)/i);
  if (candidate) {
    const value = candidate[1].trim();
    if (value.length >= 2 && value.length <= 70 && !/^(?:id|code)\b/i.test(value)) return value;
  }
  const dear = text.match(/\bDear\s+([A-Z][A-Za-z.'-]+(?:\s+[A-Z][A-Za-z.'-]+){0,3})\s*,/);
  return dear ? dear[1].trim() : null;
}

function extractCity(text: string): string | null {
  for (const line of getLines(text)) {
    const m = line.match(/\b(?:work\s+location|location|based\s+(?:at|in)|place\s+of\s+posting|posted\s+at)\s*[:\-]?\s*([A-Za-z][A-Za-z .'-]+?)(?:\s*[,·|]|\s*$)/i);
    if (m) {
      const value = m[1].trim();
      if (value.length >= 2 && value.length <= 40 && !/^(?:india|remote|hybrid)$/i.test(value)) return value;
    }
  }
  return null;
}

function extractStatedVariableBps(text: string, variableItem: ExtractedLineItem | null): number | null {
  const fromExtra = variableItem?.extra.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(?:the\s*)?(?:annual\s*)?(?:ctc|cost to company)/i);
  if (fromExtra) return Math.round(Number(fromExtra[1]) * 100);
  for (const line of getLines(text)) {
    if (!/variable|incentive|performance/i.test(line)) continue;
    const m = line.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(?:the\s*)?(?:annual\s*)?(?:ctc|cost to company)/i);
    if (m) return Math.round(Number(m[1]) * 100);
  }
  return null;
}

interface PayslipLike {
  label: string;
  amountPaise: number;
}

function extractMonthlyBlock(lines: string[], items: ExtractedLineItem[]): {
  basic: PayslipLike | null;
  hra: PayslipLike | null;
  special: PayslipLike | null;
  other: { label: string; amountPaise: number }[];
} {
  let start = -1;
  let end = lines.length;
  for (let i = 0; i < lines.length; i++) {
    if (/\bmonthly\s+(?:fixed\s+)?(?:pay|salary|compensation|break|structure|components|earnings|ctc)\b/i.test(lines[i]) && !/total monthly/i.test(lines[i])) {
      start = i;
      break;
    }
  }
  if (start < 0) {
    return { basic: null, hra: null, special: null, other: [] };
  }
  for (let i = start + 1; i < lines.length; i++) {
    if (/^\d+(?:\.\d+)+[.)]?\s+[A-Z]/.test(lines[i]) || /^total monthly\b/i.test(lines[i])) {
      if (items.some((it) => it.lineIndex === i)) continue;
      end = i;
      break;
    }
  }
  if (end <= start + 1) end = lines.length;
  const blockItems = items.filter((it) => it.lineIndex > start && it.lineIndex < end);
  let basic: PayslipLike | null = null;
  let hra: PayslipLike | null = null;
  let special: PayslipLike | null = null;
  const other: { label: string; amountPaise: number }[] = [];
  for (const item of blockItems) {
    const label = item.label;
    if (/\btotal\b|\bgross\b|\bctc\b|cost to company/i.test(label)) continue;
    if (/\bbasic\b/i.test(label)) {
      if (!basic) basic = { label: cleanLabel(label), amountPaise: item.amountPaise };
    } else if (/house\s*rent|\bhra\b/i.test(label)) {
      if (!hra) hra = { label: cleanLabel(label), amountPaise: item.amountPaise };
    } else if (/special\s+allowance/i.test(label)) {
      if (!special) special = { label: cleanLabel(label), amountPaise: item.amountPaise };
    } else if (/allowance/i.test(label)) {
      other.push({ label: cleanLabel(label), amountPaise: item.amountPaise });
    }
  }
  return { basic, hra, special, other };
}

function plausibleMonthly(amountPaise: number, fixedAnnualPaise: number | null): number | null {
  if (amountPaise <= 0) return null;
  if (fixedAnnualPaise === null || fixedAnnualPaise <= 0) return amountPaise;
  if (amountPaise * 12 <= fixedAnnualPaise * 1.08) return amountPaise;
  // Likely an annual figure: convert to monthly if it lands inside the fixed pay.
  const monthly = Math.round(amountPaise / 12);
  if (monthly * 12 <= fixedAnnualPaise * 1.08) return monthly;
  return null;
}

export function extractOffer(rawText: string): OfferExtraction {
  const text = normalizeText(rawText);
  const lines = getLines(text);
  const items = extractLineItems(text);
  const warnings: string[] = [];
  const confidence: Record<string, FieldConfidence> = {};
  const evidence: Record<string, string> = {};

  const employerName = extractCompanyName(text);
  const employeeName = extractEmployeeName(text);
  const city = extractCity(text);
  const stateMatch = extractState(text);
  confidence.employerName = employerName ? "high" : "low";
  confidence.employeeName = employeeName ? "medium" : "low";
  confidence.city = city ? "medium" : "low";
  confidence.state = stateMatch ? "high" : "low";

  // Annual CTC: prefer an explicit "Total ... CTC" line, then a prose CTC sentence.
  let annualCtcPaise: number | null = null;
  const ctcItem = findItem(
    items,
    [/total\s+(?:annual\s+)?(?:cost to company|ctc)/i, /\bctc\b/i],
    [/component|break|structure/i],
  );
  if (ctcItem) {
    if (/total/i.test(ctcItem.label) || /^ctc\b/i.test(ctcItem.label)) {
      annualCtcPaise = ctcItem.amountPaise;
      evidence.annualCtcPaise = ctcItem.line;
    }
  }
  if (annualCtcPaise === null) {
    const m = text.match(/(?:cost\s+to\s+company|ctc)[^.\n]{0,60}?(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
    if (m) {
      annualCtcPaise = tokenToPaise(m[1]);
      evidence.annualCtcPaise = m[0].slice(0, 160);
    }
  }
  confidence.annualCtcPaise = annualCtcPaise !== null ? "high" : "low";

  // Fixed annual gross.
  let fixedAnnualPaise: number | null = null;
  const fixedItem = findItem(
    items,
    [/annual\s+fixed(?:\s+gross|\s+pay)?/i, /fixed\s+(?:gross|pay|compensation|ctc)(?:\s+annual)?/i, /fixed\s+annual/i],
    [/monthly|total\s+monthly|variable|bonus/i],
  );
  if (fixedItem) {
    fixedAnnualPaise = fixedItem.amountPaise;
    evidence.fixedAnnualPaise = fixedItem.line;
    confidence.fixedAnnualPaise = "high";
  }

  // Variable annual pay.
  let variableAnnualPaise: number | null = null;
  const variableItem = findItem(
    items,
    [/variable/i, /performance[- ]linked/i, /performance\s+bonus/i, /annual\s+incentive/i, /incentive\s+pay/i],
    [/joining|sign[- ]?on|total|employer/i],
  );
  if (variableItem) {
    variableAnnualPaise = variableItem.amountPaise;
    evidence.variableAnnualPaise = variableItem.line;
    confidence.variableAnnualPaise = "high";
  } else {
    const m = text.match(/(?:variable\s+pay|performance[- ]linked\s+(?:variable\s+)?pay|annual\s+incentive)[^.\n]{0,50}?(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
    if (m) {
      variableAnnualPaise = tokenToPaise(m[1]);
      evidence.variableAnnualPaise = m[0].slice(0, 160);
      confidence.variableAnnualPaise = "medium";
    } else {
      confidence.variableAnnualPaise = "low";
    }
  }
  const variablePercentStatedBps = extractStatedVariableBps(text, variableItem);
  confidence.variablePercentStatedBps = variablePercentStatedBps !== null ? "high" : "low";

  // Joining bonus.
  let joiningBonusPaise: number | null = null;
  const bonusItem = findItem(items, [/joining\s+bonus/i, /sign[- ]?on\s+bonus/i, /joinee\s+bonus/i], [/clawback|repay|recovery/i]);
  if (bonusItem) {
    joiningBonusPaise = bonusItem.amountPaise;
    evidence.joiningBonusPaise = bonusItem.line;
    confidence.joiningBonusPaise = "high";
  } else {
    confidence.joiningBonusPaise = "low";
  }

  // Employer PF and gratuity (inside CTC).
  const employerPfItem = findItem(items, [/employer[^|]{0,30}(?:pf|provident)|(?:pf|provident)[^|]{0,30}employer/i], [/employee\s+contribution/i]);
  const employerPfAnnualPaise = employerPfItem?.amountPaise ?? null;
  confidence.employerPfAnnualPaise = employerPfAnnualPaise !== null ? "high" : "medium";
  if (employerPfItem) evidence.employerPfAnnualPaise = employerPfItem.line;

  const gratuityItem = findItem(items, [/gratuity/i], [/not paid|monthly\s+salary|deduct/i]);
  const gratuityAnnualPaise = gratuityItem?.amountPaise ?? null;
  confidence.gratuityAnnualPaise = gratuityAnnualPaise !== null ? "high" : "medium";
  if (gratuityItem) evidence.gratuityAnnualPaise = gratuityItem.line;

  // Monthly fixed components.
  const monthly = extractMonthlyBlock(lines, items);
  let monthlyBasicPaise: number | null = monthly.basic ? plausibleMonthly(monthly.basic.amountPaise, fixedAnnualPaise) : null;
  let monthlyHraPaise: number | null = monthly.hra ? plausibleMonthly(monthly.hra.amountPaise, fixedAnnualPaise) : null;
  let monthlySpecialPaise: number | null = monthly.special ? plausibleMonthly(monthly.special.amountPaise, fixedAnnualPaise) : null;
  const monthlyOther: { label: string; amountPaise: number }[] = [];
  for (const item of monthly.other) {
    const value = plausibleMonthly(item.amountPaise, fixedAnnualPaise);
    if (value !== null) monthlyOther.push({ label: item.label, amountPaise: value });
  }
  const monthlySource: Record<string, string> = {};
  if (monthly.basic) monthlySource.basic = monthly.basic.label;

  // Fall back to global line items when there is no recognisable monthly block.
  if (monthlyBasicPaise === null) {
    for (const item of items) {
      if (/\bbasic\b/i.test(item.label) && !/total|gross|ctc/i.test(item.label)) {
        const value = plausibleMonthly(item.amountPaise, fixedAnnualPaise);
        if (value !== null) {
          monthlyBasicPaise = value;
          evidence.monthlyBasicPaise = item.line;
          break;
        }
      }
    }
  }
  if (monthlyHraPaise === null) {
    for (const item of items) {
      if (/house\s*rent|\bhra\b/i.test(item.label)) {
        const value = plausibleMonthly(item.amountPaise, fixedAnnualPaise);
        if (value !== null) {
          monthlyHraPaise = value;
          evidence.monthlyHraPaise = item.line;
          break;
        }
      }
    }
  }
  if (monthlySpecialPaise === null) {
    for (const item of items) {
      if (/special\s+allowance/i.test(item.label)) {
        const value = plausibleMonthly(item.amountPaise, fixedAnnualPaise);
        if (value !== null) {
          monthlySpecialPaise = value;
          evidence.monthlySpecialAllowancePaise = item.line;
          break;
        }
      }
    }
  }
  if (monthlyBasicPaise !== null && !evidence.monthlyBasicPaise && monthlySource.basic) {
    evidence.monthlyBasicPaise = monthlySource.basic;
  }

  // Derive fixed annual from monthly components only if it was not stated.
  if (fixedAnnualPaise === null && monthlyBasicPaise !== null) {
    const monthlySum =
      monthlyBasicPaise +
      (monthlyHraPaise ?? 0) +
      (monthlySpecialPaise ?? 0) +
      monthlyOther.reduce((sum, o) => sum + o.amountPaise, 0);
    if (monthlySum > 0) {
      fixedAnnualPaise = monthlySum * 12;
      confidence.fixedAnnualPaise = "medium";
      warnings.push("Annual fixed gross was not printed; derived as monthly fixed components × 12.");
    }
  }

  confidence.monthlyBasicPaise = monthlyBasicPaise !== null ? (evidence.monthlyBasicPaise ? "high" : "medium") : "low";
  confidence.monthlyHraPaise = monthlyHraPaise !== null ? "high" : "low";
  confidence.monthlySpecialAllowancePaise = monthlySpecialPaise !== null ? "high" : "low";
  confidence.monthlyOtherAllowances = monthlyOther.length > 0 ? "high" : "low";

  // PF basis: does the letter say PF is on actual Basic+DA (not capped)?
  let pfActualBasis: boolean | null = null;
  const pfMentions = lines.filter((l) => /\bpf\b|provident/i.test(l));
  if (pfMentions.some((l) => /actual\s+(?:basic|wage|salary)|on\s+actual|higher\s+pf/i.test(l)) && !pfMentions.some((l) => /capped|ceiling/i.test(l))) {
    pfActualBasis = true;
  } else if (pfMentions.some((l) => /capped|ceiling|12%\s+of\s+(?:your\s+)?basic/i.test(l))) {
    pfActualBasis = false;
  }
  confidence.pfActualBasis = pfActualBasis !== null ? "medium" : "low";

  if (annualCtcPaise === null) warnings.push("Total CTC was not recognised. Enter it in the form.");
  if (monthlyBasicPaise === null) warnings.push("Monthly Basic was not recognised. Enter it from the salary break-up.");
  if (stateMatch === null) warnings.push("Work state was not recognised. Choose it in the form — professional tax depends on it.");
  if (joiningBonusPaise === null && items.some((i) => /joining\s+bonus/i.test(i.label))) {
    warnings.push("Joining bonus line found but amount could not be read.");
  }

  return {
    employerName,
    employeeName,
    city,
    state: stateMatch?.code ?? null,
    stateRaw: stateMatch?.raw ?? null,
    annualCtcPaise,
    fixedAnnualPaise,
    variableAnnualPaise,
    variablePercentStatedBps,
    joiningBonusPaise,
    employerPfAnnualPaise,
    gratuityAnnualPaise,
    monthlyBasicPaise,
    monthlyHraPaise,
    monthlySpecialAllowancePaise: monthlySpecialPaise,
    monthlyOtherAllowances: monthlyOther,
    pfActualBasis,
    confidence,
    evidence,
    warnings,
  };
}
