/**
 * Money helpers — India-only.
 * Every amount is stored as an integer number of paise. Floats are never used for money.
 */

export type Paise = number;

export const PAISE_PER_RUPEE = 100;
export const BPS = 10_000;

export function assertPaise(value: number, label = "amount"): asserts value is Paise {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${label} must be an integer number of paise, got ${value}`);
  }
}

/** Convert rupees (number, up to 2 decimals) to integer paise. */
export function rupeesToPaise(rupees: number): Paise {
  if (!Number.isFinite(rupees) || rupees < 0) {
    throw new Error(`Invalid rupee amount: ${rupees}`);
  }
  return Math.round((rupees + Number.EPSILON) * PAISE_PER_RUPEE);
}

/** Parse an Indian money string like "₹1,25,000.50", "Rs. 25000", "INR 50000" into paise. */
export function parseINR(input: string): Paise {
  const cleaned = input
    .trim()
    .replace(/^(₹|rs\.?|inr)\s*/i, "")
    .replace(/,/g, "")
    .trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`Cannot parse INR amount: ${input}`);
  }
  const [whole, fraction = ""] = cleaned.split(".");
  const paise = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  assertPaise(paise, "parsed amount");
  return paise;
}

/**
 * Format integer paise as INR with Indian digit grouping (en-IN).
 * Default rounds to whole rupees: 10000000 paise → "₹1,00,000".
 * Use decimals: 2 or showPaise: true for exact paise: 403846 → "₹4,038.46".
 */
export function formatINR(
  paise: Paise,
  options: { decimals?: 0 | 2; showPaise?: boolean } = {},
): string {
  assertPaise(paise);
  const decimals = options.decimals ?? (options.showPaise ? 2 : 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(paise / PAISE_PER_RUPEE);
}

/** Format an exact range; equal values render once. */
export function formatINRRange(minPaise: Paise, maxPaise: Paise): string {
  assertPaise(minPaise, "min");
  assertPaise(maxPaise, "max");
  if (minPaise === maxPaise) return formatINR(minPaise);
  return `${formatINR(minPaise)}–${formatINR(maxPaise)}`;
}

/** Round a non-negative rational numerator/denominator half-up to an integer. */
export function roundHalfUp(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || denominator <= 0) {
    throw new Error(`Invalid rational: ${numerator}/${denominator}`);
  }
  const sign = numerator < 0 ? -1 : 1;
  const n = Math.abs(numerator);
  return sign * Math.floor((2 * n + denominator) / (2 * denominator));
}

/** (paise × bps) / 10,000 rounded half-up. 12% = 1,200 bps, 0.75% = 75 bps. */
export function pctOfPaise(paise: Paise, bps: number): Paise {
  assertPaise(paise);
  return roundHalfUp(paise * bps, BPS);
}

/** Part as basis points of total, rounded half-up. */
export function basisPointsOf(part: Paise, total: Paise): number {
  assertPaise(part, "part");
  assertPaise(total, "total");
  if (total === 0) return 0;
  return roundHalfUp(part * BPS, total);
}

/** Format basis points as a percentage string: 3639 → "36.39%", 1640 → "16.40%". */
export function formatPercentBps(bps: number, decimals = 2): string {
  return `${(bps / 100).toFixed(decimals)}%`;
}

/**
 * Statutory rounding tolerance: ±₹2 or 1% of expected, whichever is lower.
 * Net-pay arithmetic uses a flat ₹1 tolerance instead.
 */
export function statutoryTolerance(expectedPaise: Paise): Paise {
  assertPaise(expectedPaise, "expected");
  return Math.min(200, Math.round(expectedPaise * 0.01));
}

export function withinStatutoryTolerance(actualPaise: Paise, expectedPaise: Paise): boolean {
  return Math.abs(actualPaise - expectedPaise) <= statutoryTolerance(expectedPaise);
}

export function withinNetTolerance(actualPaise: Paise, expectedPaise: Paise): boolean {
  return Math.abs(actualPaise - expectedPaise) <= 100;
}

/** Sum integer paise safely. */
export function sumPaise(values: Paise[]): Paise {
  let total = 0;
  for (const value of values) {
    assertPaise(value);
    total += value;
  }
  assertPaise(total, "sum");
  return total;
}
