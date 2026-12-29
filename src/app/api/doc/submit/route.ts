/**
 * POST /api/doc/submit — multipart file in, Parse job (or local PDF text) out.
 * No database, no document logging, no upload persistence.
 */

import { extractPdfText } from "@/lib/extract/pdf";
import { isSarvamConfigured, SarvamError, startParseJob } from "@/lib/sarvam/client";

// Vercel Functions cap request bodies well below 10 MB; 4 MB keeps the UI honest.
const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".docx"];

function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function error(code: string, message: string, status: number): Response {
  return json({ ok: false, code, message }, status);
}

function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.slice(dot).toLowerCase() : "";
}

export async function POST(request: Request): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return error("BAD_REQUEST", "Upload the file as multipart/form-data.", 400);
  }

  const uploaded = form.get("file");
  if (!(uploaded instanceof Blob)) {
    return error("NO_FILE", "Choose a PDF, JPG, PNG or DOCX file first.", 400);
  }
  const file = uploaded as File;
  const filename = typeof file.name === "string" && file.name.trim() !== "" ? file.name : "document.pdf";
  const ext = extensionOf(filename);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return error("UNSUPPORTED_FILE", "Pagar accepts PDF, JPG, PNG or DOCX documents.", 415);
  }
  if (file.size === 0) return error("EMPTY_FILE", "That file is empty. Try another document.", 400);
  if (file.size > MAX_BYTES) {
    return error("FILE_TOO_LARGE", "The file is larger than 4 MB. Upload a smaller document.", 413);
  }
  const isPdf = ext === ".pdf" || file.type === "application/pdf";

  if (!isSarvamConfigured()) {
    if (!isPdf) {
      return error(
        "OCR_NEEDS_SARVAM",
        "Images and DOCX files need Sarvam Document AI, which is not configured on this deployment. Upload a text PDF or enter the fields manually.",
        503,
      );
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const local = await extractPdfText(bytes);
      if (!local.text) {
        return error(
          "NO_TEXT_LAYER",
          "This PDF has no text layer (it looks scanned). Enter the fields manually, or enable Sarvam Document AI for OCR.",
          422,
        );
      }
      return json({
        ok: true,
        mode: "local",
        source: "local-text",
        text: local.text,
        pages: local.pages,
        warnings: [],
      });
    } catch {
      return error("PDF_READ_FAILED", "Pagar could not read this PDF. Try another file or enter the fields manually.", 422);
    }
  }

  try {
    const job = await startParseJob(file, filename, file.type || undefined);
    return json({ ok: true, mode: "sarvam", source: "document-ai", jobId: job.jobId, status: job.status });
  } catch (err) {
    // A key that Sarvam rejects should not break a born-digital PDF demo.
    if (isPdf) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const local = await extractPdfText(bytes);
        if (local.text) {
          return json({
            ok: true,
            mode: "local",
            source: "local-text",
            text: local.text,
            pages: local.pages,
            warnings: ["Sarvam Document AI was unavailable, so Pagar read the PDF text layer instead."],
          });
        }
      } catch {
        // Fall through to the upstream error.
      }
    }
    const message =
      err instanceof SarvamError
        ? err.code === "SARVAM_AUTH"
          ? "Sarvam Document AI rejected the server key. Enter the fields manually or try again later."
          : err.message
        : "Sarvam Document AI could not start this job. Enter the fields manually or try again.";
    return error(err instanceof SarvamError ? err.code : "SARVAM_UPSTREAM", message, err instanceof SarvamError && err.status >= 400 ? err.status : 502);
  }
}
