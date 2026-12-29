/**
 * POST /api/doc/interpret — parsed text in, India-only gate + fields + verified clauses out.
 * Stateless: the text lives in the request and response only; nothing is logged or stored.
 */

import { interpretDocument, type DocType } from "@/lib/extract";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

interface Body {
  text?: unknown;
  docType?: unknown;
}

export async function POST(request: Request): Promise<Response> {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return json({ ok: false, code: "BAD_REQUEST", message: "Send JSON with the parsed document text." }, 400);
  }
  if (typeof body.text !== "string" || body.text.trim().length < 20) {
    return json({ ok: false, code: "NO_TEXT", message: "The parsed document text is missing or too short." }, 400);
  }
  if (body.text.length > 200_000) {
    return json({ ok: false, code: "TEXT_TOO_LONG", message: "This document is too long. Use one payslip or offer letter." }, 413);
  }
  const docType: DocType | "auto" =
    body.docType === "payslip" || body.docType === "offer" ? body.docType : "auto";

  const result = await interpretDocument({ text: body.text, docType, allowLlm: true });
  if (!result.ok) {
    return json({ ok: false, code: result.code, message: result.message }, result.code === "NON_INDIAN_DOCUMENT" ? 422 : 400);
  }
  return json(result);
}
