/** GET /api/doc/result?jobId=... — poll a Sarvam Parse job and return its text once ready. */

import { fetchParseText, getParseJobStatus, isSarvamConfigured, SarvamError } from "@/lib/sarvam/client";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request): Promise<Response> {
  if (!isSarvamConfigured()) {
    return json({ ok: false, code: "SARVAM_NOT_CONFIGURED", message: "Document AI is not configured. Use manual entry." }, 503);
  }
  const jobId = new URL(request.url).searchParams.get("jobId")?.trim() ?? "";
  if (!/^[A-Za-z0-9_-]{1,120}$/.test(jobId)) {
    return json({ ok: false, code: "BAD_JOB_ID", message: "Missing or invalid job id." }, 400);
  }

  try {
    const status = await getParseJobStatus(jobId);
    if (status.status === "pending" || status.status === "running") {
      return json({ ok: true, status: status.status, pagesProcessed: status.pagesProcessed, pagesTotal: status.pagesTotal }, 202);
    }
    if (status.status === "failed" || status.status === "rejected") {
      return json(
        { ok: false, code: "PARSE_FAILED", message: "Sarvam could not read this document. Enter the fields manually or try another PDF." },
        502,
      );
    }
    const parsed = await fetchParseText(jobId);
    return json({
      ok: true,
      status: status.status,
      text: parsed.text,
      pages: parsed.pages,
      pageCount: parsed.pageCount,
      warnings: parsed.warnings,
    });
  } catch (err) {
    if (err instanceof SarvamError) {
      if (err.status === 409) return json({ ok: true, status: "running" }, 202);
      if (err.code === "SARVAM_AUTH") {
        return json({ ok: false, code: err.code, message: "Sarvam Document AI rejected the server key. Enter the fields manually." }, 502);
      }
      return json({ ok: false, code: err.code, message: err.message }, err.status >= 400 && err.status < 600 ? err.status : 502);
    }
    return json({ ok: false, code: "PARSE_FAILED", message: "Pagar could not read this document. Enter the fields manually." }, 502);
  }
}
