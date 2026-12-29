/**
 * Denylist only — used exclusively by the jurisdiction gate to refuse non-Indian payroll
 * documents. These markers are never used as rule inputs, fixtures, fallbacks or examples
 * of supported documents. Pagar has no non-Indian rules, currencies or state packs.
 */

export const US_STATE_NAMES = [
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",
  "District of Columbia",
] as const;

const US_STATES_PATTERN = new RegExp(`\\b(?:${US_STATE_NAMES.join("|")})\\b`, "i");

export interface NonIndianMarker {
  id: string;
  pattern: RegExp;
}

export const NON_INDIAN_PATTERNS: readonly NonIndianMarker[] = [
  { id: "dollar_currency", pattern: /\$/ },
  { id: "usd_code", pattern: /\bUSD\b/i },
  { id: "us_dollar_words", pattern: /\bU\.?S\.?\s*dollars?\b/i },
  { id: "united_states", pattern: /\bUnited States(?: of America)?\b|\bU\.S\.A\.?\b|\bUSA\b|\bU\.S\./i },
  { id: "us_abbrev", pattern: /\bUS\b/ },
  { id: "ssn", pattern: /\bSSN\b|Social Security Number/i },
  { id: "w2", pattern: /\bW[- ]?2\b/ },
  { id: "401k", pattern: /\b401\s?\(?k\)?\b/i },
  { id: "fica", pattern: /\bFICA\b/i },
  { id: "irs", pattern: /\bIRS\b/ },
  { id: "medicare", pattern: /\bMedicare\b/i },
  { id: "us_state_income_tax", pattern: /\bstate income tax\b/i },
  { id: "us_state_name", pattern: US_STATES_PATTERN },
];
