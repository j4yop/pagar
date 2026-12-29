#!/usr/bin/env node
/**
 * Live smoke test for Pagar. Works with or without SARVAM_API_KEY.
 *
 *   node scripts/smoke.mjs
 *   PAGAR_URL=http://localhost:3000 node scripts/smoke.mjs
 */

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const BASE = (process.env.PAGAR_URL || process.argv[2] || "https://pagar-main-ec61.vercel.app").replace(/\/$/, "");
let failed = 0;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function check(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`✗ ${name}\n  ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function json(url, init) {
  const response = await fetch(url, init);
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

async function sampleFile(name) {
  const bytes = await readFile(resolve(process.cwd(), "public/samples", name));
  return new File([bytes], name, { type: "application/pdf" });
}

async function documentText(name) {
  const file = await sampleFile(name);
  const form = new FormData();
  form.set("file", file);
  const { response, data } = await json(`${BASE}/api/doc/submit`, { method: "POST", body: form });
  assert(response.ok, `submit failed (${response.status}): ${data.message ?? ""}`);
  if (data.mode === "local") return data.text;
  assert(typeof data.jobId === "string", "submit did not return a jobId");
  for (let attempt = 0; attempt < 80; attempt++) {
    const poll = await json(`${BASE}/api/doc/result?jobId=${encodeURIComponent(data.jobId)}`);
    if (poll.response.status === 202) {
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 1200));
      continue;
    }
    assert(poll.response.ok, `result failed (${poll.response.status}): ${poll.data.message ?? ""}`);
    return poll.data.text;
  }
  throw new Error("Document AI did not finish within 96 seconds");
}

async function interpret(text, docType) {
  return json(`${BASE}/api/doc/interpret`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, docType }),
  });
}

console.log(`Pagar smoke → ${BASE}\n`);

await check("health reports IN / INR", async () => {
  const { response, data } = await json(`${BASE}/api/health`);
  assert(response.ok, `health ${response.status}`);
  assert(data.ok === true, "health ok is not true");
  assert(data.jurisdiction === "IN", "jurisdiction is not IN");
  assert(data.currency === "INR", "currency is not INR");
});

await check("landing and privacy render", async () => {
  const landing = await fetch(`${BASE}/`);
  assert(landing.ok, `landing ${landing.status}`);
  const privacy = await fetch(`${BASE}/privacy`);
  assert(privacy.ok, `privacy ${privacy.status}`);
});

await check("three synthetic sample PDFs are served", async () => {
  for (const name of ["sample-offer.pdf", "sample-payslip-a.pdf", "sample-payslip-b.pdf"]) {
    const response = await fetch(`${BASE}/samples/${name}`);
    assert(response.ok, `${name} ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    assert(String.fromCharCode(...bytes.slice(0, 4)) === "%PDF", `${name} is not a PDF`);
  }
});

await check("payslip A goes through the live pipeline and matches the worked example", async () => {
  const text = await documentText("sample-payslip-a.pdf");
  assert(text.includes("Sample Employer A"), "parsed text is missing the sample employer");
  const { response, data } = await interpret(text, "payslip");
  assert(response.ok && data.ok, `interpret failed (${response.status})`);
  assert(data.docType === "payslip", "wrong doc type");
  assert(data.fields.month === "2026-11", `month ${data.fields.month}`);
  assert(data.fields.state === "KA", `state ${data.fields.state}`);
  assert(data.fields.netPaidPaise === 4_764_000, `net ${data.fields.netPaidPaise}`);
});

await check("offer goes through the live pipeline and returns verified clauses", async () => {
  const text = await documentText("sample-offer.pdf");
  const { response, data } = await interpret(text, "offer");
  assert(response.ok && data.ok, `interpret failed (${response.status})`);
  assert(data.fields.annualCtcPaise === 120_000_000, `CTC ${data.fields.annualCtcPaise}`);
  assert(data.fields.monthlyBasicPaise === 3_000_000, `basic ${data.fields.monthlyBasicPaise}`);
  const types = new Set((data.clauses ?? []).map((clause) => clause.clauseType));
  for (const required of ["bond", "clawback", "notice", "probation", "non_compete"]) {
    assert(types.has(required), `missing ${required} clause`);
  }
  for (const clause of data.clauses ?? []) {
    assert(clause.inputs?.quoteStatus === "verified", `${clause.clauseType} quote is not verified`);
  }
});

await check("non-Indian document is refused with the exact message", async () => {
  const { response, data } = await interpret(
    "Employee payslip. Gross salary $5,000. Federal income tax withheld. State: California. W-2 attached. Social Security number 123-45-6789.",
    "payslip",
  );
  assert(response.status === 422, `expected 422, got ${response.status}`);
  assert(data.code === "NON_INDIAN_DOCUMENT", `code ${data.code}`);
  assert(
    data.message === "Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document.",
    "refusal message changed",
  );
});

const voiceContext = {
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

await check("typed voice answer is grounded and cites a finding", async () => {
  const { response, data } = await json(`${BASE}/api/voice/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "Why is my PF high?", language: "en-IN", context: voiceContext }),
  });
  assert(response.ok && data.ok, `voice failed (${response.status})`);
  assert(String(data.answer).includes("PF over-deducted"), "answer is not grounded in the finding");
  assert(Array.isArray(data.citations) && data.citations[0]?.id === "pf", "answer does not cite pf");
});

await check("tax-filing question is refused", async () => {
  const { response, data } = await json(`${BASE}/api/voice/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "Can you file my income tax return?", language: "en-IN", context: voiceContext }),
  });
  assert(response.ok && data.ok, `voice failed (${response.status})`);
  assert(data.refusal === true, "tax filing was not refused");
});

console.log("");
if (failed > 0) {
  console.error(`${failed} smoke check${failed === 1 ? "" : "s"} failed.`);
  process.exit(1);
}
console.log("All Pagar smoke checks passed.");
