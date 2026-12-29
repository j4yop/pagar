import { describe, expect, it } from "vitest";
import {
  assertPaise,
  basisPointsOf,
  formatINR,
  formatINRRange,
  formatPercentBps,
  parseINR,
  pctOfPaise,
  roundHalfUp,
  rupeesToPaise,
  statutoryTolerance,
  sumPaise,
  withinNetTolerance,
  withinStatutoryTolerance,
} from "../src/lib/format";

describe("integer paise money helpers (India-only)", () => {
  it("formats INR with Indian digit grouping", () => {
    expect(formatINR(10_000_000)).toBe("₹1,00,000");
    expect(formatINR(120_000_000)).toBe("₹12,00,000");
    expect(formatINR(100_000_000)).toBe("₹10,00,000");
    expect(formatINR(10_000_000)).not.toBe("₹100,000");
    expect(formatINR(0)).toBe("₹0");
  });

  it("shows paise only when asked", () => {
    expect(formatINR(403_846, { showPaise: true })).toBe("₹4,038.46");
    expect(formatINR(403_846, { decimals: 0 })).toBe("₹4,038");
    expect(formatINR(403_846)).toBe("₹4,038");
  });

  it("formats an exact range, collapsing equal values", () => {
    expect(formatINRRange(360_000, 420_000)).toBe("₹3,600–₹4,200");
    expect(formatINRRange(20_000, 20_000)).toBe("₹200");
  });

  it("parses Indian money strings into paise", () => {
    expect(parseINR("₹1,25,000.50")).toBe(12_500_050);
    expect(parseINR("Rs. 25000")).toBe(2_500_000);
    expect(parseINR("INR 50,000")).toBe(5_000_000);
    expect(parseINR("₹1,25,000.5")).toBe(12_500_050);
  });

  it("rejects non-INR or malformed money strings", () => {
    expect(() => parseINR("USD 5,000")).toThrow();
    expect(() => parseINR("12,34,567.999")).toThrow();
    expect(() => parseINR("-500")).toThrow();
    expect(() => parseINR("fifty thousand")).toThrow();
  });

  it("converts rupees to paise without float drift", () => {
    expect(rupeesToPaise(1250.5)).toBe(125_050);
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
    expect(() => rupeesToPaise(-1)).toThrow();
  });

  it("rejects fractional paise", () => {
    expect(() => assertPaise(10.5)).toThrow();
    expect(() => assertPaise(10)).not.toThrow();
  });

  it("rounds rational values half-up", () => {
    expect(roundHalfUp(1, 2)).toBe(1);
    expect(roundHalfUp(3, 2)).toBe(2);
    expect(roundHalfUp(5, 2)).toBe(3);
    expect(roundHalfUp(2, 3)).toBe(1);
    expect(roundHalfUp(1, 3)).toBe(0);
  });

  it("computes percentages in basis points on paise", () => {
    expect(pctOfPaise(2_500_000, 1200)).toBe(300_000);
    expect(pctOfPaise(1_800_000, 1200)).toBe(216_000);
    expect(pctOfPaise(6_000_000, 1200)).toBe(720_000);
    expect(pctOfPaise(10_000, 75)).toBe(75);
    expect(pctOfPaise(2_100_000, 75)).toBe(15_750);
    expect(basisPointsOf(19_669_200, 120_000_000)).toBe(1639);
    expect(basisPointsOf(3_000_000, 7_500_000)).toBe(4000);
    expect(basisPointsOf(100, 0)).toBe(0);
    expect(formatPercentBps(4000)).toBe("40.00%");
    expect(formatPercentBps(1640)).toBe("16.40%");
  });

  it("uses min(₹2, 1%) statutory tolerance and exact ₹1 net tolerance", () => {
    expect(statutoryTolerance(300_000)).toBe(200);
    expect(statutoryTolerance(20_000)).toBe(200);
    expect(statutoryTolerance(10_000)).toBe(100);
    expect(withinStatutoryTolerance(300_200, 300_000)).toBe(true);
    expect(withinStatutoryTolerance(300_201, 300_000)).toBe(false);
    expect(withinStatutoryTolerance(10_100, 10_000)).toBe(true);
    expect(withinStatutoryTolerance(10_101, 10_000)).toBe(false);
    expect(withinNetTolerance(4_764_000 + 100, 4_764_000)).toBe(true);
    expect(withinNetTolerance(4_764_000 + 101, 4_764_000)).toBe(false);
  });

  it("sums integer paise safely", () => {
    expect(sumPaise([1, 2, 3])).toBe(6);
    expect(() => sumPaise([1, 2.5])).toThrow();
  });
});
