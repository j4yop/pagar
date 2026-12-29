# Council — five advisor deliberations

**Method note:** the council was executed in-session after parallel subagent calls were unavailable under the provider’s free-tier limits. The five lenses were scored independently before synthesis. This is the same council protocol (five lenses → anonymous peer review → Chairman) with sequential execution.

## Advisor scorecard (holistic, 1–10)

Scores below are each advisor’s holistic judgment, using their own weighting. They are **not** the final weighted score; the Chairman’s common-rubric table is separate.

| Idea | Contrarian | First Principles | Expansionist | Outsider | Executor |
|---|---:|---:|---:|---:|---:|
| **S1 Pagar / PayHaq** | **8.0** | **8.6** | **8.3** | **8.8** | **9.0** |
| G3 Pehla Kadam | 7.2 | 7.6 | **8.8** | 7.8 | 7.4 |
| G2 Khaana Ke Baad | 7.0 | 7.5 | 7.7 | 7.8 | 7.3 |
| S2 Kata | 6.5 | 6.8 | 7.2 | 6.9 | 6.6 |
| G1 Sthir | 5.8 | 6.6 | 6.8 | 6.7 | 6.3 |
| R3 Kinaara | 6.0 | 6.3 | 6.6 | 6.4 | 6.1 |
| S3 Dawa Daam | 5.8 | 6.4 | 7.0 | 6.2 | 5.7 |
| R2 Aage Padho | 5.4 | 5.8 | 6.0 | 5.9 | 5.5 |
| R1 Aakhri Panna | 5.0 | 5.4 | 5.6 | 5.5 | 5.2 |

---

## 1. The Contrarian / Red Team

**Scorecard:** S1 8.0 · G3 7.2 · G2 7.0 · S2 6.5 · G1 5.8 · R3 6.0 · S3 5.8 · R2 5.4 · R1 5.0. I weighted demo reliability and originality against the actual field most heavily.

**Critique.** Most of these ideas die on contact with the current field. G1 Sthir is the clearest casualty: MudraCoach is live, reads physio notes and blood reports with Document AI, tracks joints, runs Prism injury-risk checks, and speaks 10 languages. Sthir would arrive late to a lane that already has a better-armed entrant. R1 Aakhri Panna is worse: Left Hanging already makes the book ring, read aloud, hang up mid-sentence, and ask what happened next; Missed Call and Shravan Smaran own the phone-call framing; Manan owns recall. R2 is a feature inside Folio/Manan/Left Hanging. R3 Kinaara is the best Read More Books idea, but Blurt already records “what stuck” as a voice reading journal, and Vākya Vault/Jirah own adjacent memory/debate territory. Read More Books is a graveyard of originality.

S2 Kata is not a product; it is a feature Lekha already ships, and Autopay Katha/SpendShield are aimed at the same recurring-debit leak. S3 Dawa Daam is a health product wearing a money hat; generic-medicine apps already exist, and a wrong molecule is a real-world harm. G2 Khaana Ke Baad is a walking app with a carb-estimation premise that is too shaky to defend under questioning. G3 Pehla Kadam has the cleanest white space, but a male solo builder making “women-first fitness” can look like a positioning trick unless the product is visibly built around real constraints, not pink branding; and exercise advice can hurt someone.

S1 survives because it is the only idea where the **artifact is the moat**: an actual offer letter or payslip goes in, a deterministic audit finds a rupee error, and the user leaves with a cited rule and an HR message. Pramaan Vaani is adjacent and strong, but it does annual Form 16 vs AIS tax reconciliation, not monthly salary/offer verification. That distinction must be on the first screen, not buried in the README. The fatal risks are document extraction failures and prior-work optics. If the demo uses a synthetic document that conveniently parses, judges will smell it. Use three real-looking formats, show a failed parse gracefully, and keep the math outside the LLM.

**Verdict.** Best track: **Save More Money**. Best idea: **S1 Pagar / PayHaq**. Top 3: S1, G3, G2. Strongest argument against S1: Pramaan Vaani has already trained judges to expect a double-read, abstaining document tool, and a weaker version of that will look derivative. What must be true: the live demo catches a real statutory error in under 60 seconds, with the rule and the rupee amount visible. First 48 hours: freeze the sample corpus; build the rules engine and audit report before any UI polish; add only the Sarvam calls that change the outcome; test the live link with a stranger.

---

## 2. The First Principles Thinker

**Scorecard:** S1 8.6 · G3 7.6 · G2 7.5 · S2 6.8 · G1 6.6 · S3 6.4 · R3 6.3 · R2 5.8 · R1 5.4. I weighted whether the loop changes the user’s outcome, then Sarvam necessity.

**Critique.** Strip the labels and ask what job is being done. In Save More Money, the user does not need another budgeting chat or a prettier expense tracker. They need to know whether the number on their payslip is correct, and what to do if it is not. S1 has a causal chain: document → verified numbers → rule breach → action. The LLM must not do arithmetic; a deterministic engine owns truth, while Sarvam owns reading, language, classification and explanation. That separation is the correct architecture, and it is why the idea can survive a judge asking “how do you know?”

G3 has a real loop — plan, perform, adapt — but the exercise content is the product. If the model is only choosing from a static list and reading it aloud, it is a TTS wrapper with a nice wedge. To be structurally strong, G3 needs a deterministic safety layer, a genuinely adaptive progression, and a habit loop that works when the user is tired, PMSing, or has no equipment. That is a bigger content build than it looks. G2 is a real behavior loop, but its premise is weaker: voice-estimated carb load is a band, not a measurement, and the medical claim carries the product. S2 is a feature inside Lekha. The reading ideas are mostly features of Manan/Left Hanging: recap, recall, annotation, accountability.

S1’s premise is sound because salary errors are **checkable**. PF, ESI, professional tax, TDS, gratuity and offer-letter clauses have rules; a tool can cite them. The user’s outcome is a number and a message, not a vibe. That is also why it can be tested: construct a payslip with a known error, and the engine must find it. The model’s job is to explain, not to decide. That is the strongest structural position in the set.

**Verdict.** Best track: **Save More Money**. Best idea: **S1 Pagar / PayHaq**. Top 3: S1, G3, G2. Strongest argument against S1: if the rules engine is shallow, the product collapses into “calculator plus chatbot,” and the judge will see it in one question. What must be true: every number is traceable to a parsed field and a cited rule; the model never invents a rupee value. First 48 hours: write the audit spec and 20 test cases before the UI; build a deterministic parser fallback; then wire Document AI and voice around it.

---

## 3. The Expansionist / Strategist

**Scorecard:** G3 8.8 · S1 8.3 · G2 7.8 · S2 7.2 · S3 7.0 · G1 6.8 · R3 6.6 · R2 6.0 · R1 5.6. I weighted ceiling, Sarvam strategic value, and the story a judge will repeat.

**Critique.** I am going to disagree with the room. S1 is the safer hackathon bet, but G3 is the bigger company. Women’s fitness in India is under-served in a way that a generic gym-coach clone will never address: time poverty, family surveillance, unsafe streets, no equipment, no confidence, PCOS/thyroid/post-partum/period constraints, and a fitness industry that speaks English and sells mirrors. A voice-first, private, home-based coach that meets a woman where she is could reach millions who will never walk into a gym. That is a product Sarvam should want to exist, because it puts Indian-language voice at the center of a daily health behavior, not at the edge of a document workflow.

S1 is still excellent: it sits on the document that decides a person’s financial life, and “Sarvam reads the paper that decides your salary” is a strong stage line. But it is a utility with a one-time use; G3 is a habit with a daily reason to return. The ceiling for G3 is a women’s health companion that expands into nutrition, cycle-aware training, post-partum recovery and family accounts. The ceiling for S1 is an HR/payroll tool that gets acquired or copied by a payroll incumbent. If the question is “where is everyone thinking too small?”, the answer is women-first fitness.

That said, G3’s execution burden is real. The exercise content and safety layer are the product, not the model. If it is a static list read aloud by Bulbul, it is a TTS wrapper with a cause. It needs a deterministic safe-exercise library, a real adaptation rule set, a period/energy mode, and a habit loop that survives a bad week. The male-builder authenticity risk is real but solvable with research, a clear non-medical scope, and a product built around constraints rather than pink branding. The strongest argument against G3 is that a 68-hour solo build cannot prove the habit loop; the strongest argument for it is that no one else in the field is even trying.

**Verdict.** Best track: **Hit the Gym**. Best idea: **G3 Pehla Kadam**. Top 3: G3, S1, G2. Strongest argument against my pick: it can look like a fitness chatbot with a socially correct wrapper, and exercise advice can hurt someone. What must be true: a real 15-minute voice session works end-to-end, the safety rules are visible, and the woman’s constraints — not the model — are the product. First 48 hours: build the deterministic exercise library and safety rules; ship one complete voice session; add the period/energy adaptation; leave the camera out.

## 4. The Outsider / Domain Skeptic

**Scorecard:** S1 8.8 · G3 7.8 · G2 7.8 · S2 6.9 · G1 6.7 · R3 6.4 · S3 6.2 · R2 5.9 · R1 5.5. I weighted the 90-second judge experience and clarity.

**Critique.** I have 90 seconds and no context. “Your ₹12 LPA offer is actually ₹78,000 a month, and here is the ₹1.4 lakh your employer may owe you” makes me lean in. “A judgment-free fitness coach for Indian women” also makes me lean in, but then I need to see a real workout, not a chatbot. “A walk after meals” sounds like a notification I could set on my phone. “A book calls you and hangs up” is delightful, but I have already seen three versions of it. “Voice margin notes” requires me to understand why I would do that instead of highlighting.

S1’s curse-of-knowledge risk is enormous. Do not open with CTC, PF, EPS, ESI, PT, TDS and gratuity. Open with a document and one sentence: “Find out what you actually take home.” Then show three numbers: what the offer says, what reaches the bank, what is missing. Put the statutory explanation behind a “why?” tap. The first screen should not ask me to sign up; it should offer three sample documents and let me try one. If the result is a wall of tables, I am gone. If the result is “₹1,800 ESI mistake — here is the rule and the email to HR,” I am impressed.

G3’s curse of knowledge is the opposite: the phrase “women-first” may make me expect a pink-themed workout app. Show the real constraints — 15 minutes, no equipment, family around, no camera, period-day modification, a script for “how to handle stares” — and it becomes specific and useful. G2 needs to show the phone call, not explain the carb model. S2 needs to show a leaked subscription and a cancel action, not a dashboard. The reading ideas need a single memorable moment; most of them have one, but it is already someone else’s.

**Verdict.** Best track: **Save More Money**. Best idea: **S1 Pagar / PayHaq**. Top 3: S1, G3, G2. Strongest argument against S1: it can feel like an audit tool for finance nerds. What must be true: a first-time user gets a rupee result and one clear next action in under 90 seconds, with no sign-up. First 48 hours: design the three-sample-document entry screen and the one-screen result before building the full workflow.

---

## 5. The Executor / Pragmatic Engineer

**Scorecard:** S1 9.0 · G3 7.4 · G2 7.3 · S2 6.6 · G1 6.3 · R3 6.1 · S3 5.7 · R2 5.5 · R1 5.2. I weighted what can be live, key-free and reliable by 29 Dec, and rubric points per hour.

**Critique.** With 68 hours, S1 is the only idea with a running start. Jay already has PayHaq: a live payslip auditor, a rules engine, an evidence pack, a Hugging Face model and a Kaggle dataset. The hackathon build should be a **new repo and a new product surface** — Pagar — that reuses the rules engine and adds the offer-letter path, Sarvam Document AI, multilingual voice, and the HR action. That is a legitimate open-source dependency, not a resubmission, if the README says exactly what is new.

The hard parts are document variance and trust. Do not let the LLM extract numbers unsupervised. Use Document AI Extract with a schema plus Parse for cross-check, then a deterministic parser fallback for common layouts; show every field with a confidence and let the user correct it. If extraction fails, degrade to a guided form, not a dead end. The audit engine must have tests: the new ₹25,000 PF ceiling and employer PF basis, ESI eligibility, professional tax, TDS sanity, gratuity, and at least six offer-letter traps. The voice layer is straightforward: Saaras for the question, 105B for the grounded answer, Bulbul for the spoken verdict, Mayura for translation, Prism for clause/risk classification. Do not add Voice Agents telephony unless the in-app loop is already perfect.

G3 is buildable but has more from-scratch content: exercise library, safety review, audio session state, period/energy adaptation, and a habit loop. G2’s live phone call is a demo risk; an in-app voice walk is safer. Read More Books requires design polish to beat Manan/Left Hanging; not enough time. S2 needs bank-statement parsing and privacy, and the competition already owns it. S1 gives the most rubric points per hour because the core value is deterministic and testable, and the Sarvam layer is visible in the first 60 seconds.

**Verdict.** Best track: **Save More Money**. Best idea: **S1 Pagar / PayHaq**. Top 3: S1, G3, G2. Strongest argument against S1: prior-work optics and extraction failure are real; a judge who sees a broken upload will not care about the rules engine. What must be true: three sample documents work perfectly, own uploads fail gracefully, and the live link needs no key. First 48 hours: new repo + sample corpus + rules engine + audit report; then Document AI; then voice and UI; deploy on day 2, not day 4.
