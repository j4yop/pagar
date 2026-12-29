# Pagar — Stage-Wise Build Workflow

**Project:** Pagar (पगार) — the India-only salary-truth agent
**Track:** Save More Money · Sarvam Year-End Hackathon
**Deadline:** 30 Dec 2026, 00:00 IST (29 Dec 18:30 UTC)
**Workflow baseline:** 29 Dec 2026, 18:20 IST — **about 5 h 40 min left**
**Repo:** <https://github.com/j4yop/pagar> · **App:** <https://pagar-main-ec61.vercel.app>

This is the operating plan for the build, not a wishlist. Every stage has a deliverable and a gate. **A stage is done only when its gate passes on `main` and, where relevant, on the deployed URL.** If the clock slips, use the cut order at the end — never cut tests, live deploy, privacy, video, or submission.

---

## 0. The contract (do not drift)

### 0.1 What Pagar is

Offer letter or payslip in → **real in-hand + statutory audit + clause traps + HR action pack + grounded voice explanation** out.

| P0 feature (frozen) | What the user gets |
|---|---|
| **F2 Payslip Truth audit** | Deterministic audit of one payslip: net arithmetic, PF, ESI, professional tax, gratuity, TDS sanity, duplicate/unexplained deductions; every finding has severity, ₹ amount, formula, rule ID, effective date, source link |
| **F1 Offer Truth decode** | CTC → real first-year cash; fixed vs variable vs one-time vs employer cost; take-home at 0 / 50 / 100% variable; joining bonus, bond, notice, probation, non-compete |
| **F3 50% wage-rule check** | Basic+DA below 50% of total remuneration → deemed-wage floor and quantified PF + gratuity impact, labelled `likely` |
| **F4 Clause risk decoder** | Verbatim clause quotes, obligation risk, and the exact question to ask HR — never an enforceability verdict |
| **F9 Grounded voice Q&A** | Voice or text question in an Indian language / English → answer from the audit JSON only, citing finding IDs; refuses what the documents cannot answer |
| **F10 HR action pack** | Copy-ready email + follow-up + evidence checklist quoting the payslip line, rule, date and rupee gap; never auto-sends |
| **F12 Privacy-by-default** | No database, no document logs, no final-answer cache, PII redaction before text LLM, plain disclosure, clear-session button |

**P1 gate only (22:30–22:50 IST, only if P0 is green):** F5 Offer ↔ payslip match. Everything else is documented roadmap, not a disabled button. **Rejected:** generic salary chatbot, streaks/badges, EPFO login/passbook sync, AI salary roast, Form 16/AIS check, tax filing/investment advice, telephony/avatar, blockchain payslip vault.

### 0.2 India-only (hard rule)

- **Law:** Code on Wages 2019 + Central Rules 2026, Code on Social Security 2020, Code on Industrial Relations 2020, Code on Occupational Safety, Health and Working Conditions 2020, Payment of Gratuity Act 1972 (as carried into the Code), state Professional Tax Acts, Income-tax Act 2025 (TDS sanity only), Indian Contract Act 1872. **No US/California law, FLSA, IRS, FICA, W-2, 401(k) or US states — not even as a fallback.**
- **Currency:** INR (₹) only, integer paise, displayed with `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })` → **₹1,00,000**. No USD, no `$`, no `en-US` grouping.
- **Geography:** Indian states and UTs only; unknown state → `not_checked`. US states are never options.
- **Documents:** Indian offer letters and payslips in INR. A document with USD/`$`, a US state or US markers (SSN, W-2, 401(k), FICA, IRS) is refused with: *"Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document."*
- **Languages:** 10 Indian languages + English for voice (Saaras v4 understands 22 Indian languages + English).

**Enforced by tests, not promises:** `tests/india-only.test.ts` asserts the rule pack, engine and UI fixtures contain no US/California law, USD/`$` currency, or US states; all fixtures format ₹ with `en-IN`; a non-INR fixture is refused. Only PayHaq's India rules (`payhaq/src/payhaq/rules`) may be referenced as an attributed inspiration — **nothing from `payhaq/research/` is copied**.

### 0.3 Anti-hardcoding contract

1. The three synthetic sample PDFs are posted to the **same `/api/doc/*` pipeline** as a user upload. No sample branch, no precomputed report, no final-result cache.
2. Every rupee output is computed by the deterministic engine from confirmed inputs and a dated rule in the rule pack. **The LLM never does arithmetic.**
3. Every finding is serializable: `rule_id`, inputs, formula, result, `source_url`, `effective_from`, confidence, severity (`error` / `likely` / `verify` / `ok` / `not_checked`).
4. Only clear `error` findings sum into **"Clear over-deduction this month"**. `likely` items are separate; `verify` items carry no rupee claim.
5. Unknown state, unknown month or grey zone → `not_checked` / `verify`, never guessed.
6. Clause quotes and voice citations are verified; unmatched quotes are discarded.
7. If Sarvam Parsing/Extraction fails, manual entry runs the **same** engine. No fake success states.
8. `grep` for sample names/amounts inside `src/lib/engine` and `src/lib/rules` returns nothing.
9. No database, no upload/document content in logs, no secrets in the repo or client bundle.

### 0.4 Success = P0 definition of done

- [ ] Public live URL opens in incognito mobile + desktop, no login, no builder key.
- [ ] Sample offer and both sample payslips run through Document AI Parse + Extract and show the expected findings; a freshly uploaded synthetic PDF also works.
- [ ] Manual entry produces the same audit when Document AI or the network fails.
- [ ] Every finding shows severity, ₹ amount, formula, rule ID, effective date and source URL; clear vs likely totals are separate.
- [ ] 50% test matches the worked example: ₹840/month PF each side, ₹4,038/year gratuity, ₹24,198/year total retirement; September 2026 split-month test matches ₹2,360 / ₹2,080.
- [ ] Offer decode shows CTC breakdown, first-year in-hand at 0/50/100% variable, verified clause quotes.
- [ ] HR action pack copies with real findings; follow-up and evidence list included; nothing auto-sends.
- [ ] Voice question in at least one Indian language returns a grounded answer with a finding citation and audio; unrelated question is refused; typed fallback works.
- [ ] No database, no document content in logs, PII redaction in place, clear-session works.
- [ ] `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build` green; India-only test passes; no sample strings in engine/rules.

---

## 1. Architecture at a glance

```
Browser (Next.js 16 App Router + React 19 + Tailwind v4, TypeScript)
  ├─ upload / sample PDF ──► POST /api/doc/submit      (server: validate, start Sarvam Parse + Extract jobs)
  │                          POST /api/doc/status      (poll job status — short request)
  │                          POST /api/doc/result      (fetch parse text + extract JSON + confidence)
  ├─ confirm fields + state ─► pure engine on confirmed inputs (client or server, no DB)
  │     ├─ payslip audit, 50% rule, offer decode, clause rules, action pack
  │     └─ findings JSON ──► report UI + HR action pack
  ├─ ask a question ───────► POST /api/voice/ask
  │     Saaras v4 (STT) → Prism (intent/finding route) → Sarvam 105B (grounded wording) → Bulbul v4 Flash (TTS)
  │     + deterministic numeric guard + citation check; text fallback
  └─ no persistence: session state only; "Clear session" wipes everything

Server (Vercel Functions, Node runtime, server-only key SARVAM_API_KEY)
  ├─ /api/doc/*   — Sarvam Document AI (Parse + Extract)
  ├─ /api/voice/* — Sarvam speech + decisions + LLM
  └─ /api/health  — { ok, service: "pagar", jurisdiction: "IN", currency: "INR" }
```

**Why async submit/poll/result:** Vercel functions stay short; no upload buffer or database; the browser polls like a real job. **Why no DB:** nothing sensitive to leak; privacy is provable. **Why the rule pack is data:** dated, cited, testable, and easy to challenge in review.

### Target repository layout

```
pagar/
├─ README.md                     # live URL, product, architecture, India-only, test matrix, credits
├─ WORKFLOW.md                   # this plan
├─ .env.example                  # SARVAM_API_KEY=  (never commit .env)
├─ docs/
│  ├─ architecture.md            # data flow + API contracts (write during Stage 2)
│  ├─ rule-sources.md            # every rule, effective date, source, confidence
│  ├─ test-matrix.md             # reproducible checks for judges
│  └─ demo-script.md             # 2:30 shot list
├─ research/                     # archived product/council decision record (not imported by app)
├─ public/
│  ├─ samples/                   # 3 synthetic PDFs — clearly labelled "SAMPLE"
│  └─ voice/                     # optional short sample audio
├─ scripts/
│  ├─ make-samples.py            # generates the 3 PDFs from HTML (₹ glyph safe)
│  └─ smoke.mjs                  # live URL smoke checks
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                # landing + workspace (upload → confirm → report)
│  │  ├─ privacy/page.tsx
│  │  └─ api/
│  │     ├─ health/route.ts
│  │     ├─ doc/{submit,status,result}/route.ts
│  │     └─ voice/{ask,tts}/route.ts
│  ├─ components/                # uploader, confirm form, report, findings, clause cards, action pack, voice
│  ├─ lib/
│  │  ├─ engine/                 # pure deterministic TypeScript, integer paise
│  │  ├─ rules/                  # dated/cited rule pack + Indian states/UTs
│  │  ├─ format.ts               # INR en-IN + paise helpers
│  │  ├─ jurisdiction.ts         # India-only gate
│  │  ├─ privacy.ts              # PII redaction
│  │  ├─ sarvam/                 # server-only Sarvam clients
│  │  ├─ action-pack.ts          # HR email / follow-up / evidence
│  │  └─ voice.ts                # intent routing, grounding, numeric guard
│  └─ types/
└─ tests/
   ├─ engine.test.ts             # 30+ deterministic tests
   ├─ india-only.test.ts
   ├─ jurisdiction.test.ts
   ├─ action-pack.test.ts
   └─ voice-grounding.test.ts
```

**Stack already verified in this workspace:** Node 24.18, pnpm 12.9, Next.js 16.5.3 / React 19.3 / Tailwind 4.3, GitHub CLI logged in as `j4yop`, Vercel CLI logged in as `jay20gopal-5543`. Next.js 16 has breaking changes; read the relevant guide in `node_modules/next/dist/docs/` before writing route handlers, and check `AGENTS.md`.

---

## 2. Roles, cadence and hand-offs

| Role | Owns | Notes |
|---|---|---|
| **Builder (agent)** | Repo, engine, tests, APIs, UI, deploy, smoke checks, docs, video capture | Commits directly to `main` only when the stage gate is green |
| **Jay (human)** | Sarvam API key + Indus credits, final submission form, feedback, public post | **Never paste a key into chat or a file in the repo.** Put it in `~/.env` as `SARVAM_API_KEY=...` (chmod 600) or add it in Vercel project settings |
| **Shared** | Final live E2E, demo recording, submission receipt | Last 45 minutes |

**Operating rules**

- One stage at a time. Start the next only when the current gate passes.
- Commit format: `stage-N: <what passed>`; push to `main`; Vercel auto-deploys; verify the deployed URL before marking green.
- At each gate, report in chat: what works, what is blocked, what was cut. No silent scope creep.
- Timeboxes are hard. If a stage overruns by 10+ minutes, apply its cut rule.
- No commits after 23:15 IST except README/submission fixes; hard stop 23:45 IST.

---

## 3. Stage plan

### Stage 0 — Foundation, repo, env and live skeleton
**Baseline:** 18:15–18:35 IST (20 min) · **Status:** scaffold done, docs + push + deploy in progress

**Goal:** A public repo and a deployed Next.js skeleton exist before any product code.

**Tasks**
1. Create public repo `j4yop/pagar`; archive the curated research decision record under `research/` (raw scraped third-party data excluded).
2. Write `WORKFLOW.md` (this file), `.env.example`, root `README.md` (status: Stage 0).
3. Next.js/TS/Tailwind scaffold (already generated): remove boilerplate page; keep `next.config.ts` and generated `AGENTS.md`; add `/api/health`.
4. `git init -b main`; initial commit; push to GitHub.
5. Link Vercel (`vercel link --yes --project pagar`), deploy, confirm `/api/health` → `{"ok":true,"service":"pagar","jurisdiction":"IN","currency":"INR"}`.
6. Check whether `SARVAM_API_KEY` is present in `~/.env` **without printing it**; if missing, flag to Jay immediately (needed by Stage 2; deadline for key: **19:30 IST**).

**Files:** `README.md`, `WORKFLOW.md`, `.env.example`, `src/app/api/health/route.ts`, `.gitignore`.

**Gate G0**
- [ ] Public repo shows `main` with workflow + research archive.
- [ ] `pnpm lint && pnpm build` pass locally.
- [ ] Deployed `/api/health` returns 200 with `jurisdiction: "IN"` and `currency: "INR"`.
- [ ] `git grep` and repo tree contain no keys or `.env`.

**Cut rule:** If Vercel link blocks deploy, push repo first, debug deploy while starting Stage 1.

---

### Stage 1 — Rule pack + deterministic engine + tests (TDD)
**Timebox:** 18:35–19:30 IST (55 min)

**Goal:** All money logic is correct, pure, tested and India-only **before** any UI or model touches it.

**Tasks**
1. Add tooling: `pnpm add -D vitest` (and `zod` if used for runtime validation); scripts `test`, `typecheck` (`tsc --noEmit`), `check` (`lint + typecheck + test`).
2. **Money helpers first:** integer paise; parse `₹1,25,000.50`; format with `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`; round-half-up; tolerance rule = `min(₹2, 1%)` for PF/ESI/PT and exact ₹1 for net arithmetic.
3. **Rule pack as dated/cited data** (`src/lib/rules/`): every entry has `id`, `amount_paise` (no floats/strings for money), `effective_from`, `source_url`, `confidence`, `note`. Implement verified rules from addendum §6:
   - `WAGE_50_2019` — deemed wages floor, PF 12% each side ceiling-aware, gratuity 15/26 × extra, annual retirement total.
   - `PF_CEILING_2026_09_17` — ₹25,000 ceiling, 12% employee, 12% employer (EPS 8.33% capped), employer on actual-basis range; false-positive guardrails for <20-employee / excluded-employee cases (`pfApplicable` toggle, default from payslip).
   - `PF_SPLIT_2026_09` — only Sep 2026: 1–16 Sep ₹15,000 × 16/30 + 17–30 Sep ₹25,000 × 14/30; capped basis ₹19,666.67 → PF ₹2,360; ₹20,000 earner → basis ₹17,333.33 → PF ₹2,080.
   - `ESI_2026_11_21` — ceiling ₹21,000 (₹25,000 PwD), 0.75% employee; strict `error` only when both gross **and** Basic+DA clearly above ceiling; grey zone → `verify`, no rupee claim.
   - `PT_*` — Karnataka (₹200, ₹300 Feb, ≥₹25,000), Maharashtra (men / women schedules, optional gender → verify if unspecified), West Bengal, Andhra Pradesh / Telangana exact; Tamil Nadu reference-only (`verify`); no-PT states: Delhi `error`, others `likely`; unknown Indian state → `not_checked`; all 28 states + 8 UTs in the picker.
   - `GRATUITY`, `TDS_SANITY_2026_27` (slabs 0–4L nil, 4–8L 5%, 8–12L 10%, 12–16L 15%, 16–20L 20%, 20–24L 25%, >24L 30%; standard deduction ₹75,000; §87A rebate → zero up to ₹12L taxable; 4% cess; `verify` only, never `error`), `NET_ARITH`, `OFFER_CTC_ARITH`, clause thresholds.
4. **Engine modules (pure functions, zero React/network imports):**
   - `audit-payslip(input) → PayslipAudit` with three headlines: `netPay`, `clearOverDeductionPaise` (sum of error findings only), `likelyGapPaise` (separate). Heading example: `finding` objects with inputs/formula/result/source.
   - `decode-offer(input) → OfferDecode`: CTC components, fixed vs variable vs one-time vs employer cost, first-year cash at 0/50/100% variable, per-month in-hand estimate, CTC arithmetic and variable % check.
   - `checkWage50(input) → Finding`: exact addendum examples.
   - `evaluateClauses(extractedClauses) → ClauseFinding[]`: bond amount/duration/training-cost stated, clawback window/pro-rata/all-or-nothing/gross-vs-net, notice asymmetry, probation extension, non-compete post-employment (void under Indian Contract Act s.27), variable conditions, relocation, ESOP, BGV — obligation risk, never "illegal/legal".
   - `checkJurisdiction(text, fields) → { allowed: boolean; reason?: "NON_INDIAN_DOCUMENT" }`: refuses USD/`$` currency, US states, SSN, W-2, 401(k), FICA, IRS; accepts Indian docs (₹/INR/Rs.).
5. **Tests (write expectations from the addendum, then implement):** at least 35 tests across:
   - money formatting/parsing (`₹1,00,000`, `₹12,00,000`, paise math);
   - payslip A (Karnataka low-basic): arithmetic OK, PT ₹200 ok, clear over-deduction **₹0**, 50% finding `likely`, floor ₹25,000, extra ₹7,000, PF +₹840/mo each side, gratuity ₹4,038/yr, retirement ₹24,198/yr;
   - payslip B (Delhi error-laden): PF expected ₹3,000–₹3,600 vs ₹7,200 → over-deducted ₹3,600–₹4,200; ESI over-deducted ₹450; Delhi PT over-deducted ₹200; clear total ₹4,250–₹4,850/month; 50% ok at exactly 50%;
   - PF ceiling; Sep-2026 split month (₹2,360 and ₹2,080); ESI grey zone `verify` no rupee claim; PT KA Feb ₹300; MH women/men; WB/AP/TG; TN verify-only; no-PT state `likely`/Delhi `error`; unknown state `not_checked`;
   - net arithmetic mismatch `error`; offer CTC arithmetic; first-year cash at 0/50/100%; 50% offer example (floor ₹37,500, extra ₹7,500, gratuity +₹4,327/yr, PF +₹900/mo each side only on actual-basis assumption); TDS zero at ₹9L fixed and sanity at higher incomes; gratuity formula; tolerance edges;
   - jurisdiction gate (refuses US markers, accepts Indian forms); **India-only test** (no US/California law, USD/`$` currency, US states in rule pack/engine/fixtures; no sample names/amounts in engine/rules).
6. Update `docs/rule-sources.md` with every rule ID, date, URL and confidence/caveat (copy from addendum §6–§7, not invented).

**Gate G1**
- [ ] `pnpm test` green (35+ tests) and `pnpm typecheck` green.
- [ ] Payslip A, payslip B, offer and 50% worked examples match exactly.
- [ ] India-only + anti-hardcode tests green.
- [ ] Commit `stage-1: rule pack and deterministic engine`; push.

**Cut rule:** If over time, keep full PF/ESI/PT(KA/MH/Delhi)/50%/gratuity/TDS/offer arithmetic + all tests; trim optional state narratives, not tested numbers. Do not start Stage 2 with red tests.

**Do not:** no React imports in `src/lib/engine`, no `fetch`, no LLM, no `Math.round` on rupees in floats (use paise integers).

---

### Stage 2 — Synthetic sample PDFs + Document AI pipeline + confirm/manual form
**Timebox:** 19:30–20:25 IST (55 min) — **key deadline 19:30 IST**

**Goal:** A real PDF (bundled sample or upload) goes through Sarvam Document AI and comes back as editable fields; when Sarvam fails, manual entry gives the identical audit.

**Tasks**
1. **Read the Sarvam docs first** (don't guess payloads): Document AI Parse + Extract endpoints, auth header, job lifecycle, file limits, result shapes, pricing; save notes in `docs/sarvam-api-notes.md`. (Sources: `https://docs.sarvam.ai/api/api-guides-tutorials/document-ai/how-to/parse.md`, `.../extract.md`, `https://docs.sarvam.ai/doc-ai/getting-started/quickstart-api.md`.)
2. **Generate the 3 synthetic sample PDFs** from HTML templates with Chromium print-to-PDF so the ₹ glyph and Indian digit grouping render correctly. Mark every page: `SAMPLE — SYNTHETIC DOCUMENT, NOT A REAL PERSON OR COMPANY`.
   - Offer: Northstar Analytics Pvt. Ltd., Bengaluru, Associate Software Engineer, CTC ₹12,00,000 = fixed ₹9,00,000 (Basic ₹30,000 + HRA ₹15,000 + special ₹30,000 = ₹75,000/mo) + variable ₹1,96,692 (16.4%) + joining bonus ₹50,000 (all-or-nothing clawback 12 months) + employer PF ₹36,000 + gratuity ₹17,308; notice 90/30 days; probation 6 months extendable once; bond ₹1,50,000 / 24 months (no training cost stated); non-compete 12 months; BGV.
   - Payslip A (Karnataka, Nov 2026, low-basic): Basic ₹18,000 + HRA ₹9,000 + special ₹23,000 = ₹50,000; PF ₹2,160; PT ₹200; net ₹47,640.
   - Payslip B (Delhi, Nov 2026, error-laden): Basic ₹30,000 + HRA ₹15,000 + conveyance ₹15,000 = ₹60,000; PF ₹7,200; ESI ₹450; PT ₹200; no TDS; net ₹52,150.
   - Store in `public/samples/`; commit `scripts/make-samples.py`.
3. **Schemas + types:** one JSON schema for offer extraction, one for payslip extraction (fields: employer, employee name optional, month/year, state, earnings components, deductions, gross, net paid, PF basis/EPS, ESI, PT, TDS, gratuity, CTC, variable, bonus, notice, probation, bond, non-compete, quote snippets). Keep only fields the engine actually uses.
4. **Server routes** (Node runtime, server-only `SARVAM_API_KEY`):
   - `POST /api/doc/submit`: validate upload (≤10 MB; PDF/PNG/JPG/DOCX; reject others), call Sarvam Parse and Extract in parallel using the file bytes, return `{ parseJobId, extractJobId }`. Never log bytes/text/keys. If key missing → 503 with clear code `SARVAM_NOT_CONFIGURED` (client opens manual entry).
   - `POST /api/doc/status`: short poll for both jobs; returns status only.
   - `POST /api/doc/result`: fetch Parse markdown and Extract JSON + confidence + source locations; run a server-side sanity size cap; return `{ text, fields, confidence, locations }`. No storage/caching.
   - Client-driven polling with a 90s cap, one retry, named progress steps ("Reading document", "Extracting fields", "Checking rules"), and a visible "Enter manually" escape hatch at all times.
5. **Jurisdiction gate:** run `checkJurisdiction` on parsed text + extracted fields immediately after parse; if refused, show the exact India-only message and stop (never audit). Also check at manual-entry submit.
6. **Confirm form:** all extracted values editable; confidence badges; fields below threshold highlighted and required before audit; pay month, Indian state/UT dropdown (+ "Other / not sure"), PF applicability toggle, gender (optional, Maharashtra only), disability (optional, ESI PwD ceiling). Manual-entry mode uses the same form and same engine.
7. **Wire the engine:** confirm → build `PayslipInput` / `OfferInput` → `auditPayslip` / `decodeOffer` → report view. Sample cards fetch `/samples/<file>.pdf` and POST to `/api/doc/submit` — same path as upload, **no sample shortcut**.

**Gate G2**
- [ ] With key: sample offer + payslips upload and return Parse text + Extract JSON; console/network show real job IDs.
- [ ] A fresh synthetic PDF uploaded from disk completes the same pipeline.
- [ ] Manual entry produces the same report as the parsed sample (within identical confirmed fields).
- [ ] Disable key/fail API → clear error + manual path, no hang; no document text in server logs.
- [ ] `pnpm build` green; deployed `/api/health` still 200.

**Cut rule:** If Sarvam payload details block progress >10 min, ship manual-entry path + sample PDFs immediately, keep the `/api/doc/*` routes behind a working adapter and fix with docs; never fake a "Document AI" success in demo. If key still missing at 20:00, escalate to Jay and continue with manual path + mocked contract tests.

**Do not:** no `NEXT_PUBLIC_` key, no direct browser→Sarvam calls, no `localStorage` of document text, no sample string checks in server/engine.

---

### Stage 3 — Report UI: payslip audit + offer decode
**Timebox:** 20:25–21:10 IST (45 min)

**Goal:** A judge can go from PDF to a clear, trustworthy report in under 2 minutes on phone or laptop.

**Tasks**
1. **Landing + workspace** (`src/app/page.tsx`): plain-language hero ("Your offer says ₹12 LPA. What actually reaches your bank?"), two actions (**Check payslip** / **Decode offer**), sample cards labeled synthetic, privacy line ("No account. No database. Documents are processed for this session only."). Aesthetic: trust-first Indian fintech/editorial, warm paper background, deep ink text, one strong accent; readable ≥16px body; no generic purple-gradient AI slop.
2. **Flow shell:** tabs/steps Upload → Confirm → Report; persistent "Start over / Clear session"; visible progress states; keyboard + mobile accessible (focus states, labels, error text tied to inputs).
3. **Payslip report:**
   - Header: employer, month, state; **Net pay as received** + arithmetic status.
   - Headline cards: **Clear over-deduction this month** (₹ sum of `error` only, honest zero state "No clear over-deduction found") and **Likely statutory gap** (separate, not added; show monthly + annual).
   - Findings grouped by severity or ordered `error → likely → verify → ok → not_checked`; each card: title, rupee range, plain explanation, **Show the math** disclosure (inputs, formula, result), `rule_id`, effective date, source link, confidence, question to ask HR; 50% card highlighted with its numbers.
   - `not_checked` state visible but calm ("Professional tax not checked for this state"). Never hide uncertainty.
4. **Offer report:**
   - CTC breakdown table: fixed gross, variable (with %), joining bonus, employer PF, gratuity — clear that employer PF/gratuity are cost-to-company, not take-home.
   - **First-year in-hand at 0% / 50% / 100% variable**; monthly in-hand estimate; TDS sanity labeled `verify`; CTC arithmetic check.
   - Clause cards: quote, obligation summary, risk chip, question for HR; no legal verdict language.
5. **Polish pass:** responsive at 390 px, no horizontal page overflow (tables scroll inside wrappers), print stylesheet or copy summary optional, empty/error states, smooth but cheap motion (CSS only). Keep a `docs/screenshots/` set for README.

**Gate G3**
- [ ] Sample payslip A report shows ₹0 clear over-deduction + 50% likely card with ₹840/₹4,038/₹24,198.
- [ ] Sample payslip B report shows clear over-deduction ₹4,250–₹4,850 with PF, ESI, PT cards and math.
- [ ] Offer report shows CTC split, 0/50/100% first-year cash, clause cards, arithmetic check.
- [ ] Mobile 390 + desktop 1440 clean; 0 console errors; all source links real; deploy smoke passes.

**Cut rule:** Cut secondary motion and decorative illustration first; keep headline cards, show-the-math, citations, severity separation. If time is short, ship report below the confirm form without fancy routing.

---

### Stage 4 — Clause risk decoder + HR action pack + privacy
**Timebox:** 21:10–21:40 IST (30 min)

**Goal:** Findings become a next step a person can actually send, and privacy is visible and true.

**Tasks**
1. **Clause extraction (offer):** Sarvam 105B with strict JSON schema for clause candidates (`type`, `quote`, `extracted fields`), then **verify every quote is an exact substring of parsed text** (normalize whitespace only); discard unmatched. Engine applies thresholds and writes obligation/risk copy + HR question. If LLM fails, fall back to regex/keyword candidates + same substring check; if none, no clause cards (never invent).
2. **HR action pack** (`src/lib/action-pack.ts`, pure + tested): from findings generate:
   - email subject + body with greeting, payslip month/employer, each selected finding (payslip line, rule ID + effective date, rupee gap, request: correct and reissue revised payslip / confirm wage base), a polite deadline, closing; user can deselect items;
   - follow-up email (shorter, references original);
   - evidence checklist (payslip copy, offer letter, PF/ESI contribution view, employer response).
   - Copy button (clipboard) + download `.txt`; optional `mailto:` opens mail client; **never auto-sends**. All numbers come from findings, zero LLM arithmetic.
3. **Privacy page + behavior:**
   - `/privacy`: what stays in browser (confirmed fields, report, session), what goes to Sarvam (document to Document AI; parsed text/clauses to Sarvam LLM; voice audio to Saaras; answer text to Bulbul), what is never done (no database, no document logging, no final-answer cache, no selling, no account, no EPFO credentials).
   - PII redaction before any text LLM (`src/lib/privacy.ts`): PAN, Aadhaar (12-digit), UAN (12-digit), bank account numbers, IFSC, phone, email, addresses where practical → tokens; tests for each pattern and redaction before clause/voice payloads.
   - No `console.log` of request bodies/file names containing PII; error messages generic; client session state cleared by **Clear session** (revoke object URLs/audio too).
   - Add "Sarvam processing" disclosure on the upload step, plain language, with link to `/privacy`.
4. **Unit tests:** action-pack snapshot contains only finding numbers; redaction tests; clause quote verification rejects near-matches.

**Gate G4**
- [ ] Offer report shows verified clause cards with quote, risk, question; unmatched LLM quotes are dropped (test).
- [ ] HR email copies all selected findings with rule ID, date, rupee gap; follow-up + evidence list present; no auto-send code path.
- [ ] Privacy page accurate; PII redaction tests pass; clear session verified in browser; server logs clean.

**Cut rule:** If clause extraction is flaky, ship **rule-based clause candidates with exact substring quotes** (keyword patterns for bond/clawback/notice/probation/non-compete/variable) rather than fake LLM output. Never drop HR action pack or privacy.

---

### Stage 5 — Grounded voice Q&A (Sarvam's visible depth)
**Timebox:** 21:40–22:15 IST (35 min) — **key + credits needed**

**Goal:** Ask "Mera PF sahi kata hai?" in Hindi or Tamil (or any of 10 Indian languages + English) and hear an answer that cites the audit finding, not a hallucinated calculation.

**Tasks**
1. **Read current docs first** (payloads/models change): Speech-to-text REST (`saaras:v4` auto language; ≤30s audio per request), Decisions API / Prism for typed intent routing, Chat Completions V2 (`sarvam-105b`), Text-to-speech REST (`bulbul:v4` Flash; 10 Indian languages + English; base64 audio). Save exact shapes in `docs/sarvam-api-notes.md`.
2. **Flow (`POST /api/voice/ask`):**
   - Audio blob (webm/ogg/wav ≤30s; cap ~5 MB) or text question + compact `auditContext` (finding IDs, titles, severity, rupee figures, rule IDs, plus question language preference; no raw document text, no PII).
   - STT Saaras v4 → transcript + detected language (for text input, language from UI).
   - **Prism** classifies/routes intent to allowed finding IDs (e.g. `pf`, `esi`, `pt`, `wage50`, `net`, `offer_ctc`, `variable`, `bond`, `clawback`, `notice`, `non_compete`, `action`). If no allowed route / out-of-scope question (tax filing, investment advice, other company, "write a poem") → refuse in the user's language, no LLM arithmetic. If Prism fails, deterministic keyword/router fallback; if still unsure → refuse.
   - **Sarvam 105B** gets only routed findings JSON + user question + strict instruction: use only these figures, cite finding IDs, answer in user language, 1–3 sentences, no advice. Enforce response contract.
   - **Numeric guard (deterministic):** extract numeric tokens/₹ amounts from the answer and compare with the routed findings context; any unsupported rupee amount → discard LLM wording and use a deterministic finding readout/template instead. Every answer carries `citedFindingIds`; UI renders the matching finding card link/chip.
   - **Bulbul v4 Flash** speaks the verified answer in the detected/selected language; returns base64 audio; if TTS fails, show text + notice.
3. **Client UI:** voice panel on the report: mic button (hold/tap), quick-question chips derived from actual findings (e.g. "Why is PF deducted?", "What is the ₹4,250?"), language selector (English + 10 Indian languages), transcript, answer text, audio player, citation chips; typed question input as fallback; microphone-denied and STT-failure handling; visible "Answers come only from your audit" note.
4. **Tests:** numeric guard rejects unsupported rupee amount; refusal path for unrelated question; routing maps to allowed IDs only; response always cites at least one finding when answering; if no findings → "nothing to explain" refusal (not hallucination).

**Gate G5**
- [ ] Live voice question in at least one Indian language returns transcript + grounded answer + playable audio + cited finding; answer figures match finding card.
- [ ] Unrelated question is refused (in same language), text fallback works, mic-denied path works, TTS failure shows text.
- [ ] No raw document text or PII sent to 105B; payload verified in tests/dev.
- [ ] Deployed route works (env key set in Vercel production).

**Cut rule:** If voice STT/TTS is blocked >10 min by API shape or key, ship **typed grounded Q&A + TTS audio** (still Saaras on a bundled/short recording optional) and fix voice; never ship uncited LLM chat. If Prism is blocked, use deterministic router + 105B grounding + guard, document honestly in README which Sarvam pieces are used. P0 freeze is at 22:15 — do not let voice eat Stage 6.

---

### Stage 6 — P0 freeze + smoke tests
**Timebox:** 22:15–22:30 IST (15 min)

**Tasks**
1. Feature freeze: no new features in P0. Tag `git tag p0-freeze` and push.
2. Run locally: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
3. Deploy production (`vercel --prod` or push `main`); verify env vars present in production **without printing values**.
4. **Live smoke on clean incognito contexts (Playwright, mobile 390 + desktop 1440):**
   - `/api/health`; sample offer end-to-end; sample payslip A; sample payslip B; manual entry; HR copy; privacy/clear; voice Hindi question + refusal; USD/`$`/US-state fixture refused (if a test fixture is added, verify refusal); console errors = 0; page overflow = 0.
   - `scripts/smoke.mjs` hits health + sample paths and records results.
5. Walk the P0 definition of done checklist in §0.4; any red item → fix in Stage 7, **skip P1**.

**Gate G6:** §0.4 fully checked or explicit blockers listed; deployed URL stable; commit/tag pushed.

---

### Stage 7 — P1 gate (optional) or P0 hardening
**Timebox:** 22:30–22:50 IST (20 min) — **only if G6 is 100% green**

**Option A — F5 Offer ↔ payslip match (first choice):** user confirms an offer and a payslip in one session (or uploads both); deterministic compare: fixed gross offered vs payslip gross, variable paid vs promised, employer PF/gratuity in CTC vs actual, joining bonus presence; output mismatch cards with severity/question. No new model dependency; reuses two confirmed inputs + tests.
**Option B — F17 Exit-cost card:** at a chosen exit month, compute bond balance (if within bond period and training cost stated), joining-bonus clawback (pro-rata vs all-or-nothing using offer terms), notice shortfall/buyout (days × daily gross), relocation; show total and questions. Pure engine + tests.

**Gate G7:** new tests green; deployed smoke; no regression in P0; commit `stage-7: ...`; else `stage-7: hardened P0` commit with nothing fake added.

---

### Stage 8 — Final docs, demo video, deploy, submit
**Timebox:** 22:50–23:10 IST (20 min) + buffer; submit target **23:10 IST**, absolute latest 23:30 IST

**Tasks**
1. **README final:** one-line pitch, live URL, screenshots, 7 P0 features (and P1 if shipped), "Try it in 60 seconds" steps, architecture diagram, India-only rule pack table, anti-hardcoding evidence (tests + grep command), privacy, Sarvam models used, local setup, test matrix link, "what is new in this hackathon" (new repo; PayHaq inspiration only for India rules), limitations & roadmap, research archive link. No claims of features not live.
2. **`docs/test-matrix.md`:** exact commands and live checks with expected outputs; include India-only test and USD refusal.
3. **Demo video (2:30):** follow addendum §8 script; record at 22:50–23:00 using deployed URL (sample offer → clauses → payslip B errors → payslip A 50% rule → HR email copy → voice question in Hindi/Tamil + refusal → privacy). Keep file ≤100 MB, upload unlisted YouTube/Drive, keep local backup MP4. Do not re-record after 23:20.
4. **Final deploy + clean-browser E2E:** verify production key, mobile + desktop incognito, sample flows, voice, manual fallback; check Vercel deployment is Ready and alias is the public URL.
5. **Submit** the hackathon form by 23:10 IST (repo URL, live URL, video URL, track = Save More Money, short description), submit feedback form, post on X/LinkedIn tagging Sarvam with demo clip if time; confirm receipt/confirmation email/screenshot.

**Gate G8:** submission confirmation captured; live URL + repo + video verified from a logged-out browser; README matches shipped product.

---

### Stage 9 — Buffer and hard freeze
**Timebox:** 23:10–23:45 IST

- Fix only broken docs/submission issues; **no risky code changes after 23:15 IST** (no dependency upgrades, no refactors, no new features).
- Re-check live URL at 23:35 IST. Hard stop 23:45 IST.

---

## 4. Timeline (recomputed from 18:20 IST)

| Time (IST) | Len | Stage | Gate / output |
|---|---:|---|---|
| 18:20–18:35 | 15 | **S0** Finish docs, push repo, link Vercel, `/api/health` live | G0 |
| 18:35–19:30 | 55 | **S1** Rule pack + deterministic engine + 35 tests | G1 (`test`/`typecheck` green) |
| 19:30–20:25 | 55 | **S2** Synthetic PDFs + Document AI routes + confirm/manual | G2 (real sample parse) |
| 20:25–21:10 | 45 | **S3** Report UI (payslip + offer) | G3 (samples live) |
| 21:10–21:40 | 30 | **S4** Clause verification + HR action pack + privacy | G4 |
| 21:40–22:15 | 35 | **S5** Grounded voice Q&A | G5 |
| 22:15–22:30 | 15 | **S6** P0 freeze + clean-browser smoke | G6 / §0.4 checklist |
| 22:30–22:50 | 20 | **S7** P1 gate (F5) **or** harden P0 | G7 |
| 22:50–23:10 | 20 | **S8** README, test matrix, 2:30 video (record by 23:00), final E2E, **submit** | G8 |
| 23:10–23:45 | 35 | **S9** Buffer; no risky changes after 23:15; hard stop 23:45 | Confirmation checked |

**Milestone alarms**

- **19:30** — engine green; Sarvam key present? If not, escalate to Jay immediately.
- **20:25** — real sample PDF parsed via Document AI; if not, manual fallback is live and debug continues.
- **21:40** — report UI usable on mobile; stop styling.
- **22:15** — P0 frozen; any missing P0 item means skipping P1.
- **23:00** — video recorded; 23:10 submission target; 23:30 latest.

---

## 5. Risk register and cut order

| Risk | Trigger | Response |
|---|---|---|
| No `SARVAM_API_KEY` in `~/.env`/Vercel | S0/S2 check | Escalate to Jay with safe instructions (`~/.env`, never chat); build manual path + mocked contract tests meanwhile; without key Sarvam depth score is at risk — protect the key hand-off |
| Document AI slow/fails | job >90s / 4xx / 5xx | one retry; Parse+Extract in parallel; always-visible manual entry; show honest error; no fake spinner |
| Sarvam API payload/version mismatch | First live call | Read current docs; adapt adapter; keep exact shapes in `docs/sarvam-api-notes.md`; don't hardcode against memory |
| Extraction errors on scans | low confidence | Confirm form requires low-confidence fields; engine audits confirmed inputs only; never silently trust OCR |
| Next.js 16 / Tailwind v4 breakage | Build errors | Read `node_modules/next/dist/docs/`; use generated config; avoid unnecessary deps; ask Vercel build logs |
| Legal claim challenged | Judge question | Severity + source + effective date + confidence on screen; say "not legal advice; confirm with payroll/legal"; 50% rule stays `likely` |
| Credits/rate limits | 429 / low balance | Basic Extract ₹1/page; cap uploads 10 MB/20 pages; limit retries; no batch of samples |
| Time overrun | Stage misses timebox by >10 min | Apply cut rule: P1 → voice chips/translations → visual polish → report extras. Never cut: tests, engine, live deploy, privacy, video, submission |
| Secret leak | accidental client env / commit | Key only in server env; `.env*` gitignored; grep before push; rotate key if ever exposed |
| Vercel env missing in prod | Live route 503 | Set production env via CLI from `~/.env` without printing value; redeploy; test `/api/health` + one doc |
| Video/submission failure | Recording/upload issue | 2:30 script, local backup MP4, submit by 23:10, keep repo public, confirm receipt |

**Global cut order if behind:** P1 → extra voice languages/chips → decorative UI/motion → report PDF export/optional extras → clause LLM (use verified regex quotes). **Never cut:** deterministic engine/core findings, tests, India-only gate, privacy, HR action pack, live Document AI pipeline for samples + upload, grounded voice minimum, README, demo video, submission.

---

## 6. Commands cheat sheet

```bash
# Repo
cd ~/pagar
git status && git log --oneline -5
git add -A && git commit -m "stage-N: ..." && git push

# Local app
pnpm install
pnpm dev                 # http://localhost:3000
pnpm test                # vitest
pnpm typecheck           # tsc --noEmit
pnpm lint
pnpm build && pnpm start

# Vercel
vercel link --yes --project pagar
vercel --prod
# add key to production without echoing it:
grep '^SARVAM_API_KEY=' ~/.env | cut -d= -f2- | vercel env add SARVAM_API_KEY production

# Live checks
curl -s https://pagar-main-ec61.vercel.app/api/health
node scripts/smoke.mjs https://pagar-main-ec61.vercel.app

# Anti-hardcode / India-only evidence
grep -rnE "Northstar|52,150|47,640|4,850|2,160" src/lib/engine src/lib/rules   # expect no matches
pnpm test tests/india-only.test.ts
```

---

## 7. Stage status board

Update this table at each gate; it is the single source of truth during the build.

| Stage | Status | Gate evidence | Commit / URL |
|---|---|---|---|
| S0 Foundation | **Done** 18:25 IST | public repo pushed; `typecheck`/`lint`/`build` green; `/api/health` 200 on live URL; Vercel SSO protection disabled for public judging | `278032d` + stage-0 close · <https://pagar-main-ec61.vercel.app/api/health> |
| S1 Rule pack + engine | **Done** 18:37 IST | `pnpm test` 133/133 passing (11 files); `typecheck`, `lint`, `build` green; worked examples (payslip A, payslip B, offer, 50% rule, Sep-2026 split month) exact; India-only + anti-hardcode scans green; rule sources documented | `src/lib/engine`, `src/lib/rules`, `tests/`, `docs/rule-sources.md` |
| S2 Samples + Document AI | **Done** 19:38 IST | 3 synthetic PDFs generated and read through the same submit → interpret pipeline; local PDF text fallback; Parse submit/status/results wired; field extraction exact on all three samples (`tests/extract.test.ts`, `tests/api.test.ts`) | `public/samples/`, `scripts/make-samples.py`, `src/app/api/doc/*`, `src/lib/extract/*` |
| S3 Report UI | **Done** 19:47 IST | Upload → reading → confirm → report; mobile 390 + desktop 1440 no overflow; samples, manual mode, edit-inputs round-trip, print; clear vs likely, math, rule ID/source | `src/components/*`, `src/app/page.tsx` |
| S4 Clauses + HR pack + privacy | **Done** 19:48 IST | Verified quotes, 105B hybrid wired with regex fallback; payslip/offer emails, follow-up, evidence checklist; PII redaction + `/privacy` page | `src/lib/action-pack.ts`, `src/lib/privacy.ts`, `src/lib/sarvam/clauses-llm.ts`, `tests/action-pack.test.ts`, `tests/privacy.test.ts` |
| S5 Grounded voice Q&A | **Done (typed live; speech needs key)** 19:49 IST | `/api/voice/ask` typed path works without a key; Prism/105B/Saaras/Bulbul wired for keyed deployments; numeric + citation guard tested; mic UI + 11 languages | `src/lib/voice.ts`, `src/app/api/voice/ask/route.ts`, `src/components/voice-panel.tsx`, `tests/voice-grounding.test.ts` |
| S6 P0 freeze | **Done** 22:10 IST | `pnpm test` 161/161, typecheck/lint/build green; live smoke on the canonical URL passed (samples, fresh upload, non-Indian refusal, typed grounded voice, tax refusal); P0 tag | `ba53bbd` · <https://pagar-main-ec61.vercel.app> |
| S7 P1 gate / harden | **Roadmap only** | F5 Offer ↔ payslip match not built; no fake button; P0 is the product | — |
| S8 Docs + demo + submit | **Done** 22:09 IST | README + screenshots, architecture, Sarvam notes, test matrix, 2:30 shot list; 68-second captioned live demo at `/pagar-demo.mp4` | `ba53bbd`, `public/pagar-demo.mp4` |

### As-built notes

- Document AI Parse is the live parse path; structured fields are extracted deterministically from the parsed text so the same audit works with OCR or a local PDF text layer. Extract is documented but not in the audit path (see `docs/architecture.md` §4).
- `SARVAM_API_KEY` was absent from the build environment. The app therefore ships with an honest keyless path: born-digital PDFs use the local text layer, images/DOCX return a clear manual-entry message, typed voice Q&A works deterministically, and the microphone/spoken answer switch on automatically when the key is configured. The UI/health never claims otherwise.
- P0 freeze tag `p0-freeze` marks the deployed P0 build. F5 Offer ↔ payslip match remains roadmap only.

---

## 8. Source of truth

- **Current product spec:** [`research/feature-addendum-20261229.md`](research/feature-addendum-20261229.md) (§0.1 India-only, §3 P0 specs, §5 architecture, §6 rule pack, §8 demo script, §9 synthetic samples).
- **Idea decision record:** [`research/final-report-20261226-231024.md`](research/final-report-20261226-231024.md) and [`research/council/scores.json`](research/council/scores.json) (Pagar 8.55/10, first of nine).
- **Feature scores / timeline:** [`research/council/feature_scores.json`](research/council/feature_scores.json) and [`research/council/feature-scorecard-20261229-085141.png`](research/council/feature-scorecard-20261229-085141.png).
- **Archived visual spec:** [`research/pagar-upgrade-20261229.html`](research/pagar-upgrade-20261229.html).
