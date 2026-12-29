import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it } from "vitest";
import { POST as interpretPOST } from "../src/app/api/doc/interpret/route";
import { POST as submitPOST } from "../src/app/api/doc/submit/route";
import { POST as voicePOST } from "../src/app/api/voice/ask/route";

async function pdfText(name: string): Promise<string> {
  const bytes = new Uint8Array(readFileSync(resolve(process.cwd(), "public/samples", name)));
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

function sampleFile(name: string): File {
  const bytes = new Uint8Array(readFileSync(resolve(process.cwd(), "public/samples", name)));
  return new File([bytes], name, { type: "application/pdf" });
}

function jsonRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("live document pipeline without a Sarvam key", () => {
  it("reads a born-digital sample PDF through the same submit route as a user upload", async () => {
    const form = new FormData();
    form.set("file", sampleFile("sample-payslip-a.pdf"));
    const response = await submitPOST(
      new Request("http://localhost/api/doc/submit", { method: "POST", body: form }),
    );
    expect(response.status).toBe(200);
    const data = (await response.json()) as { mode?: string; text?: string; source?: string };
    expect(data.mode).toBe("local");
    expect(data.source).toBe("local-text");
    expect(data.text).toContain("Sample Employer A Pvt. Ltd.");
    expect(data.text).toContain("Net Pay (bank credit) ₹47,640");
  });

  it("refuses an image without Document AI instead of pretending it can OCR", async () => {
    const form = new FormData();
    form.set("file", new File([new Uint8Array([137, 80, 78, 71])], "payslip.png", { type: "image/png" }));
    const response = await submitPOST(
      new Request("http://localhost/api/doc/submit", { method: "POST", body: form }),
    );
    expect(response.status).toBe(503);
    const data = (await response.json()) as { code?: string };
    expect(data.code).toBe("OCR_NEEDS_SARVAM");
  });

  it("interprets a payslip, extracts every field and runs the India-only gate", async () => {
    const response = await interpretPOST(
      jsonRequest("http://localhost/api/doc/interpret", {
        text: await pdfText("sample-payslip-a.pdf"),
        docType: "payslip",
      }),
    );
    expect(response.status).toBe(200);
    const data = (await response.json()) as {
      ok?: boolean;
      docType?: string;
      fields?: { month?: string; state?: string; netPaidPaise?: number };
      clauses?: unknown[];
    };
    expect(data.ok).toBe(true);
    expect(data.docType).toBe("payslip");
    expect(data.fields?.month).toBe("2026-11");
    expect(data.fields?.state).toBe("KA");
    expect(data.fields?.netPaidPaise).toBe(4_764_000);
    expect(data.clauses).toEqual([]);
  });

  it("extracts and verifies offer clauses with the deterministic path", async () => {
    const response = await interpretPOST(
      jsonRequest("http://localhost/api/doc/interpret", {
        text: await pdfText("sample-offer.pdf"),
        docType: "offer",
      }),
    );
    expect(response.status).toBe(200);
    const data = (await response.json()) as {
      fields?: { annualCtcPaise?: number; monthlyBasicPaise?: number };
      clauses?: { clauseType?: string; quote?: string; inputs?: Record<string, unknown> }[];
      clauseSource?: string;
    };
    expect(data.fields?.annualCtcPaise).toBe(120_000_000);
    expect(data.fields?.monthlyBasicPaise).toBe(3_000_000);
    expect(data.clauseSource).toBe("regex");
    const types = data.clauses?.map((clause) => clause.clauseType);
    expect(types).toEqual(expect.arrayContaining(["bond", "clawback", "notice", "probation", "non_compete"]));
    for (const clause of data.clauses ?? []) {
      expect(clause.quote).toBeTruthy();
      expect(clause.inputs?.quoteStatus).toBe("verified");
    }
  });

  it("refuses a non-Indian payroll document with the exact message", async () => {
    const response = await interpretPOST(
      jsonRequest("http://localhost/api/doc/interpret", {
        text: "Employee payslip. Gross salary $5,000. Federal income tax withheld. State: California. W-2 attached. Social Security number 123-45-6789.",
        docType: "payslip",
      }),
    );
    expect(response.status).toBe(422);
    const data = (await response.json()) as { code?: string; message?: string };
    expect(data.code).toBe("NON_INDIAN_DOCUMENT");
    expect(data.message).toBe("Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document.");
  });
});

describe("live voice route without a Sarvam key", () => {
  const context = {
    kind: "payslip",
    meta: { month: "2026-11", stateName: "Delhi", netPaidPaise: 5_215_000 },
    findings: [
      {
        id: "pf",
        title: "PF over-deducted",
        severity: "error",
        kind: "over_deduction",
        result: "Over-deducted ₹3,600–₹4,200 this month",
        explanation: "PF was calculated on gross instead of Basic.",
        ruleId: "PF_CEILING_2026_09_17",
        amountText: "₹3,600–₹4,200",
        questionForHr: "Can you confirm my PF is calculated on Basic?",
      },
    ],
  };

  it("returns a grounded typed answer with a finding citation and no audio", async () => {
    const response = await voicePOST(
      jsonRequest("http://localhost/api/voice/ask", {
        question: "Why is my PF high?",
        language: "en-IN",
        context,
      }),
    );
    expect(response.status).toBe(200);
    const data = (await response.json()) as {
      answer?: string;
      citations?: { id: string }[];
      answerSource?: string;
      audioBase64?: string;
      voiceConfigured?: boolean;
    };
    expect(data.answer).toContain("PF over-deducted");
    expect(data.citations).toEqual([{ id: "pf", title: "PF over-deducted" }]);
    expect(data.answerSource).toBe("deterministic");
    expect(data.audioBase64).toBeUndefined();
    expect(data.voiceConfigured).toBe(false);
  });

  it("refuses a tax-filing question from the same audit context", async () => {
    const response = await voicePOST(
      jsonRequest("http://localhost/api/voice/ask", {
        question: "Can you file my tax return for me?",
        language: "en-IN",
        context,
      }),
    );
    expect(response.status).toBe(200);
    const data = (await response.json()) as { refusal?: boolean; citations?: unknown[] };
    expect(data.refusal).toBe(true);
    expect(data.citations).toEqual([]);
  });

  it("rejects a voice upload without configured speech models instead of faking it", async () => {
    const form = new FormData();
    form.set("audio", new File([new Uint8Array([1, 2, 3, 4])], "question.webm", { type: "audio/webm" }));
    form.set("language", "en-IN");
    form.set("context", JSON.stringify(context));
    const response = await voicePOST(
      new Request("http://localhost/api/voice/ask", { method: "POST", body: form }),
    );
    expect(response.status).toBe(503);
    const data = (await response.json()) as { code?: string };
    expect(data.code).toBe("VOICE_NOT_CONFIGURED");
  });
});
