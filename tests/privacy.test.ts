import { describe, expect, it } from "vitest";
import { containsRedactionToken, redactPII } from "../src/lib/privacy";

const SAMPLE = `SAMPLE PAYSLIP
Employee Name: Rohan Verma
PAN: ABCDE1234F
Aadhaar: 1234 5678 9012
UAN: 100000000001
ESI number: 1234567890123
PF number: KN/BNG/1234567/000/0000123
Bank account: 123456789012
IFSC: HDFC0001234
Phone: +91 98765 43210
Email: rohan.verma@example.com
Employee ID: EMP-2026-0042
Dear Rohan Verma,
Basic Salary ₹25,000. PF ₹3,000. Net Pay ₹22,000.`;

describe("privacy-by-default redaction", () => {
  it("removes PAN, Aadhaar, UAN, ESI, PF, bank, IFSC, phone, email, employee ID and names", () => {
    const { text, counts } = redactPII(SAMPLE);
    expect(text).not.toContain("ABCDE1234F");
    expect(text).not.toContain("1234 5678 9012");
    expect(text).not.toContain("100000000001");
    expect(text).not.toContain("1234567890123");
    expect(text).not.toContain("KN/BNG/1234567");
    expect(text).not.toContain("HDFC0001234");
    expect(text).not.toContain("98765");
    expect(text).not.toContain("rohan.verma@example.com");
    expect(text).not.toContain("EMP-2026-0042");
    expect(text).not.toContain("Rohan Verma");
    expect(containsRedactionToken(text)).toBe(true);
    expect(counts.pan).toBe(1);
    expect(counts.aadhaar).toBe(1);
    expect(counts.email).toBe(1);
    expect(counts.ifsc).toBe(1);
  });

  it("keeps rupee amounts and ordinary salary text so clause extraction still works", () => {
    const { text } = redactPII(SAMPLE);
    expect(text).toContain("₹25,000");
    expect(text).toContain("₹3,000");
    expect(text).toContain("Basic Salary");
    expect(text).toContain("Net Pay");
  });

  it("is stable when applied twice and returns no tokens on clean text", () => {
    const once = redactPII(SAMPLE).text;
    const twice = redactPII(once).text;
    expect(twice).toBe(once);
    expect(containsRedactionToken(redactPII("Basic ₹20,000 and HRA ₹10,000").text)).toBe(false);
  });
});
