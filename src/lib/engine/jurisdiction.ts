/**
 * India-only jurisdiction gate.
 * Refuses documents carrying a non-INR currency or non-Indian statutory markers instead of
 * mapping them onto Indian rules. The markers live in rules/non-indian-markers.ts (denylist).
 */

import { NON_INDIAN_PATTERNS } from "../rules/non-indian-markers";
import { JURISDICTION_MESSAGE } from "../rules/rule-pack";

export type JurisdictionReason = "NON_INDIAN_DOCUMENT";

export interface JurisdictionResult {
  allowed: boolean;
  reason?: JurisdictionReason;
  matched?: string[];
  message?: string;
}

function collectStrings(value: unknown, out: string[], depth: number): void {
  if (depth > 6 || value === null || value === undefined) return;
  if (typeof value === "string") {
    if (value.trim() !== "") out.push(value);
    return;
  }
  if (typeof value === "number" || typeof value === "boolean") return;
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out, depth + 1);
    return;
  }
  if (typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) collectStrings(v, out, depth + 1);
  }
}

/**
 * Check parsed document text and extracted/manual fields for non-Indian markers.
 * Allowed when nothing on the denylist matches; otherwise refused with the exact message.
 */
export function checkJurisdiction(text: string, fields?: unknown): JurisdictionResult {
  const parts: string[] = [];
  if (typeof text === "string" && text.trim() !== "") parts.push(text);
  collectStrings(fields, parts, 0);
  const haystack = parts.join("\n");

  const matched: string[] = [];
  for (const marker of NON_INDIAN_PATTERNS) {
    if (marker.pattern.test(haystack)) matched.push(marker.id);
  }

  if (matched.length > 0) {
    return {
      allowed: false,
      reason: "NON_INDIAN_DOCUMENT",
      matched,
      message: JURISDICTION_MESSAGE,
    };
  }
  return { allowed: true };
}

const INR_MARKERS = /^(?:₹|inr|rs\.?|rupees?)$/i;

/** True when a currency field is explicitly an Indian rupee form. Empty/undefined is not a mismatch. */
export function isIndianCurrencyLabel(currency: string | undefined | null): boolean {
  if (currency === undefined || currency === null) return true;
  const cleaned = currency.trim();
  if (cleaned === "") return true;
  return INR_MARKERS.test(cleaned);
}
