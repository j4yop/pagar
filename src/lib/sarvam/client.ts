/**
 * Server-only Sarvam API client.
 * The key is read from process.env and never returned to the browser.
 *
 * Endpoints used:
 * - Document AI Parse  POST /doc-ai/v1/job/parse
 * - Job status/results GET  /doc-ai/v1/job/<id>/{status,results}
 * - Chat completions   POST /v2/chat/completions       (sarvam-105b)
 * - Decisions          POST /v2/systemone              (sarvam-prism)
 * - Speech to text     POST /speech-to-text            (saaras:v4)
 * - Text to speech     POST /text-to-speech            (bulbul:v4-flash)
 */

const BASE_URL = "https://api.sarvam.ai";

export class SarvamError extends Error {
  readonly code: "SARVAM_NOT_CONFIGURED" | "SARVAM_AUTH" | "SARVAM_RATE_LIMIT" | "SARVAM_UPSTREAM" | "SARVAM_BAD_RESPONSE";
  readonly status: number;
  constructor(code: SarvamError["code"], message: string, status = 0) {
    super(message);
    this.name = "SarvamError";
    this.code = code;
    this.status = status;
  }
}

export function isSarvamConfigured(): boolean {
  return typeof process.env.SARVAM_API_KEY === "string" && process.env.SARVAM_API_KEY.trim().length > 0;
}

function apiKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    throw new SarvamError(
      "SARVAM_NOT_CONFIGURED",
      "Sarvam is not configured on this deployment. Manual entry works without it.",
      503,
    );
  }
  return key;
}

async function sarvamFetch(path: string, init: RequestInit, timeoutMs = 30_000): Promise<Response> {
  const key = apiKey();
  const headers = new Headers(init.headers);
  headers.set("api-subscription-key", key);
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers,
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "network error";
    throw new SarvamError("SARVAM_UPSTREAM", `Sarvam could not be reached (${message}).`, 502);
  }
  if (response.ok) return response;
  if (response.status === 401 || response.status === 403) {
    throw new SarvamError("SARVAM_AUTH", "Sarvam rejected the API key for this request.", response.status);
  }
  if (response.status === 429) {
    throw new SarvamError("SARVAM_RATE_LIMIT", "Sarvam rate limit reached. Try again in a moment.", 429);
  }
  let detail = "";
  try {
    detail = (await response.text()).slice(0, 300);
  } catch {
    detail = "";
  }
  throw new SarvamError(
    "SARVAM_UPSTREAM",
    `Sarvam request failed (${response.status})${detail ? `: ${detail}` : "."}`,
    response.status,
  );
}

async function readJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new SarvamError("SARVAM_BAD_RESPONSE", "Sarvam returned a response that was not JSON.", 502);
  }
}

// ---------------------------------------------------------------------------
// Document AI Parse
// ---------------------------------------------------------------------------

export interface ParseJobCreated {
  jobId: string;
  runId?: string;
  status: string;
}

export interface ParseJobStatus {
  status: "pending" | "running" | "completed" | "partially_completed" | "failed" | "rejected";
  pagesTotal?: number;
  pagesProcessed?: number;
  pagesSucceeded?: number;
  pagesFailed?: number;
}

interface RawParseBlock {
  block_id?: string;
  text?: string;
  layout_tag?: string;
  reading_order?: number;
}

interface RawParsePage {
  page_num?: number;
  status?: string;
  blocks?: RawParseBlock[];
}

interface RawParseDocument {
  filename?: string;
  page_count?: number;
  status?: string;
  partial?: boolean;
  warnings?: unknown;
  pages?: RawParsePage[];
}

interface RawParseResults {
  job_id?: string;
  type?: string;
  status?: string;
  usage?: { pages_total?: number; pages_processed?: number; pages_succeeded?: number; pages_failed?: number };
  documents?: RawParseDocument[];
}

function htmlTableToLines(text: string): string {
  if (!/<t[dr][\s>]/i.test(text)) return text;
  return text
    .replace(/<\/t[dh]>\s*/gi, " ")
    .replace(/<\/tr>\s*/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ")
    .trim();
}

export async function startParseJob(file: Blob, filename: string, contentType?: string): Promise<ParseJobCreated> {
  const form = new FormData();
  form.set("file", file, filename);
  form.set("language", "en-IN");
  form.set("output_format", "md");
  form.set("digital_text", "true");
  if (contentType) form.set("content_type", contentType);
  const response = await sarvamFetch("/doc-ai/v1/job/parse", { method: "POST", body: form }, 45_000);
  const data = await readJson<{ job_id?: string; run_id?: string; status?: string }>(response);
  if (!data.job_id) {
    throw new SarvamError("SARVAM_BAD_RESPONSE", "Sarvam Parse did not return a job id.", 502);
  }
  return { jobId: data.job_id, runId: data.run_id, status: data.status ?? "pending" };
}

export async function getParseJobStatus(jobId: string): Promise<ParseJobStatus> {
  const response = await sarvamFetch(`/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`, { method: "GET" }, 20_000);
  const data = await readJson<{
    status?: string;
    usage?: { pages_total?: number; pages_processed?: number; pages_succeeded?: number; pages_failed?: number };
  }>(response);
  const allowed = new Set(["pending", "running", "completed", "partially_completed", "failed", "rejected"]);
  const status = allowed.has(data.status ?? "") ? (data.status as ParseJobStatus["status"]) : "pending";
  return {
    status,
    pagesTotal: data.usage?.pages_total,
    pagesProcessed: data.usage?.pages_processed,
    pagesSucceeded: data.usage?.pages_succeeded,
    pagesFailed: data.usage?.pages_failed,
  };
}

export interface ParseTextResult {
  text: string;
  pages: number;
  pageCount: number;
  warnings: string[];
}

function resultsToText(data: RawParseResults): ParseTextResult {
  const warnings: string[] = [];
  const lines: string[] = [];
  let pages = 0;
  let pageCount = 0;
  for (const doc of data.documents ?? []) {
    pageCount += doc.page_count ?? doc.pages?.length ?? 0;
    if (doc.partial) warnings.push(`Document partially processed${doc.filename ? `: ${doc.filename}` : ""}.`);
    const rawPages = [...(doc.pages ?? [])].sort((a, b) => (a.page_num ?? 0) - (b.page_num ?? 0));
    for (const page of rawPages) {
      if (page.status === "failed") {
        warnings.push(`Page ${page.page_num ?? "?"} could not be read.`);
        continue;
      }
      pages += 1;
      const blocks = [...(page.blocks ?? [])].sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0));
      for (const block of blocks) {
        const text = htmlTableToLines(block.text ?? "").trim();
        if (text) lines.push(text);
      }
    }
  }
  return { text: lines.join("\n"), pages, pageCount: pageCount || pages, warnings };
}

export async function fetchParseText(jobId: string): Promise<ParseTextResult> {
  const response = await sarvamFetch(
    `/doc-ai/v1/job/${encodeURIComponent(jobId)}/results`,
    { method: "GET", headers: { "Accept-Encoding": "gzip" } },
    45_000,
  );
  const data = await readJson<RawParseResults>(response);
  const result = resultsToText(data);
  if (!result.text.trim()) {
    throw new SarvamError("SARVAM_BAD_RESPONSE", "Sarvam Parse returned no text for this document.", 502);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Chat + Decisions
// ---------------------------------------------------------------------------

interface ChatResponse {
  choices?: { message?: { content?: string } }[];
}

/** One JSON-mode chat completion. Returns parsed JSON or null when the model did not emit JSON. */
export async function chatJSON<T>(options: {
  system: string;
  user: string;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<T | null> {
  const response = await sarvamFetch(
    "/v2/chat/completions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "sarvam-105b",
        messages: [
          { role: "system", content: options.system },
          { role: "user", content: options.user },
        ],
        temperature: 0,
        max_tokens: options.maxTokens ?? 2500,
        response_format: { type: "json_object" },
      }),
    },
    options.timeoutMs ?? 30_000,
  );
  const data = await readJson<ChatResponse>(response);
  const content = data.choices?.[0]?.message?.content;
  if (!content) return null;
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(content.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

export interface DecisionResult {
  choice: string;
  confidence: number;
  probabilities: Record<string, number>;
}

/** Sarvam Prism typed choice decision. Returns null when the API is not available. */
export async function decideChoice(options: {
  state: string;
  instructions: string;
  criteria: Record<string, string>;
  timeoutMs?: number;
}): Promise<DecisionResult | null> {
  const response = await sarvamFetch(
    "/v2/systemone",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "sarvam-prism",
        state: options.state,
        questions: {
          intent: {
            type: "choice",
            instructions: options.instructions,
            criteria: options.criteria,
          },
        },
      }),
    },
    options.timeoutMs ?? 15_000,
  );
  const data = await readJson<{
    answers?: { intent?: { choice?: string; confidence?: number; probabilities?: Record<string, number> } };
  }>(response);
  const answer = data.answers?.intent;
  if (!answer?.choice) return null;
  return {
    choice: answer.choice,
    confidence: answer.confidence ?? 0,
    probabilities: answer.probabilities ?? {},
  };
}

// ---------------------------------------------------------------------------
// Speech
// ---------------------------------------------------------------------------

export interface TranscriptionResult {
  transcript: string;
  languageCode: string | null;
}

export async function transcribeAudio(
  audio: Blob,
  filename: string,
  languageCode: string,
  codec?: string,
): Promise<TranscriptionResult> {
  const form = new FormData();
  form.set("file", audio, filename);
  form.set("model", "saaras:v4");
  form.set("language_code", languageCode);
  form.set("mode", "transcribe");
  if (codec) form.set("input_audio_codec", codec);
  const response = await sarvamFetch("/speech-to-text", { method: "POST", body: form }, 45_000);
  const data = await readJson<{ transcript?: string; language_code?: string | null }>(response);
  if (!data.transcript || !data.transcript.trim()) {
    throw new SarvamError("SARVAM_BAD_RESPONSE", "Sarvam could not transcribe any speech from this audio.", 422);
  }
  return { transcript: data.transcript.trim(), languageCode: data.language_code ?? null };
}

const SPEAKERS: Record<string, string> = {
  "en-IN": "simran_en_customer",
  "hi-IN": "shubh_hi_customer",
  "bn-IN": "roopa_bn_conversational",
  "gu-IN": "bhavik_gu_conversation",
  "kn-IN": "chaitra_kn_narration",
  "ml-IN": "anagha_ml_companion",
  "mr-IN": "ishita_mr_conversational",
  "od-IN": "ashis_or_customer",
  "pa-IN": "harpreet_pa_narration",
  "ta-IN": "meenakshi_ta_narration",
  "te-IN": "kavitha_te_narration",
};

export interface SpeechResult {
  audioBase64: string;
  mimeType: string;
}

export async function synthesizeSpeech(text: string, languageCode: string): Promise<SpeechResult> {
  const speaker = SPEAKERS[languageCode] ?? SPEAKERS["en-IN"];
  const response = await sarvamFetch(
    "/text-to-speech",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: text.slice(0, 2500),
        language_code: languageCode,
        speaker,
        model: "bulbul:v4-flash",
        output_audio_codec: "wav",
        speech_sample_rate: 22050,
        enable_preprocessing: true,
      }),
    },
    45_000,
  );
  const data = await readJson<{ audios?: string[] }>(response);
  const audioBase64 = data.audios?.[0];
  if (!audioBase64) {
    throw new SarvamError("SARVAM_BAD_RESPONSE", "Sarvam returned no audio for this text.", 502);
  }
  return { audioBase64, mimeType: "audio/wav" };
}
