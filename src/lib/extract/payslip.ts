/**
 * Deterministic payslip field extractor.
 * Reads parsed document text (from Sarvam Document AI or the local PDF text layer) and
 * returns editable values plus per-field confidence. It never guesses silently: missing
 * lines are returned as 0 / null with "low" confidence and flagged as warnings.
 */

import type { Paise } from "../format";
import {
  extractCompanyName,
  extractMonth,
  extractState,
  getLines,
  parseAmount,
  type FieldConfidence,
} from "./fields";

export interface PayslipExtractedItem {
  label: string;
  amountPaise: Paise;
}

export interface PayslipExtraction {
  month: string | null;
  monthRaw: string | null;
  state: string | null;
  stateRaw: string | null;
  employerName: string | null;
  employeeName: string | null;
  grossPaise: number | null;
  earnings: PayslipExtractedItem[];
  pfEmployeePaise: number;
  pfEmployerPaise: number;
  esiEmployeePaise: number;
  esiEmployerPaise: number;
  ptPaise: number;
  tdsPaise: number;
  gratuityDeductedPaise: number;
  otherDeductions: PayslipExtractedItem[];
  netPaidPaise: number | null;
  confidence: Record<string, FieldConfidence>;
  warnings: string[];
}

type Section = "preamble" | "earnings" | "deductions" | "employer";

const NET_RE = /\bnet\s*(?:pay|salary|amount|payable|credit|earnings|remuneration)\b|\btake[\s-]?home\b/i;
const GROSS_RE = /\bgross\s*(?:earnings?|pay|salary|total|emoluments?|wages?)\b|\btotal\s*earnings?\b/i;
const TOTAL_DEDUCTIONS_RE = /\btotal\s*deductions?\b|\bdeductions?\s*total\b/i;
const EMPLOYER_PF_RE = /\bemployer\b.*\b(pf|provident|epf|pension)\b|\b(pf|provident|epf)\b.*\bemployer\b/i;
const EMPLOYER_ESI_RE = /\bemployer\b.*\b(esi|state insurance)\b|\b(esi|state insurance)\b.*\bemployer\b/i;
const PF_EMPLOYEE_RE = /\bprovident\b|\bepf\b|\bpf\b|\bp\.\s*f\.?\b/i;
const ESI_EMPLOYEE_RE = /\besi\b|\bstate insurance\b/i;
const PT_RE = /\bprofessional\s*tax\b|\bp\.?\s*tax\b|\bpt\b/i;
const TDS_RE = /\btds\b|\bincome[\s-]?tax\b|\btax\s*deducted\b/i;
const GRATUITY_RE = /\bgratuity\b/i;
const IDENTITY_RE =
  /\b(employee\s*id|emp\s*id|emp\s*code|uan|pan|aadhaar|designation|department|date\s*of\s*joining|joining\s*date|paid\s*days|bank\s*account|ifsc|pf\s*number|pf\s*no|esi\s*number|esi\s*no)\b/i;
const EARNING_HINT_RE = /\b(basic|salary|allowance|hra|house\s*rent|stipend|wage|bonus|incentive|arrear|dearness|\bda\b|conveyance|special)\b/i;

function cleanItemLabel(raw: string): string {
  return raw
    .replace(/^[\s|•·*\-–—]+/, "")
    .replace(/[\s|:–—-]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function findEmployeeName(lines: string[]): string | null {
  for (const line of lines) {
    if (parseAmount(line) !== null) continue;
    const withPrefix = line.match(/^(?:employee|emp)\s*(?:name)?\s*[:\-]?\s+(.+)$/i);
    if (withPrefix) {
      const value = withPrefix[1].trim();
      if (/^(?:id|code|no\.?|number)\b/i.test(value)) continue;
      if (IDENTITY_RE.test(line) && !/name/i.test(line)) continue;
      if (value.length >= 2 && value.length <= 70) return value.replace(/[|•·]+/g, " ").replace(/\s+/g, " ").trim();
    }
    const nameOnly = line.match(/^name\s*[:\-]\s*(.+)$/i);
    if (nameOnly) {
      const value = nameOnly[1].trim();
      if (value.length >= 2 && value.length <= 70) return value;
    }
  }
  return null;
}

export function extractPayslip(rawText: string): PayslipExtraction {
  const lines = getLines(rawText);
  const warnings: string[] = [];
  const confidence: Record<string, FieldConfidence> = {};

  const monthMatch = extractMonth(rawText);
  const stateMatch = extractState(rawText);
  const employerName = extractCompanyName(rawText);
  const employeeName = findEmployeeName(lines);

  confidence.month = monthMatch ? "high" : "low";
  confidence.state = stateMatch ? "high" : "low";
  confidence.employerName = employerName ? "high" : "low";
  confidence.employeeName = employeeName ? "medium" : "low";

  const earnings: PayslipExtractedItem[] = [];
  const otherDeductions: PayslipExtractedItem[] = [];
  let grossPaise: number | null = null;
  let totalDeductionsPaise: number | null = null;
  let netPaidPaise: number | null = null;
  let netDerived = false;
  let pfEmployeePaise = 0;
  let pfEmployerPaise = 0;
  let esiEmployeePaise = 0;
  let esiEmployerPaise = 0;
  let ptPaise = 0;
  let tdsPaise = 0;
  let gratuityDeductedPaise = 0;
  const found = new Set<string>();

  let section: Section = "preamble";

  const addDeduction = (label: string, amountPaise: number, force = false) => {
    if (EMPLOYER_PF_RE.test(label)) {
      pfEmployerPaise = amountPaise;
      found.add("pfEmployerPaise");
      return;
    }
    if (EMPLOYER_ESI_RE.test(label)) {
      esiEmployerPaise = amountPaise;
      found.add("esiEmployerPaise");
      return;
    }
    if (GRATUITY_RE.test(label) && !TDS_RE.test(label)) {
      gratuityDeductedPaise = amountPaise;
      found.add("gratuityDeductedPaise");
      return;
    }
    if (PF_EMPLOYEE_RE.test(label) && !/\besi\b/i.test(label)) {
      if (!found.has("pfEmployeePaise") || force) {
        pfEmployeePaise = amountPaise;
        found.add("pfEmployeePaise");
      } else {
        otherDeductions.push({ label, amountPaise });
      }
      return;
    }
    if (ESI_EMPLOYEE_RE.test(label) && !/provident/i.test(label)) {
      if (!found.has("esiEmployeePaise") || force) {
        esiEmployeePaise = amountPaise;
        found.add("esiEmployeePaise");
      } else {
        otherDeductions.push({ label, amountPaise });
      }
      return;
    }
    if (PT_RE.test(label)) {
      if (!found.has("ptPaise") || force) {
        ptPaise = amountPaise;
        found.add("ptPaise");
      } else {
        otherDeductions.push({ label, amountPaise });
      }
      return;
    }
    if (TDS_RE.test(label)) {
      if (!found.has("tdsPaise") || force) {
        tdsPaise = amountPaise;
        found.add("tdsPaise");
      } else {
        otherDeductions.push({ label, amountPaise });
      }
      return;
    }
    otherDeductions.push({ label, amountPaise });
  };

  for (const line of lines) {
    const amountMatch = line.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
    const amountPaise = parseAmount(line);
    const beforeAmount = amountMatch && amountMatch.index !== undefined ? line.slice(0, amountMatch.index) : line;
    const label = cleanItemLabel(beforeAmount);

    if (amountPaise === null) {
      if (/\bemployer\b.*\b(contribution|contributions)\b|not\s+deducted\s+from\s+your\s+salary/i.test(line)) {
        section = "employer";
        continue;
      }
      const isEarningsHeader = /\bearnings?\b/i.test(line) && !/\bdeductions?\b/i.test(line);
      const isDeductionsHeader = /\bdeductions?\b/i.test(line) && !/\bearnings?\b/i.test(line);
      if (isEarningsHeader) {
        section = "earnings";
        continue;
      }
      if (isDeductionsHeader) {
        section = "deductions";
        continue;
      }
      if (NET_RE.test(line) && /\b(net|take[\s-]?home)\b/i.test(line)) {
        section = "employer";
      }
      continue;
    }

    if (NET_RE.test(beforeAmount) && !/employer/i.test(line)) {
      netPaidPaise = amountPaise;
      found.add("netPaidPaise");
      section = "employer";
      continue;
    }
    if (TOTAL_DEDUCTIONS_RE.test(beforeAmount)) {
      totalDeductionsPaise = amountPaise;
      continue;
    }
    if (GROSS_RE.test(beforeAmount)) {
      grossPaise = amountPaise;
      found.add("grossPaise");
      continue;
    }
    if (/^total\b/i.test(label) && /earnings?|salary|wages?/i.test(label)) {
      grossPaise = amountPaise;
      found.add("grossPaise");
      continue;
    }

    const employerLike =
      section === "employer" ||
      EMPLOYER_PF_RE.test(label) ||
      EMPLOYER_ESI_RE.test(label) ||
      /\bemployer\s+contribution\b/i.test(label) ||
      (GRATUITY_RE.test(label) && section !== "deductions");
    if (employerLike) {
      if (EMPLOYER_PF_RE.test(label)) {
        pfEmployerPaise = amountPaise;
        found.add("pfEmployerPaise");
      } else if (EMPLOYER_ESI_RE.test(label)) {
        esiEmployerPaise = amountPaise;
        found.add("esiEmployerPaise");
      }
      continue;
    }

    if (section === "earnings") {
      if (label.length >= 2) earnings.push({ label, amountPaise });
      continue;
    }
    if (section === "deductions") {
      addDeduction(label, amountPaise);
      continue;
    }

    // Header-less fallback: classify by keyword when no section header was seen.
    if (IDENTITY_RE.test(label)) continue;
    const looksLikeDeduction =
      PF_EMPLOYEE_RE.test(label) || ESI_EMPLOYEE_RE.test(label) || PT_RE.test(label) || TDS_RE.test(label);
    if (looksLikeDeduction) {
      addDeduction(label, amountPaise);
    } else if (EARNING_HINT_RE.test(label) && !/\b(total|gross|net)\b/i.test(label)) {
      earnings.push({ label, amountPaise });
    }
  }

  if (netPaidPaise === null && grossPaise !== null && totalDeductionsPaise !== null) {
    netPaidPaise = grossPaise - totalDeductionsPaise;
    netDerived = true;
    warnings.push("Net pay was not printed as a line item; derived from gross minus total deductions.");
  }
  if (earnings.length === 0) warnings.push("No earning lines were recognised. Add them in the form.");
  if (grossPaise === null) {
    if (earnings.length > 0) {
      grossPaise = earnings.reduce((sum, item) => sum + item.amountPaise, 0);
      warnings.push("Gross earnings were not printed; summed from earning lines.");
    }
  }
  if (netPaidPaise === null) warnings.push("Net pay was not recognised. Enter the bank credit amount.");
  if (netDerived) confidence.netPaidPaise = "medium";
  else confidence.netPaidPaise = netPaidPaise !== null ? "high" : "low";
  confidence.grossPaise = grossPaise !== null ? (found.has("grossPaise") ? "high" : "medium") : "low";
  confidence.earnings = earnings.length > 0 ? "high" : "low";
  for (const key of ["pfEmployeePaise", "pfEmployerPaise", "esiEmployeePaise", "esiEmployerPaise", "ptPaise", "tdsPaise"]) {
    if (!found.has(key)) confidence[key] = "low";
    else if (key === "pfEmployerPaise" || key === "esiEmployerPaise") confidence[key] = "high";
    else confidence[key] = "high";
  }
  confidence.otherDeductions = otherDeductions.length > 0 ? "high" : "low";

  if (!monthMatch) warnings.push("Pay month was not recognised. Choose it in the form.");
  if (!stateMatch) warnings.push("State was not recognised. Choose the state of employment — PT and ESI depend on it.");

  return {
    month: monthMatch?.month ?? null,
    monthRaw: monthMatch?.raw ?? null,
    state: stateMatch?.code ?? null,
    stateRaw: stateMatch?.raw ?? null,
    employerName,
    employeeName,
    grossPaise,
    earnings,
    pfEmployeePaise,
    pfEmployerPaise,
    esiEmployeePaise,
    esiEmployerPaise,
    ptPaise,
    tdsPaise,
    gratuityDeductedPaise,
    otherDeductions,
    netPaidPaise,
    confidence,
    warnings,
  };
}
