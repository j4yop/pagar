# Research archive — Sarvam Year-End Hackathon

> **Why this is in the Pagar repo.** This folder is the decision record behind Pagar: nine tracks scanned, top three shortlisted, nine ideas scored, Pagar picked at 8.55/10, then narrowed to seven P0 features for the India-only build. The app does not import anything from this folder. Raw scraped third-party evidence (board snapshots, other teams' READMEs) is intentionally not republished here; canonical product + build docs live at the repo root (`README.md`, `WORKFLOW.md`) and in `docs/`.

**Recommendation: Save More Money → Pagar (salary-truth agent).**
**Current 29 Dec 2026 spec: [`feature-addendum-20261229.md`](feature-addendum-20261229.md) — start here.**

## Read this first

- **Upgraded live spec (29 Dec, current):** [`feature-addendum-20261229.md`](feature-addendum-20261229.md) — seven P0 features, P1 time gate, eight rejects, the cited 2025–26 rule pack, the India-only scope (§0.1), anti-hardcoding architecture, synthetic sample documents, remaining-hours build plan and demo script.
- **Upgraded spec, visual version (HTML):** [`pagar-upgrade-20261229.html`](pagar-upgrade-20261229.html)
- **Feature priority scorecard (PNG):** [`council/feature-scorecard-20261229-085141.png`](council/feature-scorecard-20261229-085141.png) — built by [`council/make_feature_scorecard.py`](council/make_feature_scorecard.py) from [`council/feature_scores.json`](council/feature_scores.json)
- **Visual council report (26 Dec):** [`council-report-20261226-231024.html`](council-report-20261226-231024.html)
- **Final report (26 Dec; track and project decisions stand, feature list and timeline superseded):** [`final-report-20261226-231024.md`](final-report-20261226-231024.md)
- **Full council transcript:** [`council-transcript-20261226-231024.md`](council-transcript-20261226-231024.md)
- **Matplotlib council scorecard (26 Dec):** [`council/council-scorecard-20261226-231024.png`](council/council-scorecard-20261226-231024.png)

## Council inputs

- Research dossier v2: [`council/dossier-v2.md`](council/dossier-v2.md)
- Five advisor reports: [`council/advisor-reports.md`](council/advisor-reports.md)
- Anonymous peer review: [`council/peer-review.md`](council/peer-review.md)
- Idea scores data: [`council/scores.json`](council/scores.json)
- Feature scores, build timeline and tiers: [`council/feature_scores.json`](council/feature_scores.json)

## Evidence data

Raw board snapshots, wall snapshots and scraped GitHub READMEs are kept locally with the researcher and are not republished in this repository. Key findings from those snapshots are summarised in the council inputs and in `feature-addendum-20261229.md`.

## One-line verdict

Do not build another reading app, gym coach, or subscription detector. Build Pagar: offer letter or payslip in → real in-hand + statutory audit + offer traps + voice explanation + HR action out. It is first of nine ideas at 8.55/10, ahead of Pehla Kadam (7.90) and Khaana Ke Baad (7.55). The 29 Dec upgrade narrows it to seven live-tested P0 features with a dated statutory rule pack and an explicit anti-hardcoding contract.

**India-only by design:** Indian labour law (Code on Wages 2019, Code on Social Security 2020, state PT Acts, Income-tax Act 2025 sanity only, Indian Contract Act 1872), INR in integer paise displayed with Indian digit grouping (₹1,00,000), Indian states/UTs, Indian languages. No US/California law, USD, W-2/401(k)/FICA/IRS or US states; non-INR/US documents are refused at the jurisdiction gate. The old US/California notes in `payhaq/research/` are pre-pivot history only and must not be copied into Pagar — only PayHaq's India rules engine is reused as an attributed dependency.

## Caveats

No official winners exist yet. Benchmarks are current public leaders, not announced results. Live links were checked for HTTP 200/title, not fully exercised end-to-end. Feature scores are planning judgments, not a re-run of the idea council. X/Twitter, Reddit-via-agent-reach and host WebSearch failed; TikTok/Instagram site searches returned no relevant current-hackathon project videos. Statutory rules rest on reputed secondary 2026 sources plus the Karnataka official schedule; attach the gazette PDFs (S.O. 5109(E), S.O. 6339(E)) and verify state PT portals before submission.
