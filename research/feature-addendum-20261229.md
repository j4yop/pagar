# Pagar — Upgraded Utility & Live Spec

**Prepared:** 29 Dec 2026, 14:25 IST; **India-only scope added and clock re-checked at 17:00 IST** — the original 15:00 start has slipped, so use the compressed plan in §9.  
**Deadline:** 30 Dec 2026, 00:00 IST (29 Dec 18:30 UTC) — **about 7 hours left at 17:00 IST**  
**Status:** Replaces the earlier feature list for Pagar in `final-report-20261226-231024.md`. The track decision (**Save More Money**) and project decision (**Pagar**) stand; the 26 Dec council score (8.55/10, first of nine) is unchanged. This is a product-spec upgrade, not a new idea council.  
**Companion files:** feature scorecard chart `council/feature-scorecard-20261229-085141.png` · scores and timeline `council/feature_scores.json` · chart script `council/make_feature_scorecard.py`

![Pagar feature priority scorecard](council/feature-scorecard-20261229-085141.png)

---

## 0. Bottom line

**Keep Pagar. Make it narrower, more current and harder to fake.**

The utility upgrade is not "more features". It is five things a judge can test live in five minutes:

1. **2026 statutory truth that most calculators still get wrong.** The Labour Codes have been in force since 21 Nov 2025, the **50% wage rule** changes how low-basic salaries are treated, the **PF ceiling became ₹25,000 on 17 Sep 2026**, and the **ESI ceiling was re-notified under the Code on Social Security from 21 Nov 2026** at ₹21,000 (₹25,000 for persons with disability). Pagar's rule pack is dated and cited, so its findings are current in a way generic CTC calculators are not.
2. **A real audit, not an estimate.** Every figure comes from a deterministic engine using integer paise, with inputs, formula, rule ID, effective date and source on screen. The LLM never does arithmetic.
3. **A next step, not just a report.** The **HR action pack** turns each finding into a copy-ready email quoting the payslip line, the rule and the rupee gap, plus a follow-up and an evidence checklist. This converts "interesting" into "useful today".
4. **Voice that stays grounded.** Sarvam's document, speech, classification and speech-synthesis models are visible in the product: **Document AI Parse + Extract → Saaras v4 → Prism → Sarvam 105B → Bulbul v4 Flash**. The voice answers only from the audit JSON, cites finding IDs, and refuses questions the documents cannot answer.
5. **Nothing hardcoded.** Sample documents are real synthetic PDFs posted through the **same live upload path** as a user's own documents. No precomputed results, no cache, no sample branches in the engine. When Sarvam fails, a manual-entry path runs the exact same engine.

> **India-only, non-negotiable.** Pagar is for people on Indian payrolls: **Indian labour law, INR (₹), Indian states and Union Territories, Indian payslips and offer letters, Indian languages**. No US or California law, no USD, no US states, no US tax rules — not even as a fallback. See Section 0.1.

**Ship seven P0 features, not sixteen.** Add one P1 feature only if P0 is live and tested by **21:15 IST**. Everything else is documented roadmap, not a disabled button.

| P0 (must be live before 21:15 IST) | Score | Why it is P0 |
|---|---:|---|
| **F10 HR action pack** | 9.55 | Highest real-life utility: the email most employees do not know how to write. Downstream of the audit, so built with it. |
| **F2 Payslip Truth audit** | 9.30 | The core job: find the error, cite the rule, show the math. |
| **F1 Offer Truth decode** | 9.15 | What the offer really pays: CTC ≠ salary, variable haircut, employer PF/gratuity separated. |
| **F3 50% wage-rule check** | 8.85 | The fresh, current, non-obvious finding no live competitor has. |
| **F12 Privacy-by-default** | 8.50 | A payslip is the most sensitive document a person will upload. No DB is both right and easy to prove. |
| **F4 Clause risk decoder** | 8.30 | Bond, clawback, notice, probation, non-compete: quote the clause, explain the obligation, give the question to ask. |
| **F9 Grounded voice Q&A** | 7.45 | P0 for the Sarvam-depth rubric, not for score. It is the visible proof that Sarvam is at the heart of the product. |

**P1 gate (21:30–22:00 IST, only if P0 is green):** **F5 Offer ↔ payslip match** (8.70) is the first choice: promised vs paid is the single most powerful "salary truth" demo. If parsing two documents is too risky by then, ship nothing from P1 and harden P0. **F8 Negotiation simulator**, **F17 Exit-cost card**, **F11 Line-by-line explainer**, **F7 Two-offer compare** and **F6 Multi-payslip drift** are roadmap.

**Reject list (do not build, do not show fake buttons):** generic LLM salary chatbot, streaks/badges, Form 16/AIS check, tax filing/investment advice, telephony/avatar, EPFO login/passbook sync, AI salary roast/share card, blockchain payslip vault. Reasons and scores are in Section 2.

**Fresh competitive delta (checked 29 Dec):** a new Save More Money entrant, **Jama Hua? / First Salary** (`jama-hua.vercel.app`, repo `Manjunathask/jama-hua`, created 28 Dec, pushed 29 Dec 05:39 UTC), asks "your payslip says PF was cut — did it reach your passbook?" and already handles payslip/Form 16 reading, PF passbook matching and first-salary budgeting in English, Hindi and Kannada. **Counterpitch** (`counterpitch.vercel.app`, created 26 Dec) is a voice sparring app for interviews, salary negotiation and pitches in 11 languages. Neither performs a statutory payslip/offer audit, the 50% wage-rule check, date-stamped rule citations, or an HR action pack. The 29 Dec 08:14 UTC board snapshot has 6,427 rows and 1,579 scored (up from 1,375 on 26 Dec), top ten at 341 points. The wedge is still open, but "payslip + voice" alone is no longer differentiated: **statutory engine + action pack** is.

---

## 0.1 India-only scope (hard rule)

**Pagar audits Indian payroll for people working in India. This is a product constraint, not a preference.** Every rule, currency label, document field, state option and example in the app is Indian.

| Dimension | What Pagar uses | What it never uses |
|---|---|---|
| **Law** | Code on Wages 2019 + Central Rules 2026; Code on Social Security 2020; Code on Industrial Relations 2020; Code on Occupational Safety, Health and Working Conditions 2020; Payment of Gratuity Act 1972 (as carried into the Code); state Professional Tax Acts; Income-tax Act 2025 (TDS sanity only); Indian Contract Act 1872 (s.27 non-compete) | FLSA, California Labor Code, IWC Wage Orders, IRS rules, FICA, W-2, 401(k), US state withholding or any other US law |
| **Currency** | **INR only**, stored as integer paise; displayed with `Intl.NumberFormat("en-IN", {style:"currency", currency:"INR", maximumFractionDigits:0})` — e.g. **₹1,00,000**, **₹12,00,000** (Indian digit grouping) | USD, `$`, US number grouping (`$100,000`), dual-currency estimates, conversion to dollars |
| **Geography** | Indian states and Union Territories; state PT packs with dated sources; "other Indian state" → `not_checked` | US states (California, Texas, New York…), federal vs state distinction |
| **Documents & people** | Indian offer letters and monthly payslips in INR: Basic, DA, HRA, special allowance, LTA, conveyance, PF, EPS, ESI, PT, TDS, gratuity, CTC, joining bonus, bond, notice, ESOP | US pay stubs, W-2, 401(k), FICA, SSN, USD payroll, non-Indian statutory deductions |
| **Languages** | 10 Indian languages + English for voice (Saaras v4 input: 22 Indian languages + English); Indian English copy | Spanish or other non-Indian localisations |
| **Jurisdiction gate** | If a document is in USD/`$`, names a US state/country, or contains US markers (SSN, W-2, 401(k), FICA, IRS), stop and say: **"Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document."** Never map it onto Indian rules. | Silent fallback to US rules or US-style estimates |

**How this is enforced (not just promised):**

- The rule pack has **no US/California entries** and only INR amounts in paise. A keyless test asserts the rule pack and engine contain no `California`, `FLSA`, `IRS`, `W-2`, `401(k)`, `FICA`, `USD`, `$` currency strings, or US state names.
- The currency formatter and all fixtures use `en-IN` / `₹`; tests assert ₹1,00,000-style grouping, never `$` or `en-US` grouping.
- Manual entry's state dropdown lists **Indian states/UTs only**, plus "Other / not sure" (which gives `not_checked`). There is no US state option.
- **PayHaq dependency hygiene:** reuse only the India rules engine under `payhaq/src/payhaq/rules` (Code on Wages, PF, ESI, PT, TDS, Karnataka first) as an attributed dependency. The old pre-pivot US/California research notes under `payhaq/research/` are historical only and must never be copied into Pagar's repo, rule pack, fixtures, README or demo. Pagar is a new India-only repo.

**Why this is also a selling point:** Indian employees, judges and Sarvam's own speech/document stack are India-first. A product that speaks Indian languages, reads Indian payslips, cites Indian labour codes and shows rupees in Indian digit grouping is directly usable — with no translation layer and no borrowed US assumptions.

---

## 1. What changed from the 26 Dec spec

| 26 Dec spec | 29 Dec upgrade | Why |
|---|---|---|
| Broad feature list (audit, traps, voice, HR action, calculators) | Seven P0 features frozen; P1 behind a time gate; eight explicit rejects | about 7 hours left (compressed plan, §9) and judges test the live link, not the roadmap. |
| Generic PF / ESI / PT checks based on older rules | Dated, cited rule pack: 50% wage rule (21 Nov 2025), PF ₹25,000 ceiling (17 Sep 2026), Sept 2026 split month, ESI re-notified under the Code (21 Nov 2026), Karnataka / Maharashtra February PT top-up | Most public calculators and guides are stale. Current rules are a defensible edge. |
| "Samples" with no stated pipeline | Samples are synthetic PDFs posted to the same `/api/doc/*` path as uploads; no cache; no precomputed results | Removes the "is this hardcoded?" objection and lets judges test any document. |
| LLM answers and explanations | Rules engine computes; 105B only explains; Prism routes voice questions to allowed finding IDs; clause quotes verified as substrings of parsed text | Trust. A wrong rupee figure destroys the whole product. |
| "Offer vs payslip" as one of many bullets | Top P1 with a pre-designed flow, built only through the 21:15 gate | Highest-utility extension, but needs two documents; never fake it. |
| Offer-letter advice tone | Obligation + question for HR; bond and non-compete explained with legal nuance, not "illegal" claims | Avoids overclaiming; stands up to a judge's cross-question. |
| Privacy as a footnote | No database, PII redaction before text LLM, no content logging, plain disclosure of what goes to Sarvam, clear-session button | Payslip trust and low liability. |

---

## 2. Feature priority scorecard

**Method.** Five dimensions, scored 0–10 on product judgment, weighted: **utility 30%**, **live-working 20%**, **ship-feasible in remaining hours 20%**, **truth/determinism 15%**, **freshness/differentiation 15%**. Twenty-one candidates were scored: 13 build candidates and 8 rejects. Scores are planning judgments, not official results, and are stored in `council/feature_scores.json`.

**Tier is not pure score.** P0 is the smallest set that protects the judging rubric (works, Sarvam depth, usefulness, originality, polish) and must be live and tested before any P1 starts. F9 voice Q&A scores below several P1 items but stays P0 because Sarvam depth is a scored rubric dimension and the voice layer is the most visible proof of it. F10 Action pack scores first because it converts findings into the user's next step, but it depends on F2/F3/F4, so the engine is built first.

| Rank | ID | Feature | Tier | Score | What it is in real life |
|---:|---|---|---|---:|---|
| 1 | F10 | HR action pack | P0 | 9.55 | Copy-ready email + follow-up + evidence list quoting payslip line, rule, date, rupee gap |
| 2 | F2 | Payslip Truth audit | P0 | 9.30 | Deterministic audit with cited rules, show-the-math and severity |
| 3 | F1 | Offer Truth decode | P0 | 9.15 | CTC → real first-year cash; fixed vs variable vs one-time vs employer cost |
| 4 | F3 | 50% wage-rule check | P0 | 8.85 | Low-basic flag + quantified PF/gratuity impact of the deemed-wage floor |
| 5 | F5 | Offer ↔ payslip match | P1 | 8.70 | Promised vs paid; first-salary discrepancy list |
| 6 | F12 | Privacy-by-default | P0 | 8.50 | No DB, no content logs, PII redaction, disclosure, clear-session |
| 7 | F8 | Negotiation / restructuring simulator | P1 | 8.45 | Shift allowance into basic, trade fixed vs variable; delta in in-hand, PF, gratuity, employer cost |
| 8 | F17 | Exit-cost card | P1 | 8.40 | Bond balance + joining-bonus clawback + notice buyout + relocation at a chosen exit month |
| 9 | F4 | Clause risk decoder | P0 | 8.30 | Verbatim clause quotes, obligation risk, exact question for HR |
| 10 | F11 | Line-by-line explainer | P1 | 8.10 | Tap any payslip line; formula, statutory or not, tax treatment |
| 11 | F7 | Two-offer compare | P1 | 7.90 | First-year real cash, haircuts, bond/clawback and take-home side by side |
| 12 | F6 | Multi-payslip drift | P2 | 7.60 | Month-over-month PF basis, TDS drift, February PT, duplicate deductions |
| 13 | F9 | Grounded voice Q&A | P0 | 7.45 | Voice/text questions in 10 Indian languages + English, answered only from findings |

### Rejected — gimmicks, risks and someone else's job

| ID | Feature | Score | Why not |
|---|---|---:|---|
| F18 | Generic salary chatbot (LLM arithmetic) | 4.80 | If the LLM does the maths it can be wrong and uncited. Chat exists only on top of engine findings. |
| F15 | Streaks & badges | 4.70 | A payslip audit is a high-stakes one-time task, not a habit. Gamification adds noise. |
| F19 | EPFO login / passbook sync | 4.55 | Credential handling violates the privacy posture; **Jama Hua** and **Pramaan Vaani** already cover passbook / Form 16 matching. |
| F20 | AI salary roast / share flex card | 4.50 | Entertainment, not utility; PII-sharing risk; reads as a gimmick to judges. |
| F13 | Form 16 / AIS check | 4.25 | Live competitor **Pramaan Vaani** owns this job; pulls Pagar into annual tax reconciliation. |
| F16 | Tax filing / investment advice | 2.85 | Regulated, out of scope, impossible to verify live, dilutes the wedge. |
| F14 | Telephony / avatar | 2.80 | Cost and latency with no additional truth; a web voice question is enough. |
| F21 | Blockchain payslip vault | 1.90 | Solves no user problem here, adds wallet friction, breaks no-storage default. |

Also rejected without scoring: WhatsApp bot, anonymous salary-benchmark community, ESOP valuation, camera-scan animation, "AI labour lawyer" persona, and any auto-send/auto-file action. **Reject rule:** if a feature does not change a decision or find rupees, needs credentials or regulated advice, can be faked by an LLM, or duplicates a live benchmark, it is out.

---

## 3. P0 feature specifications (build these, in this order)

### F2 · Payslip Truth audit (with the cited rule pack)

- **Input:** one monthly payslip (PDF, PNG, JPG; DOCX via API), plus a short confirmation form: pay month, state, PF applicability (default: yes if PF is deducted or Basic+DA ≤ ceiling), disability status (optional, for the ₹25,000 ESI ceiling), gender (optional, only for Maharashtra PT).
- **Live flow:** Document AI Parse + Extract (parallel jobs; client polls status; results fetched server-side) → extracted fields shown as editable values with confidence → user confirms/corrects → deterministic audit on confirmed fields only. If parsing fails or confidence is low, the same form is filled manually and the same engine runs.
- **Checks in v1:** net-pay arithmetic; employee PF = 12% of statutory PF wages (with ₹25,000 ceiling and September 2026 split-month rule); employer PF 12% if shown (EPS 8.33% cap); ESI only in clear cases; professional tax by state and month (verified schedules only); gratuity if shown; TDS sanity estimate labelled "verify"; duplicate/unexplained deduction labels; the 50% wage-rule check (F3). Exact rule table in Section 6.
- **Output — three headline numbers:**
  1. **Net pay as received** and whether the arithmetic closes.
  2. **Clear over-deduction this month** — only `error`-severity findings (e.g., ESI deducted above the ceiling, PT deducted in a no-PT state, PF taken on gross). If nothing is clear, show **"No clear over-deduction found"**. Do not manufacture savings.
  3. **Likely statutory gap (separate, not added to the headline)** — `likely` findings such as the 50% rule PF/gratuity impact, with monthly and annual figures.
- **Each finding:** `rule_id`, severity, title, rupee amount (monthly and annual), plain-language explanation, **show the math** (inputs, formula, result), effective date, source link, confidence, and the one question to ask HR. Example: *"Basic is 36% of total remuneration. Under the 50% wage floor, statutory wages are at least ₹25,000, not ₹18,000. On that floor: PF difference ₹840/month employee and ₹840/month employer; gratuity accrual difference ₹4,038/year. Confirm the wage base with payroll."*
- **False-positive guardrails:** rounding tolerance on PF/ESI/PT (±₹2 or 1%, whichever is lower; net-pay arithmetic exact within ₹1); grey zones become `verify` with **no rupee claim**; unknown state → PT `not_checked`; if PF is absent, ask whether the establishment is covered before saying anything.
- **Why real life:** errors repeat every month. One finding on a single payslip is worth up to 12× the monthly amount per year.
- **No hardcode:** every numeric output is a serializable finding computed from confirmed inputs and a rule in the rule pack. `grep` for sample names/amounts in engine files must return nothing.

### F1 · Offer Truth decode

- **Input:** offer letter and any annexure / CTC sheet (PDF, PNG, JPG, DOCX), or manual entry.
- **Extracted fields:** total CTC; fixed components (basic, DA, HRA, special and other allowances); variable pay amount/% and conditions; joining or retention bonus and clawback; employer PF, gratuity, insurance, ESOP, relocation, other benefits; bond; notice period (confirmation and probation); probation length; non-compete; background check; work location/transfer.
- **Engine outputs:**
  - **CTC is not salary:** table separating annual fixed gross, variable, one-time bonuses, employer PF, gratuity accrual, insurance/benefits, ESOP (not cash).
  - **First-year in-hand estimate:** fixed gross minus employee PF, professional tax and estimated TDS (new regime default; assumptions shown; state selected; PF ceiling vs actual toggle). Variable shown separately at **0%, 50% and 100% payout**; joining bonus shown in month 1 and flagged as taxable salary.
  - **CTC arithmetic check:** do the components add up to the stated CTC? Does the variable % match? Flag any unexplained gap (common in offers).
  - **50% wage-rule check** on the fixed structure: is Basic+DA ≥ 50% of total remuneration? If not, the offer structure is flagged at the offer stage (before signing) with the same quantified impact as F3.
  - Monthly and annual views; the assumption list is visible and editable (state, PF basis, regime).
- **No overclaiming:** in-hand is an estimate, not a promise. Label it "estimated with these assumptions" and show the formula for each deduction. The TDS line is explicitly a sanity estimate, not tax advice.
- **Why real life:** candidates compare CTC offers that are not comparable. Pagar shows the monthly number that reaches the bank and the conditions attached to the rest.

### F3 · 50% wage-rule check

- **Rule:** First proviso to Section 2(y), Code on Wages 2019 — in force since 21 Nov 2025. "Wages" include basic pay, dearness allowance and retaining allowance. Specified excluded payments (e.g., HRA, conveyance, employer PF/pension contributions, bonus, overtime, commission, gratuity) are tested against total remuneration. Where excluded payments exceed 50% of total remuneration, the excess is added back to wages. The practical test: **Basic + DA + retaining allowance should be at least 50% of total remuneration**. If it is below 50%, the conservative statutory wage floor is 50% of total remuneration; the base can be higher where non-excluded allowances (for example "special allowance") count as wages directly. The floor is used for PF, gratuity and bonus.
- **Engine:** let `T` = total monthly remuneration (sum of confirmed monthly earnings; reimbursements of actual expenses and annual/one-time payments excluded, with the included lines listed on screen); `B` = Basic + DA + retaining allowance. If `B/T < 0.5`, take the conservative floor `deemed = 0.5 × T`, `extra = deemed − B`. Label this a minimum-impact estimate; never present it as the only possible legal reading.
  - **PF impact:** employee 12% × extra and employer 12% × extra, subject to PF coverage and the ₹25,000 ceiling / employer's actual-basis choice; show the range if the ceiling changes the result.
  - **Gratuity impact:** annual accrual 15/26 × extra (≈ 0.5769 × extra per year, i.e. 4.81% of annual extra).
  - **In-hand impact:** the employee PF share on the extra amount, if the employer recovers it from the employee; state the assumption.
  - **Headline:** monthly and annual retirement delta; "take-home today vs retirement later" framing.
- **Worked example (use in tests and demo):** fixed ₹50,000/month; Basic ₹18,000 (36%), HRA ₹9,000, special allowance ₹23,000. `T = ₹50,000`, `B/T = 36% < 50%`, `deemed = ₹25,000`, `extra = ₹7,000`. PF at 12%: ₹2,160 → ₹3,000, so **+₹840/month employee and +₹840/month employer**. Gratuity accrual: **+₹4,038/year**. Total retirement contribution increase ≈ **₹24,198/year** (₹20,160 PF both sides + ₹4,038 gratuity). The offer/payslip asks HR to restructure Basic+DA to at least ₹25,000.
- **Honest caveat:** the statute is new and its application to PF/gratuity is still being operationalised (central rules 8 May 2026; state rules following). Some allowances such as "special allowance" are not in the statutory exclusion list, so they may count as wages directly, making the position worse for the employer and the impact larger. The audit therefore labels the floor estimate **`likely`**, shows the formula, cites the provision, and recommends payroll/legal confirmation. It is not legal advice.
- **Why this is the differentiator:** most offer letters and salary calculators still use 30–40% basic structures and do not mention the rule. This single check makes Pagar feel current in a way no generic calculator does.

### F4 · Clause risk decoder

- **What it does:** extracts the clauses that create future obligations, quotes them verbatim, explains the obligation in one paragraph, assigns an obligation-risk level (low / medium / high) using deterministic rules where possible, and gives the exact question to ask HR or the recruiter before signing.
- **Clause list and deterministic triggers:**

| Clause | Extracted fields | Risk logic (examples) | Question for HR |
|---|---|---|---|
| Bond / training agreement | Amount, duration, trigger, recovery basis, training cost mention | High if > 24 months or recovery > documented training/expense cost or full salary recovery; medium otherwise; never label "illegal" | "What is the actual training cost, and is the bond amount capped at that cost?" |
| Joining / retention bonus clawback | Amount, window, pro-rata vs all-or-nothing, gross vs net, trigger | High if all-or-nothing, > 12 months, gross recovery, or clawback on employer termination without cause | "If I leave after 9 of 12 months, what exactly do I repay — gross or net?" |
| Notice period & buyout | Days, probation notice, buyout basis, asymmetry | High if > 90 days or dual standards or uncapped buyout | "Is notice during probation 30 days, and is buyout calculated on basic or gross?" |
| Probation | Length, extension, notice, confirmation criteria, termination wording | Medium if extendable without limit or vague confirmation | "What are the confirmation criteria and maximum probation extension?" |
| Non-compete | Duration, geography, scope, named competitors | Flag as restrictive; post-employment restraint is generally void under Section 27, Indian Contract Act, but confidentiality and notice survive; not legal advice | "Can this be limited to clients I actually worked with?" |
| Variable pay | %, conditions, pro-rating, minimum service, payout history | High if > 20% of CTC or fully discretionary with no minimum | "What % of variable pay was paid to the team last year, and on what criteria?" |
| Relocation repayment | Amount, service window, pro-rata | High if full repayment on any exit before 24 months | "Is relocation repayment pro-rated by months served?" |
| ESOP / RSU | Grant, vesting, cliff, exercise price, post-exit window | Medium; never add to in-hand; show as contingent | "What is the vesting schedule and exercise window if I resign?" |
| Gratuity / PF / insurance in CTC | Amount, definition | Info; remove from take-home; gratuity is employer cost | "Is gratuity part of CTC and on top of basic?" |
| Background check | Scope, consequence of discrepancy | Low unless broad "any discrepancy = termination" wording | "Which documents are required, and by when?" |

- **Quote integrity:** every quote must be a substring of the parsed document (whitespace- and case-normalised). If OCR garbles it, fuzzy match ≥ 0.95 marks it "approx. quote"; otherwise the clause is dropped, never invented.
- **No overclaiming:** bond enforceability depends on reasonableness and actual training cost/expenses; the Supreme Court upheld a ₹2 lakh bank bond in May 2025 on the facts, so the decoder speaks of obligation, size and negotiation, not "void" or "illegal".
- **Why real life:** the trap is not the salary line; it is the clause on page 7 that costs ₹1.5 lakh if you leave in year one.

### F9 · Grounded voice Q&A

- **Flow:** mic clip (≤ 30 s) → **Saaras v4** auto language detection + transcript → **Prism** maps the question to allowed intents / finding IDs (classification, low temperature, allowed labels only) → **Sarvam 105B** writes a 2–3 sentence answer using only the selected findings JSON → **Bulbul v4 Flash** speaks in the detected language. Text answer appears with finding chip(s) so the user can tap to the full finding and math.
- **Languages:** voice input via Saaras v4 (22 Indian languages + English, auto-detect); voice output via Bulbul v4 Flash (Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu + English — 10 Indian languages + English). Text fallback supports more via translation if added later.
- **Quick-question chips (no mic needed):** "Mera in-hand kitna hai?" · "PF sahi kata?" · "50% rule kya kehta hai?" · "Bond me kya likha hai?" · "HR ko kya likhna chahiye?" — each maps to a finding or action pack, so a judge can test without a microphone.
- **Strict grounding:** the 105B prompt includes only the selected finding objects and an explicit instruction to refuse if the answer is not present. If the question is outside the documents (e.g., "Will I get a home loan?"), respond in the user's language: "This is not in your documents; I can only explain your salary audit." The refusal is a feature.
- **Graceful failure:** typed question fallback; if STT fails, show "couldn't hear that"; if 105B/TTS fails, show the deterministic text answer assembled from findings and the option to hear it later; no fake audio, no silently wrong number.
- **Privacy:** audio is sent to Sarvam for transcription/synthesis and not stored by Pagar; text sent to 105B has PII redacted (Section 4).
- **Why P0 despite score 7.45:** it is the most visible Sarvam-depth surface and makes the report usable for people who will not read a 3-screen audit, without letting the model do arithmetic.

### F10 · HR action pack

- **Payslip email:** subject line, body with a short table of findings (line, paid, expected, gap, rule + effective date), the request (correct the deduction, refund the excess, revise the payslip, confirm the PF basis), a 7-working-day response request, and an evidence list (payslip copy, offer letter, bank statement showing credit, PF passbook screenshot if asked). Placeholders `[Name]` and `[Employee ID]` are intentionally left for the user; Pagar does not auto-fill PII into emails.
- **Follow-up email:** sent after 7 days, escalating within HR; and a second escalation note that explains how to approach EPFO/ESIC/state PT authority or labour commissioner if unresolved. Wording is factual, not threatening, and says "as per my understanding, please confirm" with citations.
- **Offer-stage email:** questions for HR/recruiter about bond cost, clawback pro-rating, variable payout conditions and restructuring Basic+DA to meet the 50% floor.
- **Buttons:** copy to clipboard, open in mail client (`mailto:`), download `.txt`. **Never auto-send.**
- **No invented numbers:** the template is filled only from findings JSON. If a finding is `verify`/`likely`, the email asks for confirmation rather than asserting a violation.
- **Why it scores first:** the hardest part of recovering an over-deduction is not knowing the rule; it is writing the email and knowing what evidence to attach.

### F12 · Privacy-by-default

- **No database.** Documents are processed per request in server memory; nothing is written to disk or KV; no document content in logs. UI copy states exactly what leaves the browser: the file goes to Sarvam Document AI for parsing; extracted text goes to Sarvam 105B for clause/explanation/voice answer with PII redacted; audio goes to Saaras/Bulbul.
- **PII redaction before text LLM calls:** PAN, Aadhaar, UAN, bank account, IFSC, phone, email, employee ID and names replaced with tokens; the audit engine may use the figures, the LLM never needs the identifiers.
- **Clear-session button** wipes client state; no document is saved in localStorage; no analytics event includes document text.
- **Sample documents are synthetic** and labelled; no real payslip or offer is bundled.
- **Prompt-injection containment:** document text is untrusted data, delimited and marked as data; the model has no tools, no browsing and must return schema-conformant JSON; document text rendered in the UI is escaped.
- **Disclosure:** short "What happens to my document?" panel with link to Sarvam's privacy terms and a clear "not legal or tax advice" line.

---

## 4. P1 / P2 roadmap (only through the 21:15 gate)

| ID | Feature | What it does | Why it waits |
|---|---|---|---|
| **F5** | Offer ↔ payslip match (first P1 choice) | Upload both; compare promised fixed, joining bonus, PF basis, variable payout, deductions; output a dated discrepancy list and an HR email. | Needs two documents and a match step; high payoff if P0 pipeline is clean. |
| **F8** | Negotiation / restructuring simulator | Sliders/inputs: shift special allowance into basic until 50% is met; trade fixed vs variable; see delta in monthly in-hand, annual PF, gratuity, employer cost and compliance. | Pure engine on top of F3, but needs UI and guardrails; never call it advice. |
| **F17** | Exit-cost card | From parsed offer clauses: remaining bond + joining-bonus clawback + notice buyout + relocation repayment at a chosen exit month. | Simple once clauses are extracted reliably; useful for offer decisions. |
| **F11** | Line-by-line explainer | Tap any payslip line: what it is, formula, statutory or not, tax treatment. | Nice UI, but voice Q&A already answers line questions. |
| **F7** | Two-offer compare | Side-by-side first-year cash under variable haircuts, bond/clawback exposure, notice buyout and take-home. | Higher UI cost; F5 is more unique. |
| **F6** | Multi-payslip drift | Month-over-month PF basis changes, TDS drift, February PT, duplicates. | Needs 2+ payslips and timeline UI; post-hackathon. |

**Rule:** P1 is not a fake button. If it is not built by 22:00 IST, it appears only in the README roadmap.

---

## 5. Anti-hardcoding and live architecture contract

```
Browser (upload / one-click sample PDF / manual entry / mic)
   │
   ▼
Next.js app on Vercel — API key only in server routes; no DB
   ├─ POST /api/doc/submit   → Document AI Parse + Extract jobs in parallel (server-side key)
   ├─ GET  /api/doc/status   → poll job states; client polls every ~3–4 s (short requests, no timeout)
   ├─ GET  /api/doc/result   → fetch outputs; validate schema; verify clause quotes
   ├─ POST /api/audit        → user-confirmed fields → pure TypeScript rules engine → findings JSON
   ├─ POST /api/action       → deterministic HR email templates filled from findings JSON
   └─ POST /api/ask          → Saaras v4 → Prism → 105B (grounded) → Bulbul v4 Flash
                                  ↘ typeless fallback: typed question → template answer
```

**Nine rules that make "live, not hardcoded" true and demonstrable:**

1. **One pipeline for samples and uploads.** Each sample button loads a bundled synthetic PDF and POSTs it to `/api/doc/submit`. There are no sample IDs or branches in the audit code; no precomputed sample result is shipped. If Document AI is down, the sample still fails over to manual entry like any upload.
2. **No cache at all in v1.** A 2-page document costs roughly ₹0.50/page Parse + ₹1/page Extract = about **₹3 per run** (Document AI basic extraction), and the 1,000 hackathon credits cover hundreds of runs. Skipping cache removes a whole class of "cached demo" suspicion. (If credits become tight, cache only raw Document AI output keyed by file SHA-256 + schema version, never final findings.)
3. **The LLM never computes.** All arithmetic is in the engine using integer paise. The 105B rewrites findings, extracts clause fields from parsed text, and answers voice questions from the findings JSON. Every answer must cite finding IDs; any rupee figure in an answer must exist in the cited finding, checked programmatically before display/TTS.
4. **Quotes are verified.** Clause quotes and offer-line quotes must be substrings of the parsed text after whitespace/case normalisation; otherwise the clause is dropped. No paraphrase presented as a quote.
5. **The rule pack is data, not code.** Rules live in versioned JSON files with effective dates, jurisdiction, source URL, confidence and last-verified date. The engine selects rules by pay period and state. Unknown state or period outside the pack → `not_checked`, never a guess. Changing a rule file changes outputs and tests catch it.

   ```json
   {
     "id": "PF_CEILING_2026_09_17",
     "jurisdiction": "IN",
     "applies_from": "2026-09-17",
     "applies_to": "payslip",
     "value_paise": { "monthly_ceiling": 2500000, "employee_rate_bps": 1200, "employer_rate_bps": 1200, "eps_rate_bps": 833 },
     "source_url": "https://example.invalid/replace-with-official-notification",
     "confidence": "high",
     "last_verified": "2026-12-29"
   }
   ```

6. **Human confirmation before audit.** Extracted fields are editable and confidence-highlighted; the audit runs on confirmed values. Manual entry uses the same form and the same `/api/audit`.
7. **Severity discipline.** `error` = arithmetic or unambiguous rule breach; `likely` = strong rule on new law or an unsettled interpretation; `verify` = grey zone with no rupee claim; `info` / `ok`; `not_checked` with reason. The "clear over-deduction" headline sums `error` over-deductions only. `likely` amounts are shown separately. Nothing is ever described as guaranteed recovery.
8. **Tests as public proof.** 30+ pure engine tests run without any API key; the README prints the sample test matrix (input → expected finding) and a live smoke-test checklist. Optional integration test calls Document AI on the synthetic samples and checks the parse → confirm fields, skipped when no key is present.
9. **India-only jurisdiction gate.** Every rule has `"jurisdiction": "IN"` or an Indian state code (e.g. `IN-KA`). The document-confirm step rejects non-INR/US documents before audit with a clear message (Section 0.1). The engine formats every amount as INR (`en-IN`, ₹) and a test asserts the rule pack contains no US/California law, USD or US state entries. Unknown Indian state → `not_checked`; US state → refused, not mapped.

**Findings JSON (contract between UI, action pack and voice):**

```json
{
  "document_type": "payslip",
  "period": "2026-11",
  "state": "KA",
  "confirmed_inputs": { "basic": 1800000, "hra": 900000, "special_allowance": 2300000, "gross": 5000000, "pf_employee": 216000, "pt": 20000 },
  "headline_paise": { "net_paid": 4764000, "clear_over_deduction_monthly": 0, "likely_employee_pf_delta_monthly": 84000 },
  "findings": [
    {
      "id": "WAGE-50-01",
      "rule_id": "WAGE_50_2019",
      "severity": "likely",
      "title": "Basic is 36% of total remuneration; 50% wage floor may apply",
      "amount_monthly_employee_pf_paise": 84000,
      "amount_annual_retirement_paise": 2419846,
      "amount_annual_breakdown_paise": { "pf_employee": 1008000, "pf_employer": 1008000, "gratuity": 403846 },
      "math": "T=₹50,000; B=₹18,000 (36%); floor=50%×T=₹25,000; extra=₹7,000; PF 12%×₹7,000=₹840/mo each side; gratuity 15/26×₹7,000=₹4,038/yr",
      "source_url": "https://example.invalid/replace-with-source",
      "effective_from": "2025-11-21",
      "confidence": "high_rule_medium_application",
      "ask_hr": "Please restructure Basic+DA to at least ₹25,000/month (50% of total remuneration) and confirm the PF basis.",
      "evidence": ["basic", "hra", "special_allowance", "gross", "pf_employee"]
    }
  ],
  "not_checked": [{ "rule_id": "PT_UNKNOWN_STATE", "reason": "state not in verified pack" }]
}
```

**Working-live checklist for judges (test in incognito on mobile + desktop):**

- Live URL loads with no login and no builder key; sample offer and sample payslip run end-to-end.
- Upload a real PDF/PNG/JPG/DOCX; loading shows named steps ("Reading document", "Extracting fields", "Checking rules") and never hangs silently.
- Bad scan / low confidence → confirm or manual entry; oversized or unsupported file → clear message; Sarvam 4xx/5xx/timeout → manual entry still gives a full audit; microphone denied → typed question; TTS failure → text answer.
- Each finding expands to show the math, rule ID, effective date and source link; print/mobile layout does not hide the math.
- Voice answer refuses an unrelated question; every figure in the voice answer matches a finding card.
- An Indian state not in the PT pack shows `not_checked`; a USD/US document (e.g. a California pay stub) is refused with "Pagar only supports Indian payroll documents in INR", never audited under Indian rules.
- Every amount is shown in ₹ with Indian digit grouping (₹1,00,000, not $100,000); no US/California statute, form or term appears anywhere in the UI, rule pack or README.
- "Clear session" wipes the report; privacy panel lists exactly what is sent to Sarvam.

**Prompt-injection and security basics:** uploads limited to 10 MB and 20 pages; MIME/extension allowlist; API key never exposed to the client; document text never inserted into system prompts as instructions; JSON schema validation on all model outputs; HTML escaping for document text; no database to leak.

---

## 6. Rule pack v1 — what is in, what is out, how confident

Rules are selected by document type, pay period and state. All statutory amounts are stored in paise in the rule pack. The table is the build contract for the engine and tests.

| Rule ID | Rule and numbers | Basis / effective date | Engine check | Confidence and caveat |
|---|---|---|---|---|
| **WAGE_50_2019** | Basic+DA+retaining allowance ≥ 50% of total remuneration; excluded payments above 50% added back; deemed wage floor = 50% of total remuneration; add-back applies to PF, gratuity, bonus | Code on Wages 2019, s.2(y) first proviso; in force 21 Nov 2025; central rules 8 May 2026 | If B/T < 0.5: quantify PF (12% each side, ceiling-aware), gratuity 15/26 × extra, monthly/annual; flag `likely` | Rule high confidence; application to PF/gratuity still new → `likely`; special allowance is not in the exclusion list and may count as wages (impact can be larger). Not legal advice. |
| **PF_CEILING_2026_09_17** | PF wage ceiling ₹25,000/month (was ₹15,000), w.e.f. 17 Sep 2026; employee 12%; employer 12% (EPS 8.33% capped at ceiling ≈ ₹2,083, EPF 3.67%); EDLI 0.5% + admin 0.5% employer-side | Notification S.O. 5109(E); EPFO FAQs / 2026 payroll guides | Employee PF = 12% × min(PF wages, ₹25,000) within rounding; employer 12% if shown; flag PF on gross or on HRA; flag EPS above cap | High on numbers and date. Coverage: 20+ employee establishments, excluded employees joining above ceiling; employer may contribute on actual above ceiling → show range / `verify` when payslip suggests actual basis. |
| **PF_SPLIT_2026_09** | September 2026 only: 1–16 Sep ceiling ₹15,000 × 16/30 = ₹8,000; 17–30 Sep ceiling ₹25,000 × 14/30 = ₹11,666.67; pro-rate wages and cap each period; ECR reported in two parts (Form VII) | EPFO FAQs via 2026 payroll sources | For Sep-2026 payslips: cap PF wages period-wise; compare; flag with calculation | High per multiple EPFO-FAQ-based sources; still mark `verify` if payslip month is Sep 2026 and numbers differ, since employers may show a different presentation. |
| **ESI_2026_11_21** | ESI ceiling ₹21,000/month; ₹25,000/month for persons with disability; employee 0.75%, employer 3.25% | Code on Social Security 2020, Ch. IV; S.O. 6339(E) and S.O. 6338(E) dated 20 Nov 2026, effective 21 Nov 2026; figures unchanged from Rule 50, ESI (Central) Rules 1950 | Over-deduction `error` only when **both** gross and Basic+DA exceed the ceiling (or PwD limits); missing ESI → `verify`; grey zone (gross above, Basic+DA below) → `verify` with no rupee claim | High on ceiling and rates. Medium on the contribution base in grey zones: sources differ (gross vs "wages"). Do not overclaim. |
| **PT_KA** | Karnataka: monthly salary/wages ≥ ₹25,000 → ₹200/month; February ₹300; below ₹25,000 → nil; annual total ₹2,500 | Karnataka Act 33 of 2025, w.e.f. 1 Apr 2025; Article 276 cap ₹2,500/year | Expected 200, or 300 in February; tolerance ₹1; under-deduction in Feb noted as employer shortfall; first payslip/mid-year joiner → `verify` | High: official schedule plus multiple 2026 sources agree on ₹200 / ₹300-Feb. |
| **PT_MH** | Maharashtra: men ≤ ₹7,500 nil; ₹7,501–10,000 ₹175; > ₹10,000 ₹200 (₹300 in February for the ₹200 slab); women ≤ ₹25,000 nil; women > ₹25,000 ₹200 (₹300 in Feb) | Maharashtra PT Act 1975; 2026 compliance guides | Apply by optional gender field; unspecified gender → use men's schedule and label `verify` for women; tolerance ₹1 | Medium-high: 2026 sources agree on women's ₹25,000 exemption and Feb top-up; verify against state portal before citing as official. |
| **PT_WB** | West Bengal: ≤ ₹10,000 nil; 10,001–15,000 ₹110; 15,001–25,000 ₹130; 25,001–40,000 ₹150; > ₹40,000 ₹200 per month | West Bengal PT Act; 2026 guides | Exact expected by monthly gross; tolerance ₹1 | Medium-high; verify state portal. |
| **PT_AP_TG** | Andhra Pradesh / Telangana: ≤ ₹15,000 nil; 15,001–20,000 ₹150; > ₹20,000 ₹200 per month | State PT Acts; 2026 guides | Exact expected; tolerance ₹1 | Medium; verify state portal. |
| **PT_TN** | Tamil Nadu half-yearly: ≤ ₹21,000 nil; 21,001–30,000 ₹180; 30,001–45,000 ₹425; 45,001–60,000 ₹930; 60,001–75,000 ₹1,025; > ₹75,000 ₹1,250 | Tamil Nadu PT Act; 2026 guide | Reference only in v1: show half-yearly liability and monthly ≈ 1/6; do not auto-flag a monthly error | Medium: monthly deduction and last-month adjustment practices vary. `verify` only. |
| **PT_NIL** | No professional tax: Delhi, Uttar Pradesh, Haryana, Rajasthan, Punjab, Himachal Pradesh, Uttarakhand | State PT statutes (no levy) | Any PT deduction → `error` over-deduction with source; absent deduction → `ok` | Medium-high. Delhi's no-PT position is verified for v1 → `error` if PT is deducted. Other no-PT states → `likely` until their state portal is checked and dated in the rule pack; never guess. |
| **GRATUITY** | Gratuity = 15/26 × last drawn Basic+DA × years of service; eligible after 5 years (fixed-term employees after 1 year under Code on Social Security); annual accrual ≈ 4.81% of annual Basic+DA | Payment of Gratuity Act / Code on Social Security 2020 | If gratuity is inside CTC, move it out of take-home and quantify annual accrual; if 50% floor applies, use deemed wages; check if payslip "gratuity" is an employer cost not a deduction | High on formula and employer-cost treatment; fixed-term eligibility per Code. |
| **TDS_SANITY_2026_27** | New regime (default, s.202 Income-tax Act 2025): 0–4L nil; 4–8L 5%; 8–12L 10%; 12–16L 15%; 16–20L 20%; 20–24L 25%; >24L 30%; standard deduction ₹75,000; s.87A rebate up to ₹60,000 → zero up to ₹12L taxable / ~₹12.75L gross salary | Finance Act 2025 slabs continued by Budget 2026 (secondary reports); FY 2026-27 | Estimate annual tax + 4% cess; compare monthly TDS; show assumptions; require regime choice; flag only as `verify` when gap is large (e.g., zero TDS above ₹12.75L gross under new regime) | High on slabs; low on any individual's actual TDS (regime choice, declarations, variable pay, previous employer, other income). Never an `error`. |
| **NET_ARITH** | Sum of earnings − sum of deductions = net pay | Payslip arithmetic | `error` if mismatch > ₹1 | High; unambiguous. |
| **OFFER_CTC_ARITH** | Components sum to stated CTC; variable % matches stated % | Offer arithmetic | `error` if unexplained gap > rounding; `verify` on interpretation | High on arithmetic. |
| **CLAUSE_RULES** | Bond, clawback, notice, probation, non-compete, variable, relocation, ESOP, gratuity/PF/insurance in CTC, background check | Contract clauses + deterministic risk triggers; case-law nuance for bond and non-compete | LLM extracts fields + verbatim quote; engine applies thresholds; quote substring-verified | Risk levels are obligation indicators, not legal enforceability opinions. |

**Out of scope for v1 (say so in the README):** everything non-Indian — US/California law, USD documents, W-2, 401(k), FICA, IRS rules and US states (refused at the jurisdiction gate, never mapped); Form 16/AIS reconciliation, old-regime TDS certainty, income-tax filing or investment advice, PF passbook/EPFO login, unverified Indian state PT schedules, minimum-wage/overtime calculations by scheduled employment, legal enforceability opinions, and multi-payslip trend analysis. The Indian items may be listed as roadmap; none may be faked in the UI.

---

## 7. Statutory anchors found on 29 Dec (what changed and why it matters)

- **Four Labour Codes are in force since 21 Nov 2025**, replacing 29 central labour laws; central rules followed on **8 May 2026** and states are notifying their own rules. The 50% wage test is the change that reaches ordinary salary structures.
- **PF ceiling ₹25,000 from 17 Sep 2026** (S.O. 5109(E)). Employee and employer each pay 12%; at the ceiling each pays ₹3,000/month (up from ₹1,800 at the old ₹15,000 ceiling). EPS 8.33% of ₹25,000 ≈ ₹2,083 (up from ₹1,250). September 2026 is a **split month**: 1–16 Sep uses the ₹15,000 ceiling pro-rated (₹8,000 cap), 17–30 Sep uses ₹25,000 pro-rated (₹11,666.67 cap); a ₹20,000 earner ends up with ₹2,080 PF for September, a ceiling-capped employee with ₹2,360.
- **ESI ceiling stays ₹21,000 (₹25,000 for persons with disability)**, but from **21 Nov 2026** it is notified under Chapter IV of the Code on Social Security 2020 via S.O. 6339(E) (and S.O. 6338(E) for exempted employees), superseding Rule 50 of the ESI (Central) Rules 1950. Rates remain 0.75% employee / 3.25% employer. The legal base is now the Code's "wages" concept, which is why the 50% rule and ESI grey zones interact — and why Pagar must say "verify" instead of guessing.
- **Karnataka professional tax**: from 1 Apr 2025 (Karnataka Act 33 of 2025), ₹25,000+/month salary pays ₹200/month, **₹300 in February**, totalling the constitutional maximum ₹2,500/year. **Maharashtra**: men nil up to ₹7,500, ₹175 up to ₹10,000, ₹200 above (₹300 in Feb); women exempt up to ₹25,000/month, above which ₹200 (₹300 in Feb). This "February top-up" is a small but real detail most calculators ignore.
- **Offer-letter traps**: variable pay conditions, joining-bonus clawback (pro-rata vs all-or-nothing, gross vs net), bonds (the Supreme Court upheld a ₹2 lakh / 3-year bank bond on 14 May 2025 on the facts — enforceability turns on reasonableness and actual cost, so do not call bonds illegal), notice/buyout, probation, non-compete, relocation repayment, insurance/gratuity shown inside CTC, ESOP vesting and background check.
- **Income tax FY 2026-27 sanity only**: new regime remains default; slabs 0–4L nil, 4–8L 5%, 8–12L 10%, 12–16L 15%, 16–20L 20%, 20–24L 25%, >24L 30% (Budget 2026 left them unchanged per secondary reports); standard deduction ₹75,000; rebate up to ₹60,000 yields zero tax up to ₹12L taxable / about ₹12.75L gross salary. Used only as a labelled sanity estimate.

**Official text still to attach before submission (be honest in README):** the rule pack currently rests on reputed secondary 2026 summaries plus the Karnataka official schedule; download the gazette PDFs for S.O. 5109(E), S.O. 6339(E), the Code on Wages s.2(y) text and state PT schedules, and store their URLs and last-verified date in the rule pack. Do not cite "example.invalid" placeholders in the shipped app.

---

## 8. Demo script — 2:30, judges' eyes on the live link

| Time | On screen | Voiceover / action |
|---|---|---|
| 0:00–0:20 | Landing: "Your offer says ₹12 LPA. Your bank says ₹78,000 a month." | "Salary calculators give you a number. They do not check whether your payslip follows the 2025–26 labour rules, or whether your offer's fine print will cost you later. Pagar does." |
| 0:20–0:50 | Offer sample → upload → loading steps → confirm fields → report | "Upload an offer letter. Sarvam Document AI reads it; I confirm the fields. CTC is not salary: fixed, variable, joining bonus and employer PF/gratuity are separated. Here is first-year cash at 0, 50 and 100% variable." |
| 0:50–1:15 | Clause cards | "The bond asks for ₹1.5 lakh over two years with no training cost mentioned. The joining bonus is all-or-nothing for 12 months. Each card quotes the actual clause and gives the question to ask HR." |
| 1:15–1:50 | Payslip sample with errors + low-basic payslip | "This Delhi payslip deducts PF on gross including HRA and conveyance, ESI at ₹60,000 where the ceiling is ₹21,000, and professional tax in a state that levies none: ₹4,250 to ₹4,850 a month over-deducted, with the math and the rule. This low-basic payslip has Basic at 36% of total pay, so the 50% wage floor likely applies: ₹840 a month each side to PF, ₹4,038 a year to gratuity, and the exact question for HR." |
| 1:50–2:10 | Action pack → copy email | "One click gives the HR email with the payslip line, the rule, the effective date and the gap. No invented numbers; it asks HR to confirm where the law is still new." |
| 2:10–2:25 | Voice Q&A in Hindi or Tamil | Ask: "Mera PF sahi kata hai?" → grounded text + audio answer citing the finding. Ask an unrelated question → it refuses, in the same language, because it answers only from the audit. |
| 2:25–2:30 | Privacy panel + test matrix | "No database, no document logs, samples run through the same live pipeline. The link is live — try your own payslip." |

**Judges will try:** their own PDF, a blurred scan, a sample repeated to check consistency, a question the document cannot answer, mobile view, and the dev-tools network tab to see whether numbers come from an API or a static file. The contract in Section 5 is built for all six.

---

## 9. Remaining-hours build plan (IST, 29 Dec)

### Synthetic sample documents (create these first; no real PII, clearly labelled "Sample")

These three files are bundled and posted through the same live pipeline as user uploads. Their ground truth is known, so they double as E2E checks and demo material.

| Sample | Fields (synthetic) | Expected findings |
|---|---|---|
| **Offer letter** — "Northstar Analytics Pvt. Ltd.", Bengaluru, Associate Software Engineer | CTC **₹12,00,000** = fixed gross ₹9,00,000 (₹75,000/month: Basic ₹30,000, HRA ₹15,000, special allowance ₹30,000) + variable ₹1,96,692 (16.4% of CTC, discretionary) + joining bonus ₹50,000 (all-or-nothing clawback if exit within 12 months) + employer PF ₹36,000 (₹3,000/month at ₹25,000 ceiling) + gratuity ₹17,308 (15/26 × ₹30,000). Notice 90 days (30 during probation), probation 6 months extendable once, bond ₹1,50,000 / 24 months (no training cost stated), non-compete 12 months, background check. | CTC components sum correctly; fixed is 75% of CTC, variable 16.4% shown at 0/50/100%; employer PF and gratuity are not take-home; 50% check on fixed: Basic 40% < 50% → floor ₹37,500, extra ₹7,500 → gratuity +₹4,327/year, PF +₹900/month each side only if actual basis applies (else already capped); clause cards: bond (high, ask actual training cost), clawback (high), notice 90 days (high), variable discretionary (medium-high); first-year in-hand estimate with zero TDS under the new regime at this income level. |
| **Payslip A — low-basic, Karnataka, Nov 2026** | Basic ₹18,000, HRA ₹9,000, special allowance ₹23,000, gross ₹50,000; PF employee ₹2,160; PT ₹200; no ESI; net paid ₹47,640. | Net arithmetic OK; PT OK (₹200); clear over-deduction **₹0**; 50% rule `likely`: floor ₹25,000, extra ₹7,000 → PF +₹840/month employee and employer, gratuity +₹4,038/year, total retirement +₹24,198/year; ask HR to restructure Basic+DA to at least ₹25,000. |
| **Payslip B — error-laden, Delhi, Nov 2026** | Basic ₹30,000, HRA ₹15,000, conveyance ₹15,000, gross ₹60,000; PF employee ₹7,200 (12% of gross); ESI ₹450 (0.75% of gross); PT ₹200; no TDS; net paid ₹52,150. | Net arithmetic OK; 50% check OK (Basic exactly 50%); PF is taken on HRA + conveyance → expected ₹3,000 (ceiling basis) to ₹3,600 (actual basis) → over-deducted **₹3,600–₹4,200**; ESI not due (gross and Basic+DA both above ₹21,000) → over-deducted **₹450**; Delhi levies no PT → over-deducted **₹200**; total clear over-deduction **₹4,250–₹4,850/month**; HR email asks for correction and revised payslip. |

### Timeline — compressed plan from 17:00 IST (the original 15:00 start slipped)

Hard stops matter more than polish. The chart in `council/feature-scorecard-20261229-085141.png` shows the original 14:21 plan (15:00 start); use the table below for the build. If you start later than 17:00 IST, cut Report UI polish and voice quick-question extras first — never tests, live deploy, video or privacy.

| Time (IST) | Min | Task | Type |
|---|---:|---|---|
| 17:00–17:20 | 20 | New public repo + Next.js/TS scaffold + Vercel live skeleton; synthetic sample offer + two payslips; rule-pack files and test runner | Ship |
| 17:20–18:15 | 55 | Document AI pipeline: submit/poll/result, Parse + Extract in parallel, confirm-fields form, manual-entry fallback; samples use the same upload path | Build |
| 18:15–19:15 | 60 | Deterministic engine + 30 tests: net arithmetic, PF (₹25k ceiling, Sept split month), ESI, PT (Karnataka, Maharashtra, Delhi error; others likely), 50% rule, gratuity, TDS sanity, offer CTC/in-hand, clause rules | Build |
| 19:15–20:00 | 45 | Report UI (offer + payslip): headline numbers, findings by severity, show-the-math, citations, clause quotes, first-year in-hand | Build |
| 20:00–20:35 | 35 | HR action pack, privacy page, PII redaction, error and empty states | Build |
| 20:35–21:15 | 40 | Grounded voice Q&A: Saaras v4 → Prism intent → 105B → Bulbul v4 Flash; text fallback; quick-question chips | Build |
| 21:15–21:30 | 15 | **P0 freeze** + smoke tests on the deployed URL; P1 gate opens only if P0 is green | Test |
| 21:30–22:00 | 30 | P1 gate only: offer ↔ payslip match (F5) or exit-cost card (F17); otherwise harden P0 | Build |
| 22:00–22:35 | 35 | README + test matrix + architecture + 2:30 demo video (record by 22:15) + mobile/error-state pass | Build |
| 22:35–22:55 | 20 | Final deploy, clean-browser mobile E2E, live smoke test, backup video link | Test |
| 22:55–23:15 | 20 | Final submission form, feedback form, post; confirm receipt | Ship |
| 23:15–23:45 | 30 | Buffer; **no risky changes after 23:15 IST**; hard stop before 23:45 IST | Buffer |

**P0 definition of done (all must be true at 21:15 IST):**

- [ ] Public live URL opens in an incognito mobile and desktop browser with no keys or login.
- [ ] Sample offer and sample payslip run through Document AI Parse + Extract and show correct findings; a freshly uploaded synthetic PDF works too.
- [ ] Manual entry produces the same audit when Document AI or the network fails.
- [ ] Every finding shows severity, rupee amount, formula, rule ID, effective date and source URL. Headline "clear over-deduction" includes only `error` items; "likely" items are separate.
- [ ] 50% wage-rule test matches the worked example (₹840/month PF each side, ₹4,038/year gratuity) and the September 2026 split-month test matches the documented calculation.
- [ ] Offer decode shows CTC breakdown, first-year in-hand at 0/50/100% variable and clause quotes verified against parsed text.
- [ ] HR email copies with real findings; follow-up and evidence list work; nothing auto-sends.
- [ ] Voice question in one Indian language returns a grounded answer with a finding citation; typed fallback works; unrelated question is refused.
- [ ] No database, no document content in logs, PII redaction in place, clear-session works.
- [ ] `npm test` / `pytest` green; no sample-specific strings in `src/engine` or rule files.
- [ ] India-only test passes: rule pack is `IN`/Indian-state only, every amount is stored in paise and formatted `en-IN` ₹, and no US/California law, USD, `$` currency or US state appears in the app; a USD/US document is refused with a clear message.

**If time slips, cut in this order (never touch tests, live deploy, video, privacy):** P1 → voice quick-question chips extras → report translation → line-level explainer → fancy motion. If P0 is not green at 21:30, skip P1 entirely and spend 21:30–22:00 fixing; a working five-feature product beats a broken ten-feature one.

**Risks and mitigations:**

| Risk | Mitigation |
|---|---|
| Document AI job slow or fails | Client polling (short requests), Parse + Extract in parallel, retry once, 90 s cap, manual-entry fallback still gives full audit |
| Extraction errors on real scans | Confidence-highlighted confirmation form; audit only on confirmed fields; never silently trust OCR |
| Judge challenges a legal interpretation | Show rule, source, effective date and the `likely`/`verify` label; explain the 50% formula; state "not legal advice; confirm with payroll/legal"; cite the official PDF once downloaded |
| Credits / rate limit | About ₹3 per 2-page run; 1,000 credits cover hundreds; cap uploads at 10 MB / 20 pages; basic Extract (₹1/page) not advanced (₹2.50/page) |
| Serverless timeout | Submit/status/result split into short routes; no single long-running function; audit is local and fast |
| API key leak | Key only in server env; no `NEXT_PUBLIC_` key; no client-side Sarvam calls |
| Demo video overruns | Script is 2:30; record by 22:15; keep a backup MP4 and an unlisted link; do not re-record after 22:35 |
| Submission form closes / delays | Submit by 23:00 IST, not 23:59; keep repo public throughout |
| "Existing project" concern | New repo and new product (`pagar`); PayHaq's **India** rules engine reused only as an attributed dependency; README has a "what is new in this hackathon" section |
| US/California rules leaking in from old PayHaq research notes | Import only `payhaq/src/payhaq/rules` (India edition); never copy from `payhaq/research/`; India-only test blocks US law, USD and US states; non-INR documents refused |
| New competitor ships same feature | The statutory engine + action pack + citations are the moat; do not compete on "more AI chat" |

---

## 10. Open verification items (do before submitting; do not hide them)

1. **Official gazette PDFs:** attach S.O. 5109(E) (PF ceiling) and S.O. 6339(E) / 6338(E) (ESI) actual texts to the rule pack; current confidence rests on multiple reputed secondary reports plus computations.
2. **50% rule scope in practice:** confirm whether "total remuneration" for the 50% test includes employer PF/gratuity and how "special allowance" is treated; keep severity `likely` until EPFO/state guidance is clear.
3. **Professional tax:** verify Tamil Nadu monthly deduction practice (keep reference-only) and West Bengal / Andhra Pradesh / Telangana current rates from state portals; Karnataka and Maharashtra 2026 sources are consistent on ₹200 / ₹300-Feb and women's ₹25,000 exemption. For no-PT states, only Delhi is promoted to `error` in v1 (the demo's ₹200); UP, Haryana, Rajasthan, Punjab, Himachal Pradesh and Uttarakhand stay `likely` until a dated state-portal source is stored in the pack.
4. **ESI grey zone:** confirm the treatment where gross exceeds the ceiling but Basic+DA (or deemed wages) does not; keep `verify` with no rupee claim.
5. **TDS:** confirm the FY 2026-27 slabs and rebate wording in the Income-tax Act 2025 / Budget 2026 materials; keep it a sanity estimate only.
6. **Fresh competition:** re-run the GitHub search and the board snapshot before the final post; Jama Hua is actively shipping and could add an audit view.
7. **India-only hygiene:** before submission, run the India-only test (rule pack + fixtures + UI strings: no US/California law, no USD/`$`, no US states; INR `en-IN` only) and confirm the PayHaq import includes only `src/payhaq/rules` — not `payhaq/research/`. A non-INR/US sample is refused at the jurisdiction gate with the clear message.

---

## 11. Sources (checked 29 Dec 2026)

**Statutory / rules**
- Code on Wages s.2(y), 50% proviso and exclusions: https://www.simpletaxindia.net/2025/11/wages-under-labour-code.html · https://www.taxmann.com/post/blog/new-labour-code-salary-structure-ctc-restructuring-examples · https://www.neevhr.com/blog/labour-codes-wage-definition-50-percent-rule · https://totalrewardspro.com/new-wage-code · special-allowance nuance: https://boardhr.blogspot.com/2025/12/is-special-allowance-wages-under.html
- Labour Codes timeline and salary impact: https://www.gyak.in/insights/new-labour-codes-salary-pf-gratuity-impact · https://humainone.in/pf-pension/new-labour-codes-salary-gratuity · https://weekday.works/post/new-labour-codes · https://www.layoffnext.com/india/new-labour-codes
- PF ceiling ₹25,000 (17 Sep 2026) and September split month: https://kredily.com/pf-wage-ceiling-25000 · https://shardhanconsultants.com/updates/epf-wage-ceiling-25000-september-2026.html · https://www.indianhrm.com/blog/september-2026-pf-split-month-calculation · https://www.corplawupdates.in/updates/epfo-september-2026-ecr-deadline-extended-31-october-2026 · https://www.onemint.com/articles/epf-wage-ceiling-25000-october-2026-payslip-check-eps-pension-math · https://www.attendmitra.com/resources/payroll/epf-wage-ceiling-25000-what-changes-for-payroll
- ESI ceiling under Code on Social Security from 21 Nov 2026: https://www.corplawupdates.in/updates/esi-wage-ceiling-21000-code-social-security-2026 · https://www.legal500.com/intelligence/india/employment-and-hr/esic-wage-ceiling-update · https://ahalts.com/blog/esi-wage-ceiling-21000-social-security-code · https://www.wehr.in/blog/esi-wage-ceiling-21000-social-security-code · https://www.legalserviceindia.com/Legal-Articles/esi-wage-ceiling-social-security-code-2026
- Karnataka professional tax (₹200/month, ₹300 February, from 1 Apr 2025): https://21degrees.in/professional-tax-karnataka-employers-guide · https://www.incorpx.io/blog/karnataka-professional-tax-slabs · https://taxgarden.in/blog/professional-tax-karnataka-rates-slabs-enrollment-registration-2026 · official portal: https://ptax.karnataka.gov.in/
- Maharashtra professional tax (women ₹25,000 exemption, February top-up): https://saachihrms.com/resources/professional-tax-maharashtra-2026 · https://coraa.ai/blog/professional-tax-maharashtra-slabs-ptrc-ptec-due-dates-2026-27 · https://academy.salarybox.in/professional-tax/maharashtra · https://innbuilt.com/insights/india/compliance/professional-tax/maharashtra
- General PT slabs, caps and state list: https://hrone.cloud/blog/professional-tax-slab-rates-2026-27 · https://www.esalahkaar.com/blog/what-is-professional-tax-on-your-salary-2026-india-guide
- Income tax FY 2026-27 sanity: https://www.oquilia.com/news/union-budget-2026-new-tax-slabs · https://taxclue.in/income-tax-slab-fy-2026-27
- Offer-letter clauses: https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check

**Sarvam stack**
- Models, languages, prices: https://docs.sarvam.ai/api/api-guides-tutorials/models · pricing saved at `/private/var/folders/pv/x_b_3fy12z9g3bxv14wl5jv80000gn/T/opencode/sarvam_pricing.md`
- Document AI overview, formats, limits and endpoints: https://docs.sarvam.ai/doc-ai/getting-started/overview · https://docs.sarvam.ai/api/api-guides-tutorials/document-ai/how-to/extract
- Event page and rules: https://www.sarvam.ai/year-end-hackathon

**Competition snapshot (29 Dec 2026)**
- Jama Hua / First Salary: https://jama-hua.vercel.app · https://github.com/Manjunathask/jama-hua
- Counterpitch: https://counterpitch.vercel.app · https://github.com/MoulendraBalaji/Counterpitch
- Board snapshot 29 Dec 08:14 UTC: `data/board_20261229.json` (6,427 rows; 1,579 scored; top ten at 341)

---

*This document is a product and engineering plan, not legal, tax or payroll advice. Every rule in the shipped product must show its source and effective date, and every uncertain interpretation must be labelled `verify`.*
