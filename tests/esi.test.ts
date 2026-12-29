import { describe, expect, it } from "vitest";
import { auditEsi } from "../src/lib/engine/esi";

describe("ESI audit (₹21,000 ceiling; ₹25,000 for persons with disability)", () => {
  it("calculates 0.75% employee ESI when gross is within the ceiling", () => {
    const [f] = auditEsi({ totalGrossPaise: 1_800_000, basicPlusDaPaise: 900_000, esiEmployeePaise: 13_500 });
    expect(f.severity).toBe("ok");
    expect(f.result).toBe("ESI ₹135 matches 0.75% of gross wages");
  });

  it("asks about coverage when ESI is missing within the ceiling", () => {
    const [f] = auditEsi({ totalGrossPaise: 1_800_000, basicPlusDaPaise: 900_000, esiEmployeePaise: 0 });
    expect(f.severity).toBe("verify");
    expect(f.title).toBe("No employee ESI deducted — confirm coverage");
    expect(f.result).toBe("No employee ESI deducted; expected ₹135 if ESI applies");
    expect(f.amountPaise).toBeUndefined();
  });

  it("flags excess ESI within the ceiling as an error", () => {
    const [f] = auditEsi({ totalGrossPaise: 1_800_000, basicPlusDaPaise: 900_000, esiEmployeePaise: 40_000 });
    expect(f.severity).toBe("error");
    expect(f.amountPaise).toBe(26_500);
    expect(f.result).toBe("Over-deducted ₹265 this month");
  });

  it("marks ESI below the expected amount as verify, not an error", () => {
    const [f] = auditEsi({ totalGrossPaise: 1_800_000, basicPlusDaPaise: 900_000, esiEmployeePaise: 10_000 });
    expect(f.severity).toBe("verify");
    expect(f.kind).toBe("under_deduction");
    expect(f.amountPaise).toBeUndefined();
  });

  it("flags ESI deducted when both gross and Basic+DA exceed the ceiling", () => {
    const [f] = auditEsi({ totalGrossPaise: 6_000_000, basicPlusDaPaise: 3_000_000, esiEmployeePaise: 45_000 });
    expect(f.severity).toBe("error");
    expect(f.amountPaise).toBe(45_000);
    expect(f.amountMaxPaise).toBe(45_000);
    expect(f.result).toBe("Over-deducted ₹450 this month");
    expect(f.title).toBe("ESI over-deducted — not due above the ceiling");
  });

  it("accepts no ESI when both gross and Basic+DA exceed the ceiling", () => {
    const [f] = auditEsi({ totalGrossPaise: 6_000_000, basicPlusDaPaise: 3_000_000, esiEmployeePaise: 0 });
    expect(f.severity).toBe("ok");
    expect(f.title).toBe("ESI not applicable — above the ceiling");
  });

  it("makes no rupee claim in the grey zone (gross above, Basic+DA below)", () => {
    const [f] = auditEsi({ totalGrossPaise: 2_500_000, basicPlusDaPaise: 1_500_000, esiEmployeePaise: 18_750 });
    expect(f.severity).toBe("verify");
    expect(f.kind).toBe("info");
    expect(f.amountPaise).toBeUndefined();
    expect(f.title).toBe("ESI needs confirmation — gross above ceiling, Basic+DA below");
    expect(f.explanation).toContain("no rupee claim");
  });

  it("applies the ₹25,000 ceiling for persons with disability", () => {
    const pwd = auditEsi({
      totalGrossPaise: 2_400_000,
      basicPlusDaPaise: 1_500_000,
      esiEmployeePaise: 18_000,
      disability: true,
    })[0];
    expect(pwd.severity).toBe("ok");

    const notPwd = auditEsi({
      totalGrossPaise: 2_400_000,
      basicPlusDaPaise: 1_500_000,
      esiEmployeePaise: 18_000,
      disability: false,
    })[0];
    expect(notPwd.severity).toBe("verify");
    expect(notPwd.amountPaise).toBeUndefined();
  });
});
