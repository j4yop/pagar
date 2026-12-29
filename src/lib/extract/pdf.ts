/** Local PDF text-layer reader (keyless fallback for born-digital PDFs). */

import { extractText, getDocumentProxy } from "unpdf";

export interface LocalPdfText {
  text: string;
  pages: number;
}

export async function extractPdfText(bytes: Uint8Array): Promise<LocalPdfText> {
  const pdf = await getDocumentProxy(bytes);
  const result = await extractText(pdf, { mergePages: true });
  const text = (result.text ?? "").trim();
  return { text, pages: result.totalPages ?? 0 };
}
