/** Indian states and Union Territories only — 28 states + 8 UTs. */

export const INDIAN_STATES = [
  { code: "AP", name: "Andhra Pradesh", type: "state" },
  { code: "AR", name: "Arunachal Pradesh", type: "state" },
  { code: "AS", name: "Assam", type: "state" },
  { code: "BR", name: "Bihar", type: "state" },
  { code: "CG", name: "Chhattisgarh", type: "state" },
  { code: "GA", name: "Goa", type: "state" },
  { code: "GJ", name: "Gujarat", type: "state" },
  { code: "HR", name: "Haryana", type: "state" },
  { code: "HP", name: "Himachal Pradesh", type: "state" },
  { code: "JH", name: "Jharkhand", type: "state" },
  { code: "KA", name: "Karnataka", type: "state" },
  { code: "KL", name: "Kerala", type: "state" },
  { code: "MP", name: "Madhya Pradesh", type: "state" },
  { code: "MH", name: "Maharashtra", type: "state" },
  { code: "MN", name: "Manipur", type: "state" },
  { code: "ML", name: "Meghalaya", type: "state" },
  { code: "MZ", name: "Mizoram", type: "state" },
  { code: "NL", name: "Nagaland", type: "state" },
  { code: "OD", name: "Odisha", type: "state" },
  { code: "PB", name: "Punjab", type: "state" },
  { code: "RJ", name: "Rajasthan", type: "state" },
  { code: "SK", name: "Sikkim", type: "state" },
  { code: "TN", name: "Tamil Nadu", type: "state" },
  { code: "TS", name: "Telangana", type: "state" },
  { code: "TR", name: "Tripura", type: "state" },
  { code: "UP", name: "Uttar Pradesh", type: "state" },
  { code: "UK", name: "Uttarakhand", type: "state" },
  { code: "WB", name: "West Bengal", type: "state" },
  { code: "AN", name: "Andaman and Nicobar Islands", type: "union_territory" },
  { code: "CH", name: "Chandigarh", type: "union_territory" },
  { code: "DH", name: "Dadra and Nagar Haveli and Daman and Diu", type: "union_territory" },
  { code: "DL", name: "Delhi", type: "union_territory" },
  { code: "JK", name: "Jammu and Kashmir", type: "union_territory" },
  { code: "LA", name: "Ladakh", type: "union_territory" },
  { code: "LD", name: "Lakshadweep", type: "union_territory" },
  { code: "PY", name: "Puducherry", type: "union_territory" },
] as const;

export type IndianStateCode = (typeof INDIAN_STATES)[number]["code"];
export type StateSelection = IndianStateCode | "OTHER";

export const INDIAN_STATE_CODES = INDIAN_STATES.map((s) => s.code) as IndianStateCode[];

export function isIndianStateCode(code: string): code is IndianStateCode {
  return (INDIAN_STATE_CODES as string[]).includes(code);
}

export function getStateName(code: StateSelection | string): string {
  if (code === "OTHER") return "Other / not sure";
  const found = INDIAN_STATES.find((s) => s.code === code);
  return found ? found.name : "Unknown state";
}

export const STATE_OPTIONS: { code: StateSelection; name: string }[] = [
  ...INDIAN_STATES.map((s) => ({ code: s.code as StateSelection, name: s.name })),
  { code: "OTHER", name: "Other / not sure" },
];
