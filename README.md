# Pagar (पगार) — the India-only salary-truth agent

**Your offer says ₹12 LPA. What actually reaches your bank — and is your payslip following Indian labour law?**

Pagar reads an Indian offer letter or payslip, computes the real in-hand salary and statutory deductions with a deterministic, cited rule engine, flags the clauses that can cost you later, writes the HR email for you, and explains it all by voice in Indian languages.

Built for the **Sarvam Year-End Hackathon** · Track: **Save More Money** · Deadline: 30 Dec 2026, 00:00 IST · **Repo:** <https://github.com/j4yop/pagar>

> **Build status:** Stage 1 complete (18:37 IST) — deterministic India rule engine + 133 passing tests; Stage 0 skeleton live at **<https://pagar-main-ec61.vercel.app>**. Stages 2–8 (Document AI pipeline, report UI, HR pack, grounded voice, docs/demo) are in progress — see [`WORKFLOW.md`](WORKFLOW.md) for the live stage board.

---

## Why Pagar

Most salary calculators give one number from a CTC. They do not check whether the payslip's PF, ESI or professional tax lines are actually right, whether the salary structure meets the 2025–26 **50% wage rule**, or what the offer's bond and clawback clauses mean in real money.

Pagar is different in five testable ways:

1. **Current Indian statutory rules, not stale formulas** — Labour Codes in force, 50% wage rule, PF ceiling ₹25,000 from 17 Sep 2026, September 2026 split month, ESI ceiling ₹21,000 re-notified under the Code on Social Security, state professional tax including the February top-up.
2. **A deterministic audit, not an estimate** — every rupee comes from an integer-paise rule engine with inputs, formula, rule ID, effective date and source; the LLM never does arithmetic.
3. **A next step** — a copy-ready HR action pack quoting the payslip line, the rule and the rupee gap, plus a follow-up and evidence checklist.
4. **Grounded voice** — Sarvam Document AI → Saaras v4 → Prism → Sarvam 105B → Bulbul v4 Flash; answers come only from the audit and cite finding IDs.
5. **Nothing hardcoded** — the bundled sample PDFs go through the same live pipeline as your upload; no precomputed results, no final-answer cache; manual entry uses the same engine when parsing fails.

### India-only by design

| | Pagar uses | Pagar never uses |
|---|---|---|
| **Law** | Code on Wages 2019, Code on Social Security 2020, Code on Industrial Relations 2020, Code on OSH 2020, payment of gratuity law, state PT Acts, Income-tax Act 2025 (TDS sanity only), Indian Contract Act 1872 | US/California law, FLSA, IRS, FICA, W-2, 401(k), US states |
| **Money** | INR (₹), integer paise, Indian grouping (`₹1,00,000`) | USD, `$`, US grouping |
| **Place & people** | Indian states and UTs, Indian payroll documents, 10 Indian languages + English | US states, US pay stubs, non-Indian payroll |
| **Wrong document** | Clear refusal: *"Pagar only supports Indian payroll documents in INR (₹). This looks like a non-Indian document."* | Silently mapping a US document onto Indian rules |

A keyless test enforces the rule pack, fixtures and formatters. See spec §0.1: [`research/feature-addendum-20261229.md`](research/feature-addendum-20261229.md).

---

## What is live (updated at each stage gate)

| Feature | Status |
|---|---|
| F2 Payslip Truth audit | Engine + tests done (Stage 1); report UI + Document AI pending (Stages 2–3) |
| F1 Offer Truth decode | Engine + tests done (Stage 1); report UI + Document AI pending (Stages 2–3) |
| F3 50% wage-rule check | Engine + tests done (Stage 1); highlighted in report UI (Stage 3) |
| F4 Clause risk decoder | Rule thresholds + quote verification done (Stage 1); extraction + UI pending (Stages 2–4) |
| F9 Grounded voice Q&A | Planned — Stage 5 |
| F10 HR action pack | Planned — Stage 4 |
| F12 Privacy-by-default | Planned — Stage 4 |
| F5 Offer ↔ payslip match (P1, time-gated) | Not promised — only if P0 green |

Nothing in this table is claimed live until it works on the deployed URL. Rejected ideas (generic salary chatbot, streaks/badges, EPFO login, salary roast, Form 16/AIS check, tax filing, avatar/telephony, blockchain vault) will not appear as fake buttons.

---

## Planned stack

- **App:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4, deployed on Vercel (Node runtime, server-only API key).
- **Sarvam:** Document AI Parse + Extract, Saaras v4 STT, Prism Decisions, Sarvam 105B, Bulbul v4 Flash TTS.
- **Engine:** pure TypeScript, integer paise, dated rule pack as data, Vitest tests (35+).
- **Privacy:** no database, no document logs, no final-answer cache, PII redaction before text LLM, clear-session button.

```
offer letter / payslip PDF
        │
        ▼
Sarvam Document AI Parse + Extract (async submit → poll → result)
        │
        ▼
Confirm/correct fields (or manual entry — same engine)
        │
        ▼
Deterministic India rule engine ──► findings JSON (rule, money, math, source, severity)
        │
        ├──► Report UI + clause cards
        ├──► HR action pack (email, follow-up, evidence list)
        └──► Grounded voice Q&A (Saaras → Prism → 105B → Bulbul) + citation + refusal
```

---

## Repository map

| Path | What it is |
|---|---|
| [`WORKFLOW.md`](WORKFLOW.md) | Stage-wise build plan, gates, timeline, risks, cut order, live status board |
| [`research/`](research/) | Decision record: 9 tracks scanned, council scores, India-only spec, feature scorecard, 26 Dec council report |
| `src/` | Next.js app and deterministic engine (being built) |
| `tests/` | Engine, India-only, jurisdiction, action-pack, voice-grounding tests (being built) |
| `public/samples/` | Three synthetic Indian sample PDFs (being built) |
| `docs/` | Architecture, rule sources, test matrix, demo script (being built) |

**Start here:** [`WORKFLOW.md`](WORKFLOW.md) → then [`research/feature-addendum-20261229.md`](research/feature-addendum-20261229.md).

---

## Local development

Requirements: Node 24+, pnpm 12+.

```bash
pnpm install
cp .env.example .env.local     # add SARVAM_API_KEY locally; never commit it
pnpm dev                       # http://localhost:3000
```

Planned checks once Stage 1 lands: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

---

## Credits and provenance

- New repo and new product for the Sarvam Year-End Hackathon (29–30 Dec 2026).
- Builds on the builder's earlier India payroll work (`j4yop/payhaq`) only as cited inspiration for Indian rules; Pagar's engine is written fresh in TypeScript. No pre-pivot US/California research notes from that project are used or copied.
- Statutory sources are listed in [`research/feature-addendum-20261229.md`](research/feature-addendum-20261229.md) §11 and will be maintained in `docs/rule-sources.md`.
- Pagar is not a law firm and does not give legal advice. Findings show the rule, source, effective date and confidence so the user can confirm with payroll or a professional.

**License:** MIT (add `LICENSE` before submission if the organizer requires it).
