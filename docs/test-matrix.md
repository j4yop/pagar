# Test matrix — Pagar

**Last run:** 29 Dec 2026, 22:10 IST · `pnpm test` **161 passed / 161** across 16 files; `pnpm typecheck`, `pnpm lint`, `pnpm build` green; live `pnpm smoke` passed on the canonical URL.

## 1. Automated checks

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm smoke        # live URL checks; set PAGAR_URL=http://localhost:3000 for local
```

| File | What it proves |
|---|---|
| `tests/format.test.ts` | INR en-IN formatting, parses, paise rounding, range rendering |
| `tests/pf.test.ts` | PF ceiling, September 2026 split month, EPS, actual-basis range |
| `tests/esi.test.ts` | ₹21,000 / ₹25,000 PwD ceiling, 0.75% employee, 3.25% employer, grey zone |
| `tests/pt.test.ts` | Karnataka, Maharashtra, West Bengal, Andhra/Telangana, Delhi nil, other states |
| `tests/tds.test.ts` | FY 2026-27 new-regime sanity, ₹75,000 standard deduction, 87A, cess, marginal relief |
| `tests/wage50.test.ts` | 50% floor, PF/gratuity deltas, `likely` classification |
| `tests/payslip-audit.test.ts` | Payslip A/B worked examples, clear vs likely separation, sorting and tolerances |
| `tests/offer-decode.test.ts` | CTC anatomy, 0/50/100% scenarios, employer cost, clause risks |
| `tests/clauses.test.ts` | Quote verification, risk thresholds, HR questions, rejected-quote dropping |
| `tests/jurisdiction.test.ts` | India-only gate and non-INR/non-Indian refusal |
| `tests/india-only.test.ts` | No US/California/USD/US-state fallback in engine/rules; no sample strings in engine/rules |
| `tests/extract.test.ts` | Real sample PDFs → exact payslip/offer fields; clause fields; fresh-format parsers; missing fields stay low-confidence |
| `tests/action-pack.test.ts` | Payslip/offer emails, selected findings only, rule/date/amount, follow-up, evidence, no auto-send |
| `tests/privacy.test.ts` | PAN, Aadhaar, UAN, ESI, PF, bank, IFSC, phone, email, employee ID, names redacted; amounts preserved |
| `tests/voice-grounding.test.ts` | Routing, refusal, citations, unsupported rupee rejection, deterministic fallback |
| `tests/api.test.ts` | Real route handlers: sample upload local fallback, image no-key 503, payslip/offer interpret, non-Indian 422, typed voice, out-of-scope refusal, audio 503 |

## 2. Expected sample outcomes (deterministic)

### Payslip A — synthetic Karnataka, November 2026

- Gross ₹50,000; Basic ₹18,000 (36% of gross); PF employee/employer ₹2,160; PT ₹200; net ₹47,640.
- **Clear over-deduction this month: ₹0.**
- **Likely statutory gap: ₹24,198/year.** 50% floor ₹25,000; extra ₹7,000/month; PF ₹840/month each side; gratuity ₹4,038/year; total retirement ₹24,198/year.
- ESI grey zone: `verify`, no rupee claim.
- `pnpm test` asserts these exact values.

### Payslip B — synthetic Delhi, November 2026

- Gross ₹60,000; Basic ₹30,000 (exactly 50%); PF ₹7,200 (on gross), ESI ₹450, PT ₹200; net ₹52,150.
- **Clear over-deduction this month: ₹4,250–₹4,850.**
  - PF: ₹3,600–₹4,200 over (₹7,200 vs ₹3,000–₹3,600).
  - ESI: ₹450 over.
  - Delhi PT: ₹200 over.
- 50% rule: `ok` at exactly 50%.
- `pnpm test` asserts these exact values.

### Offer — synthetic ₹12,00,000 CTC

- Fixed ₹9,00,000; variable ₹1,96,692 (16.4%); joining bonus ₹50,000; employer PF ₹36,000; gratuity ₹17,308; computed CTC ₹12,00,000.
- Monthly fixed ₹75,000: Basic ₹30,000 (40%), HRA ₹15,000, special ₹30,000.
- First-year bank in-hand: **₹9,11,500 at 0%**, **₹10,09,846 at 50%**, **₹11,08,192 at 100%** variable.
- Regular monthly cash at 0% excluding the one-time bonus: **₹71,792**.
- Clause risks: bond high (₹1,50,000 / 24 months, no training cost stated), clawback high (12 months, all-or-nothing), notice high (90/30, uncapped buyout), variable high (16.4%, discretionary, no minimum), probation medium (6 months, extendable once), non-compete medium (12 months post-employment), BGV low.
- All clause quotes verify against the PDF.

## 3. Live smoke checklist (deployed URL)

Run in an incognito window, mobile 390 px and desktop 1440 px:

- [ ] Landing loads with no console errors and no horizontal overflow.
- [ ] **Run sample** on Payslip A → confirm screen shows month 2026-11, state Karnataka, net 47,640 → report shows clear ₹0 and likely ₹24,198/year.
- [ ] **Run sample** on Payslip B → report shows clear ₹4,250–₹4,850 with PF/ESI/PT cards.
- [ ] **Run sample** on the offer → report shows ₹12,00,000 CTC, 0/50/100% scenarios, verified clause quotes.
- [ ] Edit a value in confirm → report changes; **Edit inputs** returns to the same edited form (state is kept).
- [ ] Manual payslip entry (no file) produces the same audit.
- [ ] HR action pack: select/deselect findings, copy email, follow-up, evidence list; nothing auto-sends.
- [ ] **Ask Pagar**: typed “What is the biggest issue?” returns a grounded answer with a finding ID; “Can you file my tax return?” is refused.
- [ ] Privacy link opens `/privacy`; **Clear session** returns to landing and no salary data remains.
- [ ] Non-Indian fixture (USD + California + W-2) is refused with the exact message.
- [ ] With `SARVAM_API_KEY` configured: Document AI source badge appears, a scanned/image upload parses, and voice mic returns transcript + spoken answer. Without the key: born-digital PDF source says “Local PDF text layer”; image upload returns the honest key/manual message; typed Q&A still works.

## 4. What is not claimed

- No **F5 Offer ↔ payslip match** button; it is roadmap only.
- No tax filing, EPFO login/passbook sync, Form 16/AIS check, investment advice or legal opinion.
- No auto-send to an employer.
- No database/history; clearing the tab loses the report (by design).

## 5. Useful commands

```bash
# Regenerate synthetic PDFs
python3 scripts/make-samples.py

# Local production check
pnpm build && pnpm start

# Health without exposing the key
curl -s https://pagar-main-ec61.vercel.app/api/health
```
