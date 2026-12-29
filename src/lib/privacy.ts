/**
 * India-specific PII redaction applied before any document text reaches a text LLM.
 * Deterministic and testable; the original text never leaves the server.
 */

export interface RedactionResult {
  text: string;
  counts: Record<string, number>;
}

const TOKENS = {
  pan: "[PAN_REDACTED]",
  aadhaar: "[AADHAAR_REDACTED]",
  uan: "[UAN_REDACTED]",
  esi: "[ESI_NUMBER_REDACTED]",
  pf: "[PF_NUMBER_REDACTED]",
  bank: "[BANK_ACCOUNT_REDACTED]",
  ifsc: "[IFSC_REDACTED]",
  phone: "[PHONE_REDACTED]",
  email: "[EMAIL_REDACTED]",
  employeeId: "[EMPLOYEE_ID_REDACTED]",
  name: "[NAME_REDACTED]",
} as const;

type TokenKey = keyof typeof TOKENS;

function bump(counts: Record<string, number>, key: TokenKey): void {
  counts[key] = (counts[key] ?? 0) + 1;
}

export function redactPII(input: string): RedactionResult {
  let text = input;
  const counts: Record<string, number> = {};

  const replace = (key: TokenKey, pattern: RegExp): void => {
    text = text.replace(pattern, () => {
      bump(counts, key);
      return TOKENS[key];
    });
  };

  // Order matters: longest identifiers first so phone/account patterns cannot eat pieces.
  replace("pan", /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g);
  replace("ifsc", /\b[A-Z]{4}0[A-Z0-9]{6}\b/g);
  replace("email", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi);
  replace("uan", /\b(?:UAN|Universal Account Number)\s*[:\-]?\s*\d{12}\b/gi);
  replace("esi", /\b(?:ESI|ESIC)\s*(?:number|no\.?|ip\s*no\.?)?\s*[:\-]?\s*\d{10,17}\b/gi);
  replace("pf", /\b(?:PF|EPF)\s*(?:number|no\.?|account)?\s*[:\-]?\s*[A-Z0-9][A-Z0-9\/\-]{5,40}\b/gi);
  replace("bank", /\b(?:bank\s+)?(?:account|a\/c|acct)(?:\s*(?:number|no\.?))?\s*[:\-]?\s*\d{9,18}\b/gi);
  replace("aadhaar", /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g);
  replace("employeeId", /\b(?:employee|emp)\s*(?:id|code|no\.?|number)\s*[:\-]?\s*[A-Z0-9][A-Z0-9\/-]{2,20}\b/gi);
  replace("phone", /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g);
  replace("name", /\b(?:candidate|employee)\s+name\s*[:\-]\s*[A-Za-z][A-Za-z .'-]{1,60}/gi);
  replace("name", /\b(?:candidate|employee)\s*[:\-]\s*[A-Za-z][A-Za-z .'-]{1,60}(?=\s*(?:·|\||\n|$))/gi);
  replace("name", /\bDear\s+[A-Z][A-Za-z.'-]+(?:\s+[A-Z][A-Za-z.'-]+){0,3}\s*,/g);

  return { text, counts };
}

/** True when no redaction token appears in the text (used by tests on token-free input). */
export function containsRedactionToken(text: string): boolean {
  return /\[(?:PAN|AADHAAR|UAN|ESI_NUMBER|PF_NUMBER|BANK_ACCOUNT|IFSC|PHONE|EMAIL|EMPLOYEE_ID|NAME)_REDACTED\]/.test(text);
}
