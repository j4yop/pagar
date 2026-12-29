# Pagar rule sources — v1

Every rupee output in Pagar is computed by the deterministic engine from documented inputs and a dated, cited rule in `src/lib/rules/rule-pack.ts`. This file mirrors the rule pack and the product addendum (`research/feature-addendum-20261229.md` §6–§7). If code and this table disagree, the code and its tests win and this file is a bug to fix.

**Scope:** India only — Indian labour law, INR (₹) in integer paise, Indian states and UTs. Non-Indian documents are refused at the jurisdiction gate and never mapped onto Indian rules. **Not legal or tax advice.**

**Status legend**

| Severity | Meaning |
|---|---|
| `error` | Clear arithmetic or verified-rule violation. Only `error` + `kind: "over_deduction"` findings sum into **Clear over-deduction this month**. |
| `likely` | Rule applies but its application is new or a state source is not yet dated as official. Separate annualised gap; never added to the clear total. |
| `verify` | Ambiguous or grey-zone; Pagar makes **no rupee claim** and asks payroll / the reader to confirm. |
| `ok` | Checked and within the rule (tolerance applied). |
| `not_checked` | Inputs or a verified state pack are missing; nothing is claimed. |

**Rounding tolerance:** PF / ESI / PT use `min(₹2, 1% of expected)` (`statutoryTolerance`). Net-pay arithmetic uses exact ₹1. CTC arithmetic uses ±₹10 (monthly × 12 rounding). Variable % uses ±0.10 percentage points. All money is integer paise; no floats.

---

## 1. Payslip audit (F2, F3)

| Rule ID | What the engine computes | Effective from | Source in rule pack | Confidence | Severity / caveat |
|---|---|---|---|---|---|
| `WAGE_50_2019` | Let T = total monthly remuneration (gross earnings) and B = Basic + DA + retaining allowance. If B/T < 50%: floor = 50% × T; extra = floor − B. PF impact = 12% × extra each side, ceiling-aware (range if actual basis possible); gratuity impact = 15/26 × extra per year; total annual retirement gap = 2 × PF/month × 12 + gratuity. | 2025-11-21 | <https://www.simpletaxindia.net/2025/11/wages-under-labour-code.html> | high on rule; `likely` on impact | **likely**, `kind: statutory_gap`. Code on Wages 2019 s.2(y) first proviso; central rules 8 May 2026. Special allowance is not in the statutory exclusion list, so the real impact can be larger. Never legal advice. |
| `PF_CEILING_2026_09_17` | Expected employee PF = 12% × min(Basic+DA, ₹25,000). Maximum permissible base = 12% × actual Basic+DA. Representation: ₹3,000–₹3,600 for Basic+DA ₹30,000. EPS cap = 8.33% × capped wages, max ₹2,082.50. | 2026-09-17 | <https://kredily.com/pf-wage-ceiling-25000> | high | **error** only above the highest permissible base; **verify** below expected or when PF is missing and applicability is unknown; **ok** within range. Coverage: 20+ employee establishments; excluded employees who joined above the ceiling; employer may contribute on actual wages above the ceiling. `pfApplicable: false` is respected only when explicitly confirmed. |
| `PF_CEILING_LEGACY` | For pay months before 2026-09: ceiling ₹15,000; expected employee PF = 12% × min(Basic+DA, ₹15,000). | 2014-09-01 | <https://www.epfindia.gov.in/> | high | Same PF logic with the legacy ceiling. |
| `PF_SPLIT_2026_09` | September 2026 only: 1–16 Sep ceiling ₹15,000 prorated 16/30 → cap ₹8,000; 17–30 Sep ceiling ₹25,000 prorated 14/30 → cap ₹11,666.67. Capped basis ₹19,666.67 → PF ₹2,360; ₹20,000 earner → basis ₹17,333.33 → PF ₹2,080. | 2026-09-01 | <https://www.indianhrm.com/blog/september-2026-pf-split-month-calculation> | high | Above the split ceiling but within actual-basis is kept **verify** for September 2026 (employers may present differently). |
| `ESI_2026_11_21` | Ceiling ₹21,000/month (₹25,000 for persons with disability); employee 0.75% of gross; employer 3.25% (stored for future use). | 2026-11-21 | <https://www.corplawupdates.in/updates/esi-wage-ceiling-21000-code-social-security-2026> | high on ceiling/rates; medium on base in grey zones | **error** only when **both** gross and Basic+DA exceed the ceiling and ESI was deducted; **verify** with **no rupee claim** when gross > ceiling but Basic+DA ≤ ceiling; missing ESI → **verify** (coverage question); **ok** when both above and no ESI, or within tolerance. S.O. 6339(E) / S.O. 6338(E), Code on Social Security 2020. |
| `PT_KA` | Karnataka: monthly gross ≥ ₹25,000 → ₹200/month; February ₹300; below → ₹0. Annual estimate ₹2,500. | 2025-04-01 | <https://ptax.karnataka.gov.in/> | high | Exact match **ok**; above → **error**; below → **verify** (possible mid-year joiner/first payslip). Karnataka Act 33 of 2025. |
| `PT_MH` | Maharashtra: men ≤ ₹7,500 nil; ₹7,501–10,000 ₹175; > ₹10,000 ₹200 (₹300 in February). Women ≤ ₹25,000 nil; > ₹25,000 ₹200 (₹300 in Feb). | 2026-04-01 | <https://academy.salarybox.in/professional-tax/maharashtra> | medium | Gender is optional. Below ₹25,000 with no gender → **verify**, no rupee claim (men and women schedules differ). Above ₹25,000 both schedules are ₹200/₹300, so it is checked without gender. Verify against the state portal. |
| `PT_WB` | West Bengal monthly slabs: ≤ ₹10,000 nil; 10,001–15,000 ₹110; 15,001–25,000 ₹130; 25,001–40,000 ₹150; > ₹40,000 ₹200. | 2026-04-01 | <https://hrone.cloud/blog/professional-tax-slab-rates-2026-27> | medium | Exact slab **ok** / **error** above / **verify** below. Verify against the state portal. |
| `PT_AP_TG` | Andhra Pradesh / Telangana: ≤ ₹15,000 nil; 15,001–20,000 ₹150; > ₹20,000 ₹200. | 2026-04-01 | <https://hrone.cloud/blog/professional-tax-slab-rates-2026-27> | medium | Exact slab **ok** / **error** above / **verify** below. Verify against the state portal. |
| `PT_TN` | Tamil Nadu half-yearly reference: ≤ ₹21,000 nil; 21,001–30,000 ₹180; 30,001–45,000 ₹425; 45,001–60,000 ₹930; 60,001–75,000 ₹1,025; > ₹75,000 ₹1,250. Monthly reference ≈ half-yearly ÷ 6. | 2026-04-01 | <https://hrone.cloud/blog/professional-tax-slab-rates-2026-27> | medium | **verify only** — never flags an error. Monthly deduction and last-month adjustment practices vary. |
| `PT_NIL` | No-PT states in the 2026 pack. Delhi → any PT deducted is an **error**; Uttar Pradesh, Haryana, Rajasthan, Punjab, Himachal Pradesh, Uttarakhand → **likely**. No deduction → **ok**. | 2026-04-01 | <https://www.esalahkaar.com/blog/what-is-professional-tax-on-your-salary-2026-india-guide> | medium | Delhi's no-PT position is verified for v1. Other no-PT states stay `likely` until their state portals are dated in the pack. |
| `PT_STATE_NOT_IN_PACK` | Any other Indian state/UT with a PT levy not in the verified pack, or "Other / not sure". | 2026-12-29 | <https://www.esalahkaar.com/blog/what-is-professional-tax-on-your-salary-2026-india-guide> | low | **not_checked**, no rupee claim. All 28 states + 8 UTs are selectable in the picker. |
| `GRATUITY` | Formula: 15/26 × last drawn Basic+DA × years of service; annual accrual = 15/26 × monthly Basic+DA (≈ 4.81% of annual Basic+DA). Eligibility: 5 years (fixed-term 1 year under the Code). | 2025-11-21 | <https://labour.gov.in/> | high | Employer cost, not an employee deduction. If a payslip shows "gratuity" in deductions → **verify**, not a clear over-deduction. Gratuity inside CTC is excluded from in-hand cash. |
| `TDS_SANITY_2026_27` | FY 2026-27 new regime: 0–4L nil; 4–8L 5%; 8–12L 10%; 12–16L 15%; 16–20L 20%; 20–24L 25%; > 24L 30%. Standard deduction ₹75,000; s.87A rebate up to ₹60,000 (zero up to ₹12L taxable / ₹12.75L gross) with marginal relief; 4% cess. Monthly ≈ annual ÷ 12. | 2026-04-01 | <https://taxclue.in/income-tax-slab-fy-2026-27> | high on slabs; low on any individual's actual TDS | **ok** within 10% (min ₹2) of the sanity estimate or when both are zero; otherwise **verify**. **Never `error`.** Assumes new regime, no other income, no declarations, no previous-employer salary. |
| `NET_ARITH` | Computed net = total earnings − (employee PF + ESI + PT + TDS + gratuity-as-deduction + other deductions). | 2026-01-01 | <https://www.simpletaxindia.net/2025/11/wages-under-labour-code.html> | high | **error** if \|net paid − computed net\| > ₹1, `kind: arithmetic` (not summed into over-deduction). Other unmapped/duplicate deduction lines → **verify** with no rupee claim. |

## 2. Offer decode (F1) and clause decoder (F4)

| Rule ID | What the engine computes | Effective from | Source in rule pack | Confidence | Severity / caveat |
|---|---|---|---|---|---|
| `OFFER_CTC_ARITH` | Stated CTC vs sum of fixed gross + variable + joining bonus + employer PF + gratuity (tolerance ±₹10). Variable % actual vs stated (±0.10pp). Monthly fixed components × 12 vs annual fixed gross. | 2026-12-29 | <https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check> | high | CTC gap → **error**; variable % mismatch or monthly/annual mismatch → **verify**. First-year in-hand = fixed gross + variable paid + joining bonus − employee PF − PT − TDS, shown at 0% / 50% / 100% variable (assumptions visible). |
| `CLAUSE_BOND` | Bond amount, duration, stated training cost. | 2026-12-29 | <https://masaischool.com/blog/how-to-read-a-job-offer-letter-in-india-clauses-to-check> | medium | High if duration > 24 months, no training cost stated, bond > stated training cost, or full/gross recovery; medium otherwise. Obligation indicator only — never "illegal". Enforceability turns on reasonableness and actual cost (SC upheld a ₹2 lakh / 3-year bank bond on 14 May 2025 on its facts). |
| `CLAUSE_CLAWBACK` | Joining / retention bonus, clawback window, pro-rata vs all-or-nothing, gross vs net, employer-termination trigger. | 2026-12-29 | (same) | medium | High if all-or-nothing, > 12 months, gross recovery, or clawback on employer termination without cause. |
| `CLAUSE_NOTICE` | Notice after confirmation / during probation, buyout basis. | 2026-12-29 | (same) | medium | High if ≥ 90 days, dual standards, or uncapped buyout; medium if > 60 days or not stated. |
| `CLAUSE_PROBATION` | Probation length, extension, confirmation wording. | 2026-12-29 | (same) | medium | High if unlimited extension; medium if extendable once or 6+ months. |
| `CLAUSE_NON_COMPETE` | Post-employment duration and scope. | 1872-09-01 | <https://www.indiacode.nic.in/> | high (legal anchor) | Flagged as restrictive; post-employment restraints are generally void under s.27 Indian Contract Act 1872 (confidentiality/non-solicit may survive). High if > 12 months; medium otherwise; not a legal opinion. |
| `CLAUSE_VARIABLE` | Variable % of CTC, discretion, conditions, guaranteed minimum. | 2026-12-29 | (offer-letter source) | medium | High if > 20% of CTC or discretionary with no stated minimum; medium if conditional. |
| `CLAUSE_RELOCATION` | Amount, service window, pro-rata. | 2026-12-29 | (offer-letter source) | medium | High if no pro-rata / full repayment before 24 months; medium otherwise. |
| `CLAUSE_ESOP` | Vesting schedule and cliff. | 2026-12-29 | (offer-letter source) | low | Always **medium** obligation risk; equity shown as contingent, never added to in-hand and never valued. |
| `CLAUSE_BGV` | Background check and discrepancy wording. | 2026-12-29 | (offer-letter source) | medium | High only if broad "any discrepancy = termination" wording; otherwise low. |

**Quote integrity (all clauses):** every quote must be a substring of the parsed document after NFKC / case / curly-quote / whitespace normalisation. If it is not, the best local window similarity must be ≥ 0.95, in which case the quote is marked `approx`; otherwise the clause is dropped, never paraphrased or invented. Records without a quote come only from manual structured entry.

## 3. Jurisdiction gate

| Rule ID | What the engine does | Effective from | Source | Confidence | Caveat |
|---|---|---|---|---|---|
| `JURISDICTION_IN` | `checkJurisdiction(text, fields)` refuses documents carrying a dollar sign, USD/`US$`, "United States"/US, SSN, W-2, 401(k), FICA, IRS, Medicare, "state income tax", or US state names. Returns `{ allowed: false, reason: "NON_INDIAN_DOCUMENT", message }` with the exact message. | 2026-12-29 | <https://www.sarvam.ai/year-end-hackathon> | high | Pagar audits Indian payroll documents in INR only. Denylist lives in `src/lib/rules/non-indian-markers.ts` and is never used as rule input or fallback. |

## 4. Deliberately out of scope (v1)

- Every non-Indian rule: US/California law, FLSA, IRS, FICA, W-2, 401(k), USD and US states — refused at the gate, never mapped.
- Form 16 / AIS reconciliation, old-regime TDS certainty, tax filing, investment advice.
- PF passbook / EPFO login or sync; multi-payslip trend analysis.
- Unverified Indian state PT schedules, minimum-wage/overtime by scheduled employment.
- Legal enforceability opinions — clause risks are obligation indicators only.

## 5. Verification

- Engine tests: `tests/*.test.ts` (133 tests, `pnpm test`). Includes the worked examples (payslip A, payslip B, offer, 50% rule, September 2026 split month), tolerance boundaries, India-only scan and anti-hardcoding scan.
- Every finding carries `ruleId`, `inputs`, `formula`, `result`, `sourceUrl`, `effectiveFrom`, `confidence` and `severity` for the report UI and the HR action pack.
