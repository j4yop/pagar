# Pagar (पगार) — the India-only salary-truth agent

**Your offer says ₹12 LPA. What actually reaches your bank — and is your payslip following Indian labour law?**

Pagar reads an Indian offer letter or payslip, computes the real in-hand salary and statutory deductions with a deterministic, cited rule engine, flags the clauses that can cost you later, writes the HR email for you, and explains it by voice in Indian languages.

Built for the **Sarvam Year-End Hackathon** · Track: **Save More Money** · **Live app:** <https://pagar-main-ec61.vercel.app> · **Repo:** <https://github.com/j4yop/pagar> · **68-second demo:** <https://pagar-main-ec61.vercel.app/pagar-demo.mp4>

> **Live build:** the full payslip/offer → confirm → audit → HR action pack flow works without a login. The three synthetic PDFs go through the same live `/api/doc/submit` pipeline as a user upload. Document AI parsing and speech are switched on automatically when the server has `SARVAM_API_KEY`; without it, born-digital PDFs use the local text layer, typed grounded Q&A still works, and the UI says exactly what needs the key instead of faking success.

---

## Try it in 60 seconds

1. Open the live URL.
2. Click **Run sample** on **Payslip B · Delhi** (or drop your own PDF).
3. Confirm what Pagar read, then check the report:
   - **Clear over-deduction this month** — only error-level, arithmetic-backed findings.
   - **Likely statutory gap / year** — the 50% wage-rule impact, kept separate.
   - **Needs confirmation** — grey areas with no rupee claim.
4. Open **Show the math and rule source** on any finding: formula, inputs, rule ID, effective date and source link.
5. Open the **HR action pack**, select findings, copy the email, follow-up and evidence checklist. Nothing is sent automatically.
6. Click **Ask Pagar about this report** and type a question. Out-of-scope questions are refused. With the Sarvam key configured, the same panel supports microphone input and spoken answers in 11 languages.

---

## Screens

<img src="docs/screenshots/desktop-report-payslip.jpg" alt="Payslip audit report with clear over-deduction and likely statutory gap" width="100%" />

<img src="docs/screenshots/desktop-report-offer.jpg" alt="Offer decode with CTC anatomy and 0/50/100% variable scenarios" width="100%" />

<img src="docs/screenshots/desktop-voice.jpg" alt="Grounded voice panel with finding citation" width="42%" /> <img src="docs/screenshots/mobile-report-payslip.jpg" alt="Payslip report on a 390px mobile screen" width="42%" />

---

## Why Pagar is different

1. **Current Indian statutory rules, not stale formulas** — Four Labour Codes, the 50% wage rule, EPF ceiling ₹25,000 from 17 Sep 2026, the September 2026 split month, ESI ceiling ₹21,000, state professional tax including February top-ups, gratuity 15/26, and a labelled FY 2026-27 TDS sanity check.
2. **A deterministic audit, not an estimate** — every rupee comes from an integer-paise rule engine with inputs, formula, rule ID, effective date and source. The LLM never does arithmetic.
3. **Clear vs likely, never blurred** — only error-level over-deductions sum into money you can question today. The 50% retirement gap is shown separately as `likely`.
4. **A next step, not a score** — a copy-ready HR email, follow-up and evidence checklist quoting the payslip line, rule, date and rupee gap.
5. **Grounded voice, not a salary chatbot** — the question routes to a finding ID, the answer may only reuse numbers already in the audit, and a numeric guard discards any invented rupee amount.
6. **Privacy by default** — no database, no document logs, no final-answer cache; PII is redacted before any text LLM; **Clear session** wipes the tab.

### India-only by design

| | Pagar uses | Pagar never uses |
|---|---|---|
| **Law** | Code on Wages 2019, Code on Social Security 2020, Code on Industrial Relations 2020, Code on OSH 2020, Payment of Gratuity Act 1972 (as carried into the Code), state Professional Tax Acts, Income-tax Act 2025 (TDS sanity only), Indian Contract Act 1872 | US/California law, FLSA, IRS, FICA, W-2, 401(k), US states |
| **Money** | INR (₹), integer paise, Indian grouping (`₹1,00,000`) | USD, `$`, US grouping |
| **Place & people** | Indian states and UTs, Indian payroll documents, 10 Indian languages + English | US states, US pay stubs, non-Indian payroll |
| **Wrong document** | Clear refusal: *"Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document."* | Silently mapping a US document onto Indian rules |

A keyless test enforces the rule pack and engine. See [`docs/rule-sources.md`](docs/rule-sources.md) and the archived spec [`research/feature-addendum-20261229.md`](research/feature-addendum-20261229.md).

---

## What is live

| Feature | Status on this deployment |
|---|---|
| **F2 Payslip Truth audit** | **Live.** Sample and fresh PDFs, confirm/edit, deterministic audit, clear vs likely totals, full finding math and sources. |
| **F1 Offer Truth decode** | **Live.** CTC anatomy, 0/50/100% variable scenarios, monthly fixed pay, employer cost, verified clause cards. |
| **F3 50% wage-rule check** | **Live.** Deemed-wage floor, PF/gratuity impact, labelled `likely`; never added to the clear total. |
| **F4 Clause risk decoder** | **Live.** Verified verbatim quotes; deterministic rules always run, Sarvam 105B adds candidates when the key is configured, and unverified quotes are dropped. |
| **F9 Grounded voice Q&A** | **Typed path live without a key.** Microphone (Saaras v4) and spoken answers (Bulbul v4 Flash) switch on with `SARVAM_API_KEY`; Prism routes intents, 105B phrases the answer, and the numeric/citation guard stays deterministic. |
| **F10 HR action pack** | **Live.** Payslip query, offer clarification, follow-up and evidence checklist; copy/download/`mailto` only, never auto-send. |
| **F12 Privacy-by-default** | **Live.** No database or document logs, PII redaction, clear-session, `/privacy` disclosure. |
| **Document AI Parse** | **Wired and live when configured.** Parse handles scans/images/DOCX; without a key, born-digital PDFs fall back to a local text layer and images/DOCX return an honest 503 with manual-entry guidance. |
| **F5 Offer ↔ payslip match (P1)** | **Roadmap only.** Not built as a fake button. |

### Honest key behaviour

- **With `SARVAM_API_KEY`:** Sarvam Document AI Parse for uploads, Sarvam 105B for clause candidates, Saaras v4 STT, Prism decisions, Sarvam 105B wording and Bulbul v4 Flash TTS.
- **Without it:** local PDF text extraction (born-digital PDFs), deterministic clause extraction, typed grounded Q&A with the deterministic readout. The health endpoint reports `documentAi: "manual-fallback"` and `voice: "text-fallback"`.

No Sarvam key is ever shipped to the browser.

---

## Architecture

```
Browser (Next.js 16 App Router + React 19 + Tailwind v4)
  ├─ upload / sample PDF ──► POST /api/doc/submit
  │                            Sarvam Document AI Parse, or local PDF text layer
  ├─ poll job ─────────────► GET /api/doc/result
  ├─ India gate + fields ──► POST /api/doc/interpret
  │                            jurisdiction → deterministic extraction → clause records
  ├─ confirm fields ───────► pure engine in the browser (integer paise, no DB)
  │                            auditPayslip / decodeOffer / evaluateClauses
  ├─ HR action pack ───────► build email from selected findings (copy only)
  └─ ask a question ───────► POST /api/voice/ask
                               Saaras v4 → Prism → 105B → numeric/citation guard → Bulbul v4 Flash
                               typed fallback works without a key
```

- **No database / no upload bucket / no result cache.** Request text lives in the request and the browser tab; **Clear session** removes it.
- **Async submit → status → result** keeps Vercel functions short; no document is persisted between requests.
- **Server-only key.** `SARVAM_API_KEY` is read only in `src/lib/sarvam/client.ts`; no `NEXT_PUBLIC_` secret.
- **India gate before interpretation.** A non-INR/non-Indian document is refused before fields are mapped.
- **The LLM never calculates.** Clause extraction only proposes quotes; the deterministic engine evaluates risks. Voice answers pass a numeric guard against the audit context.

More detail: [`docs/architecture.md`](docs/architecture.md) · Sarvam endpoints actually used: [`docs/sarvam-api-notes.md`](docs/sarvam-api-notes.md).

---

## Repository map

| Path | What it is |
|---|---|
| `src/lib/engine/` | Pure deterministic India payroll engine (PF, ESI, PT, TDS sanity, 50% rule, payslip audit, offer decode, clause risks) |
| `src/lib/rules/` | Dated, cited rule pack; Indian states/UTs; non-Indian denylist |
| `src/lib/extract/` | Deterministic payslip/offer field extraction and clause candidates; local PDF reader |
| `src/lib/sarvam/` | Server-only Sarvam client and verified 105B clause extraction |
| `src/lib/voice.ts` | Routing, deterministic grounded answers, numeric/citation guard |
| `src/lib/action-pack.ts` | HR email, follow-up and evidence list |
| `src/lib/privacy.ts` | India-specific PII redaction |
| `src/app/api/` | Health, document submit/result/interpret, voice ask |
| `src/components/` | Upload/confirm/report/action-pack/voice UI |
| `public/samples/` | Three synthetic PDFs, clearly labelled, generated by `scripts/make-samples.py` |
| `public/pagar-demo.mp4` | 68-second captioned product demo recorded against the live app |
| `tests/` | 161 tests: engine, extraction, API routes, privacy, action pack, voice grounding, India-only/anti-hardcode scans |
| `docs/` | Architecture, rule sources, Sarvam notes, test matrix, demo script |
| `research/` | Archived product/council decision record (not imported by the app) |

---

## Local development

Requirements: Node 24+, pnpm 12+.

```bash
pnpm install
cp .env.example .env.local     # optional: add SARVAM_API_KEY for Document AI + speech
pnpm dev                       # http://localhost:3000
```

Checks:

```bash
pnpm test        # 161 tests
pnpm typecheck
pnpm lint
pnpm build
pnpm smoke       # live checks against the deployed URL (PAGAR_URL to override)
```

Regenerate the synthetic sample PDFs (requires a Chromium binary):

```bash
python3 scripts/make-samples.py
```

Deploy on Vercel; add `SARVAM_API_KEY` as a server-only production environment variable and redeploy. Never commit `.env.local` and never prefix the key with `NEXT_PUBLIC_`.

---

## Credits and provenance

- New repo and new product for the Sarvam Year-End Hackathon (29–30 Dec 2026).
- Builds on the builder's earlier India payroll work (`j4yop/payhaq`) only as cited inspiration for Indian rules; Pagar's engine is written fresh in TypeScript. No pre-pivot US/California research notes are used or copied.
- Sarvam usage: Document AI Parse, Sarvam 105B, Saaras v4 STT, Prism Decisions, Bulbul v4 Flash TTS. All model IDs and endpoints follow the current docs — see [`docs/sarvam-api-notes.md`](docs/sarvam-api-notes.md).
- Statutory sources are listed in [`docs/rule-sources.md`](docs/rule-sources.md).
- Pagar is not a law firm and does not give legal, tax or investment advice. Findings show the rule, source, effective date and confidence so the user can confirm with payroll or a professional.

**License:** MIT.
