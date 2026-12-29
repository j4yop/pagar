/**
 * Server-side document interpretation pipeline:
 * India-only jurisdiction gate → deterministic field extraction → verified clause records.
 * The LLM (when configured) only proposes clause quotes; the deterministic engine evaluates them.
 */

import { evaluateClauses, type ClauseRecord } from "../engine/clauses";
import type { Finding } from "../engine/types";
import { checkJurisdiction } from "../engine/jurisdiction";
import { extractClauseRecordsHybrid } from "../sarvam/clauses-llm";
import { extractOffer, type OfferExtraction } from "./offer";
import { extractPayslip, type PayslipExtraction } from "./payslip";

export type DocType = "payslip" | "offer";

export function detectDocType(text: string): DocType {
  const offerScore =
    (text.match(/\boffer\b/gi)?.length ?? 0) * 2 +
    (text.match(/\bcost to company\b|\bctc\b/gi)?.length ?? 0) * 3 +
    (text.match(/\bjoining bonus\b|\bprobation\b|\bnotice period\b|\bbond\b/gi)?.length ?? 0);
  const payslipScore =
    (text.match(/\bpayslip\b|\bpay slip\b|\bsalary slip\b/gi)?.length ?? 0) * 3 +
    (text.match(/\bnet pay\b|\bgross earnings\b|\bprofessional tax\b|\bprovident fund\b/gi)?.length ?? 0) * 2;
  return offerScore > payslipScore ? "offer" : "payslip";
}

export interface InterpretSuccess {
  ok: true;
  docType: DocType;
  jurisdiction: { allowed: true };
  fields: PayslipExtraction | OfferExtraction;
  clauses: Finding[];
  clauseRecords: ClauseRecord[];
  clauseSource: "regex" | "hybrid";
  /** Offer only: parsed text kept in browser memory for quote re-verification. */
  documentText?: string;
  warnings: string[];
}

export interface InterpretFailure {
  ok: false;
  code: "NON_INDIAN_DOCUMENT" | "TEXT_TOO_SHORT" | "TEXT_TOO_LONG";
  message: string;
}

export type InterpretResult = InterpretSuccess | InterpretFailure;

const MAX_TEXT = 200_000;
const MAX_OFFER_TEXT = 90_000;

export async function interpretDocument(options: {
  text: string;
  docType?: DocType | "auto";
  allowLlm?: boolean;
}): Promise<InterpretResult> {
  const text = options.text.trim();
  if (text.length < 20) {
    return { ok: false, code: "TEXT_TOO_SHORT", message: "The document text is too short to read. Try another PDF or enter the fields manually." };
  }
  if (text.length > MAX_TEXT) {
    return { ok: false, code: "TEXT_TOO_LONG", message: "This document is too long. Upload a single payslip or offer letter of up to 20 pages." };
  }

  const jurisdiction = checkJurisdiction(text);
  if (!jurisdiction.allowed) {
    return {
      ok: false,
      code: "NON_INDIAN_DOCUMENT",
      message: jurisdiction.message ?? "Pagar only supports Indian payroll documents in INR (₹).",
    };
  }

  const docType = options.docType && options.docType !== "auto" ? options.docType : detectDocType(text);

  if (docType === "payslip") {
    const fields = extractPayslip(text);
    return {
      ok: true,
      docType,
      jurisdiction: { allowed: true },
      fields,
      clauses: [],
      clauseRecords: [],
      clauseSource: "regex",
      warnings: fields.warnings,
    };
  }

  const fields = extractOffer(text);
  const clauseResult = await extractClauseRecordsHybrid(text, options.allowLlm !== false);
  const clauses = evaluateClauses(clauseResult.records, text);
  const warnings = [...fields.warnings];
  if (clauseResult.warning) warnings.push(clauseResult.warning);
  return {
    ok: true,
    docType,
    jurisdiction: { allowed: true },
    fields,
    clauses,
    clauseRecords: clauseResult.records,
    clauseSource: clauseResult.source,
    documentText: text.slice(0, MAX_OFFER_TEXT),
    warnings,
  };
}
