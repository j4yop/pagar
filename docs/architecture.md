# Pagar architecture

**Status:** as built on 29 Dec 2026. India-only, INR-only, no database.

## 1. Data flow

```
                         ┌──────────────────────────────────────────────┐
                         │ Browser (Next.js 16 / React 19, client)      │
                         │ no localStorage, no document persistence    │
                         └───────────────┬──────────────────────────────┘
                                         │ multipart upload / sample PDF
                                         ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ POST /api/doc/submit                                                         │
│  • validate type/size (PDF, JPG, PNG, DOCX; ≤10 MB)                           │
│  • key present  → Sarvam Document AI Parse job                                │
│  • key absent   → unpdf local text layer (born-digital PDF only)              │
│  • Parse failure for a PDF → local text layer fallback                       │
└───────────────┬──────────────────────────────────────────────────────────────┘
                │ { mode: "sarvam", jobId }  or  { mode: "local", text }
                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ GET /api/doc/result?jobId=…                                                  │
│  • status pending/running → 202                                              │
│  • completed/partially_completed → blocks sorted page + reading_order → text │
│  • failed/rejected → honest error, manual entry offered                       │
└───────────────┬──────────────────────────────────────────────────────────────┘
                │ parsed text
                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ POST /api/doc/interpret                                                      │
│  1. India-only jurisdiction gate (text; refuse non-INR/non-Indian markers)   │
│  2. doc type detect / hint                                                   │
│  3. deterministic fields: month, state/UT, earnings, PF/ESI/PT/TDS, net,    │
│     CTC, fixed, variable, bonus, employer PF, gratuity, monthly break-up     │
│  4. offer clauses: deterministic candidates + optional Sarvam 105B candidates│
│     → every quote verified against parsed text → rejected quotes dropped     │
│  5. return fields + confidence + warnings + verified clause records          │
└───────────────┬──────────────────────────────────────────────────────────────┘
                │ editable extraction
                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ Browser confirm form (same engine for upload and manual entry)              │
│  auditPayslip() / decodeOffer() / evaluateClauses() — integer paise, no LLM  │
│  jurisdiction check again at manual/confirmed submit                         │
└───────────────┬──────────────────────────────────────────────────────────────┘
                │
                ├──► Report UI: clear vs likely, full math, rule ID, source
                ├──► HR action pack: selected findings → email, follow-up, evidence
                └──► POST /api/voice/ask: compact findings + question only
```

## 2. Trust boundaries

| Boundary | Rule |
|---|---|
| Client → server | File upload over TLS; server validates type and size; no auth needed; no upload is stored. |
| Server → Sarvam | Server-only `SARVAM_API_KEY`; never exposed via `NEXT_PUBLIC_` or a response. |
| Text → LLM | Document text is PII-redacted first (`src/lib/privacy.ts`). Only offer clause candidates use text LLM. |
| Voice → LLM | No document text is accepted by `/api/voice/ask`; only compact finding facts (id, title, severity, result, explanation, rule, amount text). |
| LLM → money | The LLM never computes. Clause findings are evaluated by the deterministic engine. Voice answers must pass a numeric guard against the context or are replaced by the deterministic readout. |
| Storage | No database, no upload bucket, no cache, no document/result logs. The tab is the session; Clear session removes state. |

## 3. API contracts

### `POST /api/doc/submit`

`multipart/form-data` with `file`.

200 with Document AI configured:

```json
{ "ok": true, "mode": "sarvam", "source": "document-ai", "jobId": "…", "status": "pending" }
```

200 with local PDF fallback:

```json
{ "ok": true, "mode": "local", "source": "local-text", "text": "…", "pages": 1, "warnings": [] }
```

Errors: `UNSUPPORTED_FILE` (415), `FILE_TOO_LARGE` (413), `OCR_NEEDS_SARVAM` (503), `NO_TEXT_LAYER` (422), `SARVAM_AUTH`/`SARVAM_UPSTREAM` (502/503).

### `GET /api/doc/result?jobId=…`

- `202` while pending/running.
- `200` with `{ text, pages, pageCount, warnings }` when complete.
- `502` on failed/rejected job.

### `POST /api/doc/interpret`

```json
{ "text": "parsed document text", "docType": "auto | payslip | offer" }
```

Returns `{ ok, docType, jurisdiction, fields, clauses, clauseRecords, clauseSource, documentText?, warnings }`.
Non-Indian text → `422 { code: "NON_INDIAN_DOCUMENT", message: "Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document." }`.

### `POST /api/voice/ask`

JSON:

```json
{ "question": "Why is my PF high?", "language": "en-IN", "context": { "kind": "payslip", "meta": {}, "findings": [] } }
```

Multipart: `audio`, `language`, `context` (JSON string).

Returns `{ ok, transcript, answer, citations, refusal, answerSource, audioBase64?, mimeType?, voiceConfigured, note? }`.
Audio without a configured key → `503 VOICE_NOT_CONFIGURED`, no fake transcript. Typed questions always work.

### `GET /api/health`

```json
{ "ok": true, "service": "pagar", "jurisdiction": "IN", "currency": "INR", "documentAi": "configured | manual-fallback", "voice": "configured | text-fallback" }
```

## 4. Why Parse, not Extract

Document AI **Parse** turns the page into text/blocks. Pagar then runs the same deterministic field extractor whether the text came from Sarvam OCR or a local PDF text layer. That keeps the audit reproducible and testable, and avoids a second model deciding amounts. Document AI **Extract** is not used in the live path; the schema would duplicate the deterministic extractor and make confidence harder to reason about.

## 5. Why no database

A salary document is sensitive. The app needs no account, history or saved report. All state is in memory in one browser tab. This makes the privacy claim provable: there is nowhere for a payslip to be retained after the request/tab ends. Sarvam Document AI job retention is governed by Sarvam's 8-day policy (see `docs/sarvam-api-notes.md`); Pagar does not copy the result into storage.

## 6. Fallback matrix

| Situation | What the user sees |
|---|---|
| No key, born-digital PDF | Local text extraction works; source badge says “Local PDF text layer”. |
| No key, image/DOCX | 503 `OCR_NEEDS_SARVAM`; manual entry works. |
| Key present, Parse fails on PDF | Local text fallback with a warning. |
| Key present, 105B clause extraction fails | Deterministic clause records; warning shown; no fake clauses. |
| Key present, LLM voice answer fails guard | Deterministic grounded answer; UI says the model wording was replaced. |
| No key, voice | 503 for audio; typed grounded answer works; UI explains the key requirement. |
| Non-Indian document | 422 with the exact India-only refusal; no field mapping. |

## 7. Test coverage

`pnpm test` runs 161 tests across the engine, extraction, API handlers, privacy, action pack and voice grounding. `tests/india-only.test.ts` enforces no US/California/USD/US-state fallback in `src/lib/engine` and `src/lib/rules` and scans for sample strings in the engine. `tests/api.test.ts` exercises the real route handlers with the synthetic PDFs and a non-Indian refusal fixture.
