# Pagar — 2:30 demo script

**Goal:** show a real audit, a real HR email and a grounded answer — not a slideware tour. Record at 1440×900, browser zoom 100%, incognito window, no dev badge. Use the deployed URL. Keep the cursor deliberate and let the rupee numbers land.

| Time | Shot | Say / do |
|---|---|---|
| 0:00–0:12 | Landing hero | “Your offer says ₹12 LPA. Your payslip says something else. Pagar is the India-only salary-truth agent: payslip or offer in, a cited statutory audit and the HR email out.” |
| 0:12–0:25 | Scroll to **Start with the document** | “Three synthetic PDFs go through the same live pipeline as a real upload. No sample branch, no precomputed report.” |
| 0:25–0:55 | Click **Run sample** on **Payslip B · Delhi** → confirm | “Pagar reads the payslip, then asks me to confirm every field. Month, state, Basic, PF, ESI, PT, net paid. Missing values are marked, never guessed.” |
| 0:55–1:20 | Click **Check my payslip** → report | “Here is the number that matters: ₹4,250–₹4,850 of clear over-deduction this month. PF was charged on gross instead of Basic, ESI continues above the ₹21,000 ceiling, and Delhi charges no professional tax. Each card has the formula, rule ID, effective date and source.” |
| 1:20–1:35 | Open **Show the math** on PF; scroll to **Likely statutory gap** | “The 50% wage-rule gap is separate: ₹24,198 a year on Payslip A, labelled likely. Pagar never adds likely money to the clear total.” |
| 1:35–1:50 | Scroll to **HR action pack**; select PF/ESI/PT; copy | “Select the findings. Pagar writes the email, the follow-up and the evidence checklist. It never sends anything — I copy it and send it myself.” |
| 1:50–2:05 | Back to landing → **Run sample** on the offer → report | “CTC ₹12,00,000 is not cash. Fixed ₹9,00,000; variable ₹1,96,692; joining bonus ₹50,000. At 0% variable the year-one average is ₹9,11,500, and regular monthly cash excluding the one-time bonus is ₹71,792. The bond, clawback, notice and non-compete cards quote the actual offer text.” |
| 2:05–2:22 | Click **Ask Pagar about this report**; type “Which clause should I ask about first?” (or speak in Hindi if key is configured) | “Answers route to a finding ID. The numeric guard rejects any rupee amount that is not already in the audit. With Sarvam configured, Saaras transcribes, Prism routes, 105B phrases and Bulbul speaks — in 11 languages.” |
| 2:22–2:30 | Close panel → **Privacy** → **Clear session** | “No database. No document logs. PII redacted before any text model. Clear session and the tab is empty. Pagar: India-only, INR-only, and honest about what it could not check.” |

## Capture notes

- If `SARVAM_API_KEY` is configured: show the **Sarvam Document AI** source badge, a voice question with transcript + audio player, and the answer source label “105B + numeric guard”.
- If it is not: show **Local PDF text layer**, typed grounded Q&A (label “deterministic + guard”) and say plainly: “Document AI and speech switch on with the server key; the audit and the typed answer do not depend on it.”
- Do not show the `/api/health` key state or any `.env` file. Never display a key.
- Use the synthetic samples only; no real payslip or personal data on camera.
- End on the live URL and repo URL in the description, not on a title card.

## Export

- 1920×1080 or 1440×900, H.264 MP4, 24–30 fps, clear audio.
- File name `pagar-demo.mp4`; the captioned 68-second cut is in `public/pagar-demo.mp4`.
- Upload to the submission form; keep the repo README’s live URL and sample links.
