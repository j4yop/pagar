import { describe, expect, it } from "vitest";
import { auditPt, estimateAnnualPt, STATE_COUNT } from "../src/lib/engine/pt";
import { INDIAN_STATES } from "../src/lib/rules/states";

describe("Professional tax — verified Indian state packs", () => {
  it("counts 28 Indian states and 8 Union Territories", () => {
    expect(STATE_COUNT).toBe(36);
    expect(INDIAN_STATES.filter((s) => s.type === "state")).toHaveLength(28);
    expect(INDIAN_STATES.filter((s) => s.type === "union_territory")).toHaveLength(8);
  });

  describe("Karnataka", () => {
    it("charges ₹200/month at ₹25,000 and above", () => {
      const [f] = auditPt({ state: "KA", month: "2026-11", grossPaise: 5_000_000, ptPaise: 20_000 });
      expect(f.severity).toBe("ok");
      expect(f.result).toBe("PT ₹200 matches the expected ₹200");
    });

    it("charges nil below ₹25,000", () => {
      const [ok] = auditPt({ state: "KA", month: "2026-11", grossPaise: 2_499_900, ptPaise: 0 });
      expect(ok.severity).toBe("ok");
      const [err] = auditPt({ state: "KA", month: "2026-11", grossPaise: 2_499_900, ptPaise: 20_000 });
      expect(err.severity).toBe("error");
      expect(err.amountPaise).toBe(20_000);
    });

    it("charges ₹300 in February", () => {
      const [ok] = auditPt({ state: "KA", month: "2026-02", grossPaise: 3_000_000, ptPaise: 30_000 });
      expect(ok.severity).toBe("ok");
      const [short] = auditPt({ state: "KA", month: "2026-02", grossPaise: 3_000_000, ptPaise: 20_000 });
      expect(short.severity).toBe("verify");
      expect(short.amountPaise).toBeUndefined();
      expect(short.result).toBe("PT ₹200 is below the expected ₹300 (February top-up applies where notified)");
    });

    it("uses the ±₹2 tolerance at the boundary", () => {
      const [within] = auditPt({ state: "KA", month: "2026-11", grossPaise: 5_000_000, ptPaise: 20_200 });
      expect(within.severity).toBe("ok");
      const [beyond] = auditPt({ state: "KA", month: "2026-11", grossPaise: 5_000_000, ptPaise: 20_201 });
      expect(beyond.severity).toBe("error");
      expect(beyond.amountPaise).toBe(201);
    });
  });

  describe("Maharashtra", () => {
    const nov = { state: "MH", month: "2026-11" } as const;

    it("applies men's schedule: nil up to ₹7,500, ₹175 up to ₹10,000, ₹200 above", () => {
      expect(auditPt({ ...nov, grossPaise: 750_000, gender: "man", ptPaise: 0 })[0].severity).toBe("ok");
      expect(auditPt({ ...nov, grossPaise: 900_000, gender: "man", ptPaise: 17_500 })[0].severity).toBe("ok");
      expect(auditPt({ ...nov, grossPaise: 1_000_000, gender: "man", ptPaise: 17_500 })[0].severity).toBe("ok");
      expect(auditPt({ ...nov, grossPaise: 1_000_100, gender: "man", ptPaise: 20_000 })[0].severity).toBe("ok");
      expect(auditPt({ ...nov, grossPaise: 3_000_000, gender: "man", ptPaise: 30_000 })[0].severity).toBe("error");
      expect(auditPt({ ...nov, month: "2026-02", grossPaise: 3_000_000, gender: "man", ptPaise: 30_000 })[0].severity).toBe("ok");
    });

    it("exempts women up to ₹25,000 and charges ₹200 above", () => {
      expect(auditPt({ ...nov, grossPaise: 2_500_000, gender: "woman", ptPaise: 0 })[0].severity).toBe("ok");
      expect(auditPt({ ...nov, grossPaise: 900_000, gender: "woman", ptPaise: 17_500 })[0].severity).toBe("error");
      expect(auditPt({ ...nov, grossPaise: 3_000_000, gender: "woman", ptPaise: 20_000 })[0].severity).toBe("ok");
    });

    it("asks for gender below ₹25,000 and makes no claim without it", () => {
      const [f] = auditPt({ ...nov, grossPaise: 900_000, ptPaise: 17_500 });
      expect(f.severity).toBe("verify");
      expect(f.amountPaise).toBeUndefined();
      expect(f.title).toBe("Maharashtra PT needs gender to check");
    });

    it("uses the standard schedule above ₹25,000 even without gender", () => {
      const [f] = auditPt({ ...nov, grossPaise: 3_000_000, ptPaise: 20_000 });
      expect(f.severity).toBe("ok");
    });
  });

  describe("West Bengal, Andhra Pradesh and Telangana", () => {
    it("applies West Bengal slabs exactly", () => {
      const wb = { state: "WB", month: "2026-11" } as const;
      expect(auditPt({ ...wb, grossPaise: 1_000_000, ptPaise: 0 })[0].severity).toBe("ok");
      expect(auditPt({ ...wb, grossPaise: 1_200_000, ptPaise: 11_000 })[0].severity).toBe("ok");
      expect(auditPt({ ...wb, grossPaise: 2_000_000, ptPaise: 13_000 })[0].severity).toBe("ok");
      expect(auditPt({ ...wb, grossPaise: 3_000_000, ptPaise: 15_000 })[0].severity).toBe("ok");
      expect(auditPt({ ...wb, grossPaise: 4_500_000, ptPaise: 20_000 })[0].severity).toBe("ok");
      const [err] = auditPt({ ...wb, grossPaise: 1_200_000, ptPaise: 13_000 });
      expect(err.severity).toBe("error");
      expect(err.amountPaise).toBe(2_000);
    });

    it("applies Andhra Pradesh / Telangana slabs exactly", () => {
      for (const state of ["AP", "TS"] as const) {
        const base = { state, month: "2026-11" } as const;
        expect(auditPt({ ...base, grossPaise: 1_500_000, ptPaise: 0 })[0].severity).toBe("ok");
        expect(auditPt({ ...base, grossPaise: 1_600_000, ptPaise: 15_000 })[0].severity).toBe("ok");
        expect(auditPt({ ...base, grossPaise: 2_500_000, ptPaise: 20_000 })[0].severity).toBe("ok");
        const [err] = auditPt({ ...base, grossPaise: 1_600_000, ptPaise: 20_000 });
        expect(err.severity).toBe("error");
        expect(err.amountPaise).toBe(5_000);
      }
    });
  });

  it("Tamil Nadu is half-yearly reference only — never an error", () => {
    const [f] = auditPt({ state: "TN", month: "2026-11", grossPaise: 5_000_000, ptPaise: 15_500 });
    expect(f.severity).toBe("verify");
    expect(f.amountPaise).toBeUndefined();
    expect(f.title).toBe("Tamil Nadu PT — half-yearly reference only");
    expect(f.result).toBe("TN PT reference: ₹930 per half-year (≈ ₹155/month); payslip shows ₹155");
    const [mismatch] = auditPt({ state: "TN", month: "2026-11", grossPaise: 5_000_000, ptPaise: 0 });
    expect(mismatch.severity).toBe("verify");
  });

  it("Delhi: PT deducted is a clear error; no PT is ok", () => {
    const [err] = auditPt({ state: "DL", month: "2026-11", grossPaise: 6_000_000, ptPaise: 20_000 });
    expect(err.severity).toBe("error");
    expect(err.amountPaise).toBe(20_000);
    expect(err.title).toBe("Professional tax over-deducted — Delhi levies no PT");
    const [ok] = auditPt({ state: "DL", month: "2026-11", grossPaise: 6_000_000, ptPaise: 0 });
    expect(ok.severity).toBe("ok");
  });

  it("other no-PT states: PT deducted is likely, not error", () => {
    const [f] = auditPt({ state: "UP", month: "2026-11", grossPaise: 4_000_000, ptPaise: 25_000 });
    expect(f.severity).toBe("likely");
    expect(f.kind).toBe("over_deduction");
    expect(f.amountPaise).toBe(25_000);
    expect(f.title).toBe("Professional tax likely over-deducted — Uttar Pradesh does not levy PT");
    expect(auditPt({ state: "UP", month: "2026-11", grossPaise: 4_000_000, ptPaise: 0 })[0].severity).toBe("ok");
  });

  it("unverified Indian states and 'Other / not sure' are not checked", () => {
    const [gj] = auditPt({ state: "GJ", month: "2026-11", grossPaise: 4_000_000, ptPaise: 20_000 });
    expect(gj.severity).toBe("not_checked");
    expect(gj.amountPaise).toBeUndefined();
    expect(gj.title).toBe("Professional tax not checked for this state");
    const [other] = auditPt({ state: "OTHER", month: "2026-11", grossPaise: 4_000_000, ptPaise: 20_000 });
    expect(other.severity).toBe("not_checked");
    expect(other.result).toBe("Select the Indian state/UT to check professional tax");
  });
});

describe("estimateAnnualPt (offer in-hand math)", () => {
  it("annualises Karnataka with the February top-up", () => {
    const est = estimateAnnualPt("KA", 7_500_000);
    expect(est.estimated).toBe(true);
    expect(est.annualPaise).toBe(250_000);
    expect(estimateAnnualPt("KA", 2_000_000).annualPaise).toBe(0);
  });

  it("handles no-PT states and unknown states", () => {
    expect(estimateAnnualPt("DL", 6_000_000)).toMatchObject({ estimated: true, annualPaise: 0 });
    expect(estimateAnnualPt("OTHER", 6_000_000)).toMatchObject({ estimated: false, annualPaise: 0 });
    expect(estimateAnnualPt("GJ", 6_000_000)).toMatchObject({ estimated: false, annualPaise: 0 });
  });

  it("estimates Maharashtra and Tamil Nadu annual PT", () => {
    expect(estimateAnnualPt("MH", 3_000_000, "man").annualPaise).toBe(250_000);
    expect(estimateAnnualPt("MH", 2_000_000, "woman").annualPaise).toBe(0);
    expect(estimateAnnualPt("MH", 2_000_000).estimated).toBe(false);
    expect(estimateAnnualPt("TN", 5_000_000).annualPaise).toBe(186_000);
  });
});
