import { describe, expect, it } from "vitest";
import { auditPf, pfWagesForMonth } from "../src/lib/engine/pf";

describe("PF ceiling and September 2026 split month", () => {
  it("caps PF wages at ₹25,000 from 17 Sep 2026", () => {
    const result = pfWagesForMonth("2026-11", 3_000_000);
    expect(result.info.ruleId).toBe("PF_CEILING_2026_09_17");
    expect(result.cappedPfWagesPaise).toBe(2_500_000);
    expect(result.expectedCeilingPfPaise).toBe(300_000);
    expect(result.expectedActualBasisPfPaise).toBe(360_000);
    expect(result.epsCapPaise).toBe(208_250);
  });

  it("uses the ₹15,000 ceiling before September 2026", () => {
    const result = pfWagesForMonth("2026-08", 2_000_000);
    expect(result.info.ruleId).toBe("PF_CEILING_LEGACY");
    expect(result.info.legacy).toBe(true);
    expect(result.info.ceilingPaise).toBe(1_500_000);
    expect(result.cappedPfWagesPaise).toBe(1_500_000);
    expect(result.expectedCeilingPfPaise).toBe(180_000);
  });

  it("September 2026 split month: ₹25,000 earner gets ₹2,360 PF", () => {
    const result = pfWagesForMonth("2026-09", 2_500_000);
    expect(result.info.isSplitMonth).toBe(true);
    expect(result.cappedPfWagesPaise).toBe(1_966_667);
    expect(result.expectedCeilingPfPaise).toBe(236_000);
  });

  it("September 2026 split month: ₹20,000 earner gets ₹2,080 PF", () => {
    const result = pfWagesForMonth("2026-09", 2_000_000);
    expect(result.info.isSplitMonth).toBe(true);
    expect(result.cappedPfWagesPaise).toBe(1_733_333);
    expect(result.expectedCeilingPfPaise).toBe(208_000);
  });

  it("does not split any other month", () => {
    expect(pfWagesForMonth("2026-10", 2_500_000).info.isSplitMonth).toBe(false);
    expect(pfWagesForMonth("2026-09", 2_000_000).info.isSplitMonth).toBe(true);
    expect(pfWagesForMonth("2025-09", 2_000_000).info.isSplitMonth).toBe(false);
  });
});

describe("PF audit", () => {
  it("flags PF computed on gross (₹7,200 vs expected ₹3,000–₹3,600)", () => {
    const findings = auditPf({
      month: "2026-11",
      basicPlusDaPaise: 3_000_000,
      pfEmployeePaise: 720_000,
    });
    const pf = findings.find((f) => f.id === "pf")!;
    expect(pf.severity).toBe("error");
    expect(pf.kind).toBe("over_deduction");
    expect(pf.amountPaise).toBe(360_000);
    expect(pf.amountMaxPaise).toBe(420_000);
    expect(pf.result).toBe("Over-deducted ₹3,600–₹4,200 this month");
    expect(pf.questionForHr).toContain("₹3,600–₹4,200");
  });

  it("accepts PF on actual Basic+DA when the employer uses that basis", () => {
    const findings = auditPf({
      month: "2026-11",
      basicPlusDaPaise: 3_000_000,
      pfEmployeePaise: 360_000,
      pfActualBasis: true,
    });
    const pf = findings.find((f) => f.id === "pf")!;
    expect(pf.severity).toBe("ok");
    expect(pf.result).toBe("PF ₹3,600 matches expected ₹3,600");
  });

  it("accepts PF between ceiling and actual basis with a confirm question", () => {
    const findings = auditPf({
      month: "2026-11",
      basicPlusDaPaise: 3_000_000,
      pfEmployeePaise: 330_000,
    });
    const pf = findings.find((f) => f.id === "pf")!;
    expect(pf.severity).toBe("ok");
    expect(pf.result).toBe("PF ₹3,300 matches expected ₹3,000–₹3,600");
    expect(pf.questionForHr).toMatch(/actual Basic\+DA above the statutory ceiling/);
  });

  it("respects the ±₹2 statutory tolerance at the boundary", () => {
    const base = { month: "2026-11", basicPlusDaPaise: 2_500_000 };
    expect(auditPf({ ...base, pfEmployeePaise: 300_200 })[0].severity).toBe("ok");
    const over = auditPf({ ...base, pfEmployeePaise: 300_300 })[0];
    expect(over.severity).toBe("error");
    expect(over.amountPaise).toBe(300);
  });

  it("marks PF below the expected amount as verify, not an error", () => {
    const findings = auditPf({
      month: "2026-11",
      basicPlusDaPaise: 2_000_000,
      pfEmployeePaise: 200_000,
    });
    const pf = findings.find((f) => f.id === "pf")!;
    expect(pf.severity).toBe("verify");
    expect(pf.kind).toBe("under_deduction");
    expect(pf.amountPaise).toBeUndefined();
    expect(pf.result).toBe("PF ₹2,000 is below the expected ₹2,400");
  });

  it("asks about coverage when PF is missing and applicability is unknown", () => {
    const findings = auditPf({
      month: "2026-11",
      basicPlusDaPaise: 2_000_000,
      pfEmployeePaise: 0,
    });
    const pf = findings.find((f) => f.id === "pf")!;
    expect(pf.severity).toBe("verify");
    expect(pf.title).toBe("No employee PF deducted — confirm coverage or exclusion");
    expect(pf.amountPaise).toBeUndefined();
  });

  it("respects an explicit PF-not-applicable toggle", () => {
    const off = auditPf({
      month: "2026-11",
      basicPlusDaPaise: 2_000_000,
      pfEmployeePaise: 0,
      pfApplicable: false,
    })[0];
    expect(off.severity).toBe("ok");
    expect(off.title).toBe("PF not applicable — not checked");

    const offButDeducted = auditPf({
      month: "2026-11",
      basicPlusDaPaise: 2_000_000,
      pfEmployeePaise: 100_000,
      pfApplicable: false,
    })[0];
    expect(offButDeducted.severity).toBe("verify");
    expect(offButDeducted.title).toBe("PF deducted although PF applicability is switched off");
  });

  it("audits the September 2026 split month at ₹2,080 and ₹2,360", () => {
    const twentyThousand = auditPf({
      month: "2026-09",
      basicPlusDaPaise: 2_000_000,
      pfEmployeePaise: 208_000,
      pfActualBasis: false,
    })[0];
    expect(twentyThousand.severity).toBe("ok");
    expect(twentyThousand.result).toBe("PF ₹2,080 matches expected ₹2,080");

    const capped = auditPf({
      month: "2026-09",
      basicPlusDaPaise: 2_500_000,
      pfEmployeePaise: 236_000,
      pfActualBasis: false,
    })[0];
    expect(capped.severity).toBe("ok");
    expect(capped.result).toBe("PF ₹2,360 matches expected ₹2,360");
  });

  it("marks a September 2026 actual-basis PF as verify, not a clear error", () => {
    const findings = auditPf({
      month: "2026-09",
      basicPlusDaPaise: 2_500_000,
      pfEmployeePaise: 300_000,
    });
    const pf = findings.find((f) => f.id === "pf")!;
    expect(pf.severity).toBe("verify");
    expect(pf.questionForHr).toBeDefined();
  });

  it("flags EPS above the 8.33% cap as a verify employer-side item", () => {
    const findings = auditPf({
      month: "2026-11",
      basicPlusDaPaise: 2_500_000,
      pfEmployeePaise: 300_000,
      epsPaise: 250_000,
    });
    const eps = findings.find((f) => f.id === "pf_eps")!;
    expect(eps.severity).toBe("verify");
    expect(eps.amountPaise).toBe(41_750);
    expect(eps.kind).toBe("employer_cost");
    expect(findings.find((f) => f.id === "pf")!.severity).toBe("ok");
  });
});
