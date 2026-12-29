# Sarvam API notes — verified 29 Dec 2026

Sources were read from `https://docs.sarvam.ai` (`.md` versions) on 29 Dec 2026. The implementation follows the current docs, not training-memory payloads.

## Authentication and base URL

- Base URL: `https://api.sarvam.ai`
- Header: `api-subscription-key: $SARVAM_API_KEY` on every endpoint.
- `Authorization: Bearer` is for speech/text/chat/translation auth, **not** Document AI. Pagar uses the subscription header everywhere.
- Missing/bad key: `403` for speech/text/chat, `401` for `/doc-ai/v1`.
- Key lives server-side only. `src/lib/sarvam/client.ts` is the only reader.

## Document AI Parse

Submit:

```
POST https://api.sarvam.ai/doc-ai/v1/job/parse
Content-Type: multipart/form-data
fields: file, language=en-IN, output_format=md, digital_text=true, content_type?
```

- Language must be `language` (not `language_code`).
- `output_format` uses `md` (not `markdown`).
- `digital_text=true` reads a born-digital text layer; leave it for OCR.
- Limits: ≤20 pages/request. Formats PDF/JPEG/PNG/TIFF/DOCX.
- Response: `{ job_id, status: "pending", run_id }`.
- Pricing: Parse ₹0.50/page.

Status:

```
GET /doc-ai/v1/job/<JOB_ID>/status
→ status: pending | running | completed | partially_completed | failed | rejected
→ usage.pages_total / pages_processed / pages_succeeded / pages_failed
```

Results:

```
GET /doc-ai/v1/job/<JOB_ID>/results
Accept-Encoding: gzip
→ { documents: [{ pages: [{ page_num, blocks: [{ text, layout_tag, reading_order, bbox_norm }] }] }] }
```

- Send `Accept-Encoding`/compressed; the endpoint may return gzip.
- Sort blocks by `page_num` then `reading_order` (Pagar does).
- Table blocks may contain HTML `<table>` in `text`; Pagar converts rows to lines for the extractor.
- Before a terminal status the endpoint returns `409`; Pagar treats that as “still running”.
- Alternative outputs: `/download-url` (presigned ZIP with `.md`, `manifest.json`, per-page metadata) or `/results?format=md`; Pagar uses the JSON blocks to avoid an unzip dependency.
- Document AI retention: 8 days per docs. Pagar does not persist results itself.

Document AI Extract was reviewed but is not in the live path. Extract uses `schema` as a JSON **string**, `language`, `mode` `basic` (₹1/page) or `advanced` (₹2.50/page), `output_format=json`; results return `result` + per-field `annotations`. Pagar uses Parse + its own deterministic extractor so audits are reproducible and testable with or without OCR.

## Speech to text — Saaras v4

```
POST /speech-to-text
multipart: file, model=saaras:v4, language_code=hi-IN, mode=transcribe
optional: input_audio_codec, timestamp_granularity, keyterms
```

- REST endpoint: audio up to 30 seconds.
- 22 Indian languages + English; `language_code=unknown` auto-detects.
- Response: `{ transcript, language_code, ... }`.
- Pagar sends ≤5 MB clips, sets `input_audio_codec` from the upload (`webm`, `wav`, `mp4`, `mp3`, `ogg`), and never stores the audio.
- Hindi/Bengali/Kannada/Malayalam/Marathi/Odia/Punjabi/Tamil/Telugu/Gujarati/English codes are used in the UI.

## Text to speech — Bulbul v4 Flash

```
POST /text-to-speech
JSON: {
  "text": "…",
  "language_code": "hi-IN",
  "speaker": "shubh_hi_customer",
  "model": "bulbul:v4-flash",
  "output_audio_codec": "wav",
  "speech_sample_rate": 22050,
  "enable_preprocessing": true
}
```

- Response: `{ audios: ["<base64 wav>"] }`.
- Text limit 2,500 chars.
- Speakers are model-specific and case-sensitive. Pagar maps one documented v4 Flash persona per language; changes to the catalog should be checked against the Voices guide.
- Odia uses `od-IN` on the REST TTS/STT endpoints (Realtime uses `or-IN`).

## Chat — Sarvam 105B

```
POST /v2/chat/completions
JSON: {
  "model": "sarvam-105b",
  "messages": [{ "role": "system", "content": "…" }, { "role": "user", "content": "…" }],
  "temperature": 0,
  "max_tokens": 600,
  "response_format": { "type": "json_object" }
}
```

- OpenAI-compatible shape; `choices[0].message.content` holds the answer.
- `reasoning_effort` exists on some reasoning models; Sarvam 105B is not used as a reasoning model here.
- Used only for (a) offer clause candidates with verbatim quotes and (b) phrasing a grounded voice answer. It never calculates money.

## Decisions — Sarvam Prism

```
POST /v2/systemone
JSON: {
  "model": "sarvam-prism",
  "state": "Question + compact finding facts",
  "questions": {
    "intent": {
      "type": "choice",
      "instructions": "Which finding is the user asking about?",
      "criteria": { "pf": "PF over-deducted…", "overview": "General summary" }
    }
  }
}
```

- Response: `answers.intent.{choice, confidence, probabilities}`.
- Pagar only accepts a choice if it is one of the supplied finding IDs (or `overview`) and confidence ≥0.45; otherwise the deterministic keyword router decides.
- Out-of-scope questions are refused before the decision call.

## Models not used

- Translation (Mayura/Sarvam Translate): not needed; voice answers are generated in the target language directly.
- Voice cloning, Dictate, Samvaad/telephony: out of scope.
- Document AI Extract: reviewed, not in the audit path (see above).

## Environment

```bash
# ~/.env or Vercel production environment — never committed
SARVAM_API_KEY=…
```

`vercel env add SARVAM_API_KEY production` (paste at the prompt) then redeploy. `/api/health` reports `documentAi` and `voice` as configured/fallback without revealing the key.
