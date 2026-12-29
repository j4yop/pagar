/**
 * Shared text helpers for the deterministic field extractors.
 * Everything here is India/INR aware and works on any parsed document text;
 * nothing is tied to Pagar's synthetic samples.
 */

import type { Paise } from "../format";
import { INDIAN_STATES, type IndianStateCode } from "../rules/states";

export type FieldConfidence = "high" | "medium" | "low";

export interface ExtractedLineItem {
  label: string;
  amountPaise: Paise;
  /** Text after the amount on the same line (e.g. "16.4% of CTC", "Paid monthly"). */
  extra: string;
  line: string;
  lineIndex: number;
}

export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

export function getLines(text: string): string[] {
  return normalizeText(text)
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

/** Parse an Indian-grouped rupee token ("1,96,692.50") into integer paise without floats. */
export function tokenToPaise(token: string): Paise | null {
  const cleaned = token.replace(/,/g, "").trim();
  const match = cleaned.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return null;
  const whole = Number(match[1]);
  const frac = Number(((match[2] ?? "") + "00").slice(0, 2));
  if (!Number.isFinite(whole)) return null;
  return whole * 100 + frac;
}

/** First ₹/Rs./INR amount on a line, as integer paise. */
export function parseAmount(text: string): Paise | null {
  const m = text.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
  if (!m) return null;
  return tokenToPaise(m[1]);
}

export interface LineAmount {
  amountPaise: Paise;
  index: number;
  length: number;
}

/**
 * Amount on a line. Currency-marked amounts are preferred; a bare trailing table cell
 * such as "18,000.00" or "25000.00" is also accepted so DOCX/table text without ₹ works.
 */
export function matchLineAmount(line: string): LineAmount | null {
  const marked = line.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
  if (marked && marked.index !== undefined) {
    const amountPaise = tokenToPaise(marked[1]);
    if (amountPaise !== null) return { amountPaise, index: marked.index, length: marked[0].length };
  }
  const bare = line.match(/(?:^|\s)([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]+\.[0-9]{2})\s*(?:dr|cr)?$/i);
  if (bare && bare.index !== undefined) {
    const amountPaise = tokenToPaise(bare[1]);
    if (amountPaise !== null) {
      const offset = bare[0].startsWith(bare[1]) ? 0 : 1;
      return { amountPaise, index: bare.index + offset, length: bare[1].length };
    }
  }
  return null;
}

/** All ₹/Rs./INR amounts on a line, as integer paise, in order of appearance. */
export function parseAllAmounts(text: string): Paise[] {
  const re = /(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi;
  const out: Paise[] = [];
  for (const m of text.matchAll(re)) {
    const p = tokenToPaise(m[1]);
    if (p !== null) out.push(p);
  }
  return out;
}

/** Rupee float/number from the LLM → integer paise, rounded to the nearest paisa. */
export function rupeesNumberToPaise(rupees: number): Paise {
  return Math.round(rupees * 100);
}

export function cleanLabel(raw: string): string {
  return raw
    .replace(/^[\s|•·*\-–—]+/, "")
    .replace(/^\d+(?:\.\d+)*[.)]?\s+/, "")
    .replace(/[\s|:–—-]+$/, "")
    .replace(/\s+(?:is|of|are|as|equals?)$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract label → amount pairs from every line carrying a rupee amount. */
export function extractLineItems(text: string): ExtractedLineItem[] {
  const lines = getLines(text);
  const items: ExtractedLineItem[] = [];
  lines.forEach((line, lineIndex) => {
    const match = matchLineAmount(line);
    if (!match) return;
    const label = cleanLabel(line.slice(0, match.index));
    const extra = line.slice(match.index + match.length).trim();
    if (label.length < 2 || !/[a-z]/i.test(label)) return;
    items.push({ label, amountPaise: match.amountPaise, extra, line, lineIndex });
  });
  return items;
}

const MONTH_NUMBERS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const MONTH_WORD = "(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)";

export interface MonthMatch {
  month: string;
  raw: string;
}

function monthFromLine(line: string): MonthMatch | null {
  const iso = line.match(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])\b/);
  if (iso) {
    const month = `${iso[1]}-${iso[2].padStart(2, "0")}`;
    return { month, raw: iso[0] };
  }
  const dmy = line.match(/\b(0?[1-9]|1[0-2])[-/.](20\d{2})\b/);
  if (dmy) {
    const month = `${dmy[2]}-${dmy[1].padStart(2, "0")}`;
    return { month, raw: dmy[0] };
  }
  const named = line.match(new RegExp(`\\b${MONTH_WORD}\\.?[\\s,\\-/]+(20\\d{2})\\b`, "i"));
  if (named) {
    const num = MONTH_NUMBERS[named[1].toLowerCase()];
    if (num) return { month: `${named[2]}-${String(num).padStart(2, "0")}`, raw: named[0] };
  }
  return null;
}

/**
 * Find the pay month. Month-name + year dates are preferred when the line (or the line
 * immediately before it) carries a pay-period cue such as "payslip for the month of".
 */
export function extractMonth(text: string): MonthMatch | null {
  const lines = getLines(text);
  const cue = /\b(month|period|payslip|pay\s*slip|salary\s*slip|for the month|pay\s*date|salary\s*for)\b/i;
  let best: { match: MonthMatch; score: number; index: number } | null = null;
  lines.forEach((line, index) => {
    const match = monthFromLine(line);
    if (!match) return;
    let score = 0;
    if (cue.test(line)) score += 2;
    if (index > 0 && cue.test(lines[index - 1])) score += 3;
    if (/\b(joined|date of joining|dob|date of birth|issued|offer date|letter date)\b/i.test(line)) score -= 3;
    if (!best || score > best.score) best = { match, score, index };
  });
  return best ? (best as { match: MonthMatch }).match : null;
}

const STATE_ALIASES: Record<string, IndianStateCode> = {
  orissa: "OD",
  pondicherry: "PY",
  uttaranchal: "UK",
  "jammu & kashmir": "JK",
  "jammu and kashmir": "JK",
  "dadra & nagar haveli": "DH",
  "dadra and nagar haveli and daman and diu": "DH",
  "andaman & nicobar islands": "AN",
  "andaman and nicobar islands": "AN",
  delhi: "DL",
  "new delhi": "DL",
  ncr: "DL",
};

const CITY_TO_STATE: Record<string, IndianStateCode> = {
  bengaluru: "KA",
  bangalore: "KA",
  mysuru: "KA",
  mysore: "KA",
  mumbai: "MH",
  pune: "MH",
  nagpur: "MH",
  thane: "MH",
  nashik: "MH",
  chennai: "TN",
  coimbatore: "TN",
  madurai: "TN",
  hyderabad: "TS",
  secunderabad: "TS",
  kolkata: "WB",
  howrah: "WB",
  gurugram: "HR",
  gurgaon: "HR",
  faridabad: "HR",
  noida: "UP",
  "greater noida": "UP",
  ghaziabad: "UP",
  lucknow: "UP",
  kanpur: "UP",
  ahmedabad: "GJ",
  surat: "GJ",
  vadodara: "GJ",
  gandhinagar: "GJ",
  jaipur: "RJ",
  jodhpur: "RJ",
  kochi: "KL",
  cochin: "KL",
  thiruvananthapuram: "KL",
  chandigarh: "CH",
  indore: "MP",
  bhopal: "MP",
  patna: "BR",
  bhubaneswar: "OD",
  guwahati: "AS",
  dehradun: "UK",
  visakhapatnam: "AP",
  vijayawada: "AP",
  raipur: "CG",
  ranchi: "JH",
  jamshedpur: "JH",
  goa: "GA",
  panaji: "GA",
  shimla: "HP",
  srinagar: "JK",
  jammu: "JK",
  amritsar: "PB",
  ludhiana: "PB",
  agartala: "TR",
  shillong: "ML",
  imphal: "MN",
  aizawl: "MZ",
  kohima: "NL",
  gangtok: "SK",
  itanagar: "AR",
  dispur: "AS",
  nellore: "AP",
  warangal: "TS",
  salem: "TN",
  tiruchirappalli: "TN",
  trichy: "TN",
  aurangabad: "MH",
  kolhapur: "MH",
};

interface PlaceEntry {
  phrase: string;
  code: IndianStateCode;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const PLACE_INDEX: PlaceEntry[] = (() => {
  const entries: PlaceEntry[] = [];
  for (const state of INDIAN_STATES) {
    entries.push({ phrase: state.name.toLowerCase(), code: state.code as IndianStateCode });
    // Common short names.
    if (state.name === "Odisha") entries.push({ phrase: "orissa", code: "OD" });
    if (state.name === "Uttarakhand") entries.push({ phrase: "uttaranchal", code: "UK" });
    if (state.name === "Puducherry") entries.push({ phrase: "pondicherry", code: "PY" });
  }
  for (const [phrase, code] of Object.entries(STATE_ALIASES)) entries.push({ phrase, code });
  for (const [phrase, code] of Object.entries(CITY_TO_STATE)) entries.push({ phrase, code });
  // Longer phrases first so "new delhi" wins over "delhi", "andhra pradesh" over "andhra".
  return entries.sort((a, b) => b.phrase.length - a.phrase.length);
})();

function findPlaceIn(segment: string): { code: IndianStateCode; raw: string } | null {
  const lower = segment.toLowerCase();
  for (const entry of PLACE_INDEX) {
    const re = new RegExp(`(?:^|[^a-z])${escapeRegExp(entry.phrase)}(?:[^a-z]|$)`, "i");
    const m = lower.match(re);
    if (m) {
      const raw = segment.slice(m.index ?? 0, (m.index ?? 0) + m[0].length).replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, "");
      return { code: entry.code, raw };
    }
  }
  return null;
}

export interface StateMatch {
  code: IndianStateCode;
  raw: string;
}

/** Find the Indian state/UT from location-like lines, then anywhere in the text. */
export function extractState(text: string): StateMatch | null {
  const lines = getLines(text);
  const locationCue = /\b(location|work location|based (?:at|in)|place of posting|state|office|posted at|headquarters?)\b/i;
  for (const line of lines) {
    if (!locationCue.test(line)) continue;
    const found = findPlaceIn(line);
    if (found) return found;
  }
  return findPlaceIn(getLines(text).join("\n"));
}

const COMPANY_SUFFIX =
  /\b(pvt\.?|private|ltd\.?|limited|llp|inc\.?|incorporated|corp\.?|corporation|co\.?|company|industries|technologies|technology|solutions|services|systems|labs|enterprises|consulting|analytics|software|infotech|global|group|bank|finance|fintech|retail|healthcare|pharma|media|studios|foods|motors|textiles|chemicals|engineering|constructions?|infra(?:structure)?|associates|partners|ventures|holdings)\b/i;

/** Pick the employer/company name from a prominent line carrying a company suffix. */
export function extractCompanyName(text: string): string | null {
  for (const line of getLines(text)) {
    if (line.length > 90 || line.split(" ").length > 10) continue;
    if (parseAmount(line) !== null) continue;
    if (/^SAMPLE\s*[—–-]|not a real person|synthetic document|synth(?:etic)? sample/i.test(line)) continue;
    if (/\b(employee|offer|letter|candidate|payslip|salary slip|synthetic registered|authorised signatory)\b/i.test(line)) {
      continue;
    }
    if (COMPANY_SUFFIX.test(line) && /[a-z]{3,}/i.test(line)) {
      return line.replace(/[|•·]+/g, " ").replace(/\s+/g, " ").trim();
    }
  }
  return null;
}

/** Convert a percentage string ("16.4") into basis points (1640). */
export function percentToBps(value: string | number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Math.round(n * 100);
}

export function extractSummary(text: string, needle: RegExp): string | null {
  for (const line of getLines(text)) {
    if (needle.test(line) && line.length <= 180) return line;
  }
  return null;
}
