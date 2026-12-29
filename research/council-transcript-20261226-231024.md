# Council Transcript — Sarvam Year-End Hackathon

**Session:** 20261226-231024 · 26 Dec 2026, 23:10 UTC / 27 Dec 2026, 04:40 IST  
**Question:** Which one of the nine tracks — and which one project — should Jay build to win the Sarvam Year-End Hackathon, given the 90% judges' rubric, the current competition, and 67 hours remaining?

**Method:** Council skill protocol: research dossier → five advisor lenses → anonymous peer review → Chairman synthesis. Parallel subagent calls were unavailable under the provider's free-tier limits, so the five lenses were executed in-session and scored independently before synthesis.

**De-anonymization map (for this transcript only):**
- Advisor A = Outsider / Domain Skeptic
- Advisor B = Executor / Pragmatic Engineer
- Advisor C = Contrarian / Red Team
- Advisor D = First Principles Thinker
- Advisor E = Expansionist / Strategist

**Artifacts:**
- Research dossier: `council/dossier-v2.md`
- Advisor reports: `council/advisor-reports.md`
- Peer review: `council/peer-review.md`
- Visual report: `council-report-20261226-231024.html`
- Scorecard: `council-scorecard-20261226-231024.png`

---

# Phase 1 — Research Dossier

# Council Research Dossier v2 — Sarvam Year-End Hackathon: track + project decision

**Prepared:** 26 Dec 2026, 22:45 UTC / 27 Dec 2026, 04:15 IST  
**Builder:** Jay Gopal Tripathy, solo. VIT Chennai CSE (AI & Robotics). GitHub `j4yop`.  
**Time left:** final submission is due 30 Dec 2026, 00:00 IST (29 Dec 18:30 UTC) — about 68 hours. CP2 (26 Dec 23:59 IST) has passed; checkpoints are optional bonus points, not eligibility.

## 1. The decision

Pick **one** of the 9 official tracks and **one** project to build, with the goal of winning that track. The project must be live, usable by judges without builder keys, solve a real problem, be original against the current field, use Sarvam deeply, and be shippable solo by the deadline.

## 2. Verified event facts

- **Event:** 25 Dec 2026 00:00 IST → 30 Dec 2026 00:00 IST, online. 5,300+ Luma signups; 21,468 Discord members (event comms).
- **Tracks (9):** Read More Books; Hit the Gym; Save More Money; Learn a New Skill; Stop Procrastinating; Call Family More; Post More Online; Open Initiative; Beta Testers. Each track has its own winner and mystery reward; a team can win one track.
- **Track briefs (official page):**
  - Read More Books — “Build something that helps people read more and remember it.”
  - Hit the Gym — “Build a fitness or health habit app.”
  - Save More Money — “Build a tool that helps people spend smarter and save more.”
  - Learn a New Skill — “Build a tutor or practice app for learning something new.”
  - Stop Procrastinating — “Build an agent that gets everyday tasks done for you.”
  - Call Family More — “Build something that keeps people close to family and friends.”
  - Post More Online — “Share your hackathon build journey in the most engaging social post.”
  - Open Initiative — own idea, using at least one Sarvam AI product.
  - Beta Testers — early access to unreleased Sarvam models; creative apps or wild test harnesses plus hands-on product feedback (mostly the latest TTS checkpoint).
- **Judging:** 90% judges’ rubric + 10% leaderboard. Rubric, 0–10 each: **Does it work?** (“Someone can use the main feature from start to finish.”) · **Sarvam depth** (“Sarvam is at the heart of the project, not one small call.”) · **Usefulness** (“It solves a real problem for a New Year resolution or your track.”) · **Originality** (“It is a fresh idea, or a new take on a known one.”) · **Polish** (“It is easy to use, with a clear README and demo.”).
- **Leaderboard:** Started 10 / Building 30 / Shipped 50; 10 points per Sarvam product for the first 3 then 5 each; 5/day commits; Indian languages 2 each up to 10; live link 10; demo video 10; README 5; project score up to 50; posts 4 each up to 5/day; feedback form 10. Ties by earlier first update/post.
- **Review reality:** reviewers test live links thoroughly and must be able to use the main feature **without entering the builder’s API key**. Statuses can lag hours. A missing key left a dubbing project at “Started.”
- **Final submission:** form shared on Discord near the end; final demo-video field; Discord is the comms channel; repo must stay public during the event. One project per person. Winners announced after 30 Dec.
- **Board snapshot (26 Dec 19:17 UTC):** 6,427 rows; 1,375 scored; 5,187 “none”, 882 “building”, 358 “started”, **0 “shipped”**; 615 live links; 591 demo videos; 1,146 READMEs; 604 projects claim 10 languages; median scorer 138; top 3 tied at 249 (all 11 products, 10 languages, live + demo + README).

## 3. Research method and coverage

Primary sources inspected:
- Official event page JS, FAQ, wall, board API, studio; track definitions and point logic.
- Discord `#community-buildathons` (1,576 messages), 64-message FAQ thread with 18 staff answers, 117 wall posts, leaderboard.
- **last30days v4.9.0** run: 2 active sources (GitHub 3 items, Reddit 5 threads); warnings for grounding, Instagram, TikTok, YouTube; HN zero; web unreachable. Used as one signal, not the whole evidence base.
- **GitHub:** 444 recent repos matched broad Sarvam/hackathon queries; **418 READMEs fetched and keyword-scanned**. Explicit track classification from README text: Call Family More 33, Stop Procrastinating 32, Learn a New Skill 30, Save More Money 23, Beta Testers 21, Open Initiative 20, Read More Books 16, Hit the Gym 16, Post More Online 3; 227 not explicit.
- **YouTube:** yt-dlp searches for overall and per-track demos (~35 relevant current-hackathon videos); sparse for Hit the Gym.
- **Web:** Exa/agent-reach searches across all tracks, Dev.to posts, LinkedIn/prior-winner announcements, official docs/pricing.
- **Live verification:** HTTP 200 + title checks on the strongest candidates’ live links (MudraCoach, Manan, Pramaan Vaani, Left Hanging, Lekha, Phatak, Galla, CHECKOUT, Folio, SMRITI, Debate the Author, Missed Call, Paisa Vasool, Chalo Aunty).

**Coverage caveats (stated, not hidden):**
- No official winners exist yet; “top project” below means **current benchmark leader / most likely winner if the event ended now**, not an announced winner.
- X/Twitter, Reddit-via-agent-reach, TikTok, Instagram and host WebSearch were unavailable or failed; Discord main-channel scan has gaps; counts are minimums, not censuses.
- GitHub READMEs are self-reported; live links were checked for HTTP/title, not full end-to-end use.

## 4. Updated track census

| Track | Explicit GitHub repos | Top benchmark(s) found | Crowding / read |
|---|---:|---|---|
| Save More Money | 23 | **Pramaan Vaani** (Form 16 vs AIS; live; Document AI double-read; 6 products); **Lekha** (bill + renewal leak auditor; live; 6 products); Bachat Saathi, Phatak, Galla, Tolu, Ek Pal, CHECKOUT, PaisaGraph, Mr. Mehta, Autopay Katha, SpendShield | Dense and high quality, but the **payslip/offer-letter truth** niche is unoccupied; Pramaan Vaani is adjacent, not the same job |
| Hit the Gym | 16 | **MudraCoach** (live; on-device pose, rehab/blood-report/physio-note Document AI, Prism injury risk, 7 products, 10 languages); **Akhada** (voice spotter + desi nutrition); **Chalo Aunty** (breath-aware walking coach; live); Agla Rep, VyayamShala, FitBud, Akhada AI, Move, Forma AI, RepQuest, FitSaathi, SaathSet, Walk with Amma | Lower density than Save, but **physio/rehab and general coaching are now covered**; women-first and post-meal walking remain open |
| Read More Books | 16 | **Manan** (live; page reader, bridge mode, word lens, page-grounded Q&A, read-along, Prism-graded spoken spaced recall); **Left Hanging** (book calls, reads, hangs up mid-sentence; live); Missed Call, Folio, Shravan Smaran, Debate the Author, Jirah, Blurt, Vākya Vault, SMRITI, ReadBack, Reamora, Kitty Reads | Very crowded and high originality bar; almost every reading loop has a strong entrant |
| Call Family More | 33 | Ghar Ki Kahani, Roz, Kinfolk, Maa Calling, Chitthi, Suno, Kalaji, Kural, Smriti, Parivaar, Aangan, Ghar Ki Awaaz, BaatCheet, MissUCall, Elefonto | Very crowded |
| Stop Procrastinating | 32 | Niptara (notices in 15s, 8 engines), Karya, Kal Ka Kaam, DOIT, Sankalp, Jugaad (Z3 verifier), Stay-on-the-line, PaperPilot, TaskPilot, Maya, PakkaKar | Very crowded |
| Learn a New Skill | 30 | SkillSathi, SriPrep, SkillBridge, Vartalaap, Riyaz, Kuśalatā, Vakai debate coach, GullyLingo, Samjhao, LifeLab, StudyFlow, heyy.coach | Very crowded |
| Beta Testers | 21 | ChaosVoice, Bulbul Arena, Break Lab, BossBench, TagCheck, Prosody, Director’s Booth, Vanistream, BhaavCheck, VAANI Ops | Very crowded technical TTS evaluation |
| Open Initiative | 20 | Saigai (Deaf-first Tamil hospital/bank bridge), Dukaan-OS, Valabhi, DoRaay, ASHA Vaani, KisanMitra, Drishya, Vaani (ISL), Village Health, Code2Video, Talket | Broad, high variance; strong “AI for Bharat” entries |
| Post More Online | 3 | ClipKatha (clip → faceless explainer), PostMore (AI social teammate), Postmate (voice posting journal) | Emptiest, but the brief is a social post, not a product problem; poor fit for a live, useful app |

**Shortlist for Jay:** **Save More Money #1, Hit the Gym #2, Read More Books #3.** Save More Money has the best white space + founder fit; Hit the Gym has lower density but a newly discovered strong rehab/pose benchmark; Read More Books is the most crowded of the three and almost every angle is taken.

## 5. Benchmark projects: what “winning” must beat

### Save More Money — benchmark leader: Pramaan Vaani
- Live: https://yablokolabs.github.io/pramaan-vaani/ · repo: https://github.com/yablokolabs/pramaan-vaani
- Reads each page twice (Document AI Extract schema + Parse label matching), checks Form 16 against AIS, applies tax rules, abstains on uncertain values, produces a fix list in the user’s language; 6 Sarvam products; 2:44 demo.
- Why it is strong: high-stakes, document-grounded, double-read accuracy story, live, excellent README/demo, clear next action before tax filing.
- **Not the same job as S1:** annual tax reconciliation, not monthly salary/offer verification; it does not audit PF/ESI/PT/statutory deductions or decode offer-letter traps.

**Other Save benchmarks:**
- **Lekha** — live (https://lekha.ranjeetrdhumal.workers.dev), bill and recurring-renewal leak auditor, 6 products, 10 languages, MCP surface.
- **Bachat Saathi** — live, voice-first credit-card/smart-spend advisor.
- **Phatak** — live, budget barrier in front of UPI.
- **Galla** — live, voice cash-flow helper for kirana shopkeepers.
- **CHECKOUT** — live, rent-exit cost.
- **ClauseGuard** — spoken broker promise vs signed property contract audit.
- **Offline-World/Sarvam-Finance** — salary/spend/savings planner; includes a sample payslip reader but is a budgeting copilot, not an audit/offer-truth tool.
- **Autopay Katha / SpendShield** — recurring-payment detection/leak tracking (adjacent to S2, not S1).
- **Kaam Setu** (pre-event, Dec 14) — voice wage-slip/PF helper for informal workers, Marathi first; prior art, but not an offer-letter decoder or a salaried-professional product.

### Hit the Gym — benchmark leader: MudraCoach
- Live: https://mudracoach.vercel.app · repo: https://github.com/anudeep2710/mudracoach
- On-device joint tracking in browser, explicit injury-risk checks via Prism, Indian-food/safe-swap coaching via 105B, Document AI for blood reports and physio notes, Bulbul cues in 10 languages. Directly covers the **physio/rehab** angle that G1 Sthir planned.
- **Akhada** (https://github.com/sonawane-chetan/akhada) — voice gym spotter, desi nutrition, readiness/injury risk, Saaras+105B+Prism+Bulbul+Document AI+Mayura, 10 languages.
- **Chalo Aunty** (https://chalo-aunty.adoranto737.workers.dev) — gossipy walking coach that hears breath breaks via Saaras word timings; live; very original.
- **Agla Rep** — live/video rep judging and between-rep voice coaching; **VyayamShala** — Indian akhada theme + thali nutrition + joint pain; **FitBud** — voice coach with physio page; **Move** — Wear OS auto-detection; **Forma AI / RepQuest / FitSaathi / SaathSet / Walk with Amma / Akhada AI**.
- **White space:** women-first beginner fitness (no event entrant found); post-meal walking for pre-diabetics (no direct event entrant; Chalo Aunty/Walk with Amma adjacent).

### Read More Books — benchmark leader: Manan
- Live: https://manan-seven.vercel.app · repo: https://github.com/mandar-342/Manan
- Snap a printed page → Document AI paragraphs → Bulbul line-by-line reading with highlight; bridge mode (book language + thinking language); word lens; page-grounded spoken Q&A; read-along fluency coach with Saaras; Prism-graded spoken spaced recall; family audio; 11 languages. Extremely complete.
- **Left Hanging** (https://left-hanging.synpse.app) — the book phones you, reads aloud, hangs up mid-sentence; next night asks how the sentence ended. Brilliant, live, direct competitor to R1.
- **Missed Call** (https://missed-call-taupe.vercel.app) — a book character phones you; you make excuses out loud. **Shravan Smaran** — book club as a call. **Folio** — PDF → 15-min chapter + 60-sec recall. **Debate the Author / Jirah** — voice debate/cross-examination. **Blurt** — voice reading journal (read in one language, remember in your own). **Vākya Vault / SMRITI / ReadBack / Reamora / Kitty Reads**.
- **Verdict:** originality bar is brutal; nearly every fresh angle already has a credible entrant.

## 6. Prior Sarvam / adjacent hackathon winners — what pattern wins?

- **Tarang FM** (`harshbhx/tarang-fm`) — 1st place, Sarvam Bulbul Build Challenge. Live AI radio station, 5 languages, callable studio line, RJ greets by name, local news, spoof ads, serial; Bulbul V4 Flash. A **voice-first world with personality**, not a chatbot.
- **WireVoice** (Hithesh Karanth) — Sarvam buildathon winner; voice-first assistant for technicians working on complex electrical schematics. Hands-busy, blue-collar, real workflow.
- **CredSetu** — 1st, Cashfree × Sarvam Buildathon 2026; AI credit management/lending, grievance redressal and collections for small businesses.
- **TarangAI** — 2nd, Cashfree × Sarvam; agentic hardware payment device / voice-powered teammate for the merchant counter.
- **Awaaz** — winner, Paytm × Sarvam AI Buildathon; voice + camera AI for every Paytm merchant (speak, show, done).
- **Sahayak Agent + UCXP** — 2nd, Sarvam Epoch Buildathon; customer support for India using Sarvam models.
- **Quotra** — winner, Sarvam BuildIn’ Hours; AI agent helping manufacturing MSMEs evaluate government tenders with cited reasoning.
- **FraudPakad** — Saaras v4 + 105B + Twilio + Telegram + FastAPI; scam/fraud call protection.
- **Pattern:** (1) voice-first, hands-busy or low-literacy real Indian workflow; (2) multilingual code-mixed speech at the core; (3) end-to-end action (payment, call, ledger, report, complaint), not a chat wrapper; (4) deep multi-model Sarvam use with a reason; (5) live and frictionless to try; (6) a memorable personality or artifact. This pattern favors S1’s “document in → rupees out → voice explanation → HR action” loop, and G3’s “voice coach in her language” loop, over another summarizer.

## 7. The nine candidate ideas (updated against new evidence)

### Hit the Gym

**G1. Sthir — home-physiotherapy habit companion.** Snap the physio’s paper chart → Document AI → daily voice-guided routine in 10 languages, pose check for 3 movements, pain check-in, Prism triage, weekly physio report.  
**Update:** MudraCoach already does pose + rehab + physio notes + blood reports + 10 languages, live; Sarvam Ekam covers neuro post-rehab; FitBud/VyayamShala/Agla Rep cover joint pain. **Directly crowded; downgrade.**

**G2. Khaana Ke Baad — the post-meal walking habit.** Voice-note the meal → carb-load band via 105B/Prism → prescribed 10/15/20-min walk → in-app voice companion (Bulbul) or phone call (Voice Agents) → Saaras breath/pace detection → streak + family note.  
**Update:** no direct event entrant found; Chalo Aunty is a walking coach but not meal-triggered; Walk with Amma is family steps/stories. Real doctor advice, huge pre-diabetes audience, simple demo. Risks: medical claims, carb estimate is a band, telephony cost.

**G3. Pehla Kadam — a judgment-free fitness coach for Indian women starting at home.** 60-sec voice onboarding (goal, time, space, constraints, PCOS/thyroid/post-partum/period) → 15-min plan with household items → daily Bulbul voice session with count-along cues → optional camera check off by default → voice Q&A for real anxieties (“machine kaise use karun?”, “what to wear?”, “how to handle stares?”) with scripts → period/energy-aware gentler days → private streak + optional “saheli” voice-note buddy.  
**Update:** no women-first entrant found; general coaches are crowded but this is a distinct wedge. Risks: mostly plan + voice session (weaker tracking loop), male-builder authenticity, exercise safety/content; strong if executed with a deterministic safe exercise library.

### Read More Books

**R1. Aakhri Panna — reading accountability agent.** Voice call/voice note from a reading buddy, 60–90 sec spoken summary, adaptive question, Prism checks, minimum-day negotiation, Book Memory card.  
**Update:** Left Hanging and Missed Call already use the phone-call/book-character hook; Shravan Smaran is a book-club call; Manan has streak + recall. **Crowded; downgrade.**

**R2. Aage Padho — spoiler-safe “Book Resume” for abandoned books.** Parse up to bookmark, 2-min “Previously in your book…” audio, re-entry plan, 60-sec recall, finish-date streak.  
**Update:** Left Hanging, Reamora, Kitty Reads, Folio and Manan cover recap/re-entry/spoiler-adjacent ground. Weakest link to “read more” alone.

**R3. Kinaara — voice margin notes pinned to the page.** Snap page → tap paragraph → speak your thought in any language → 105B labels it → later “Ask my reading” searches your own notes and plays your voice clip with the page excerpt; Prism grounds quotes; weekly Thought Map.  
**Update:** Blurt is a voice reading journal (say what stuck; hear a 30-sec recap); Vākya Vault is a literary memory OS; Jirah/Debate the Author do voice debate. Kinaara is still the most distinctive “your own thinking, pinned to the page” angle, but Read More Books is too crowded and the loop is less immediate than Manan’s.

### Save More Money

**S1. Pagar / PayHaq — “the salary truth agent.”** Snap an offer letter or payslip → Document AI Parse+Extract → user confirms fields → deterministic engine computes real monthly in-hand, separates fixed/variable/one-time, checks PF (12% of PF wages; ₹25,000 ceiling from 17 Sep 2026; ₹3,000 each at the ceiling; employer PF basis must be explicit), EPS, ESI (₹21,000 general ceiling), professional tax (Karnataka: nil below ₹25,000; ₹200/month above; ₹300 in February), TDS sanity, LWF, gratuity, bond/clawback/notice/variable traps → Prism flags each anomaly/clause risk → 105B explains in plain language and drafts the HR question/email → Saaras voice Q&A in 10 languages → Bulbul speaks the verdict → Mayura translates the report.  
**Evidence:** no direct event entrant across 418 READMEs; only adjacent Pramaan Vaani (Form 16 vs AIS), Offline-World (budget planner with a sample payslip), ClauseGuard (property contract). Existing web tools are English form/calculators (Omnivoo, toolsflow, ctcinhand, salarybreakdown, SalaryTruth); Kaam Setu is prior art for informal wage slips, not offers. Jay already has PayHaq (live, rules engine, HF model, Kaggle dataset) — a genuine founder edge.  
**Risks:** Pramaan Vaani adjacency, payslip format variance, tax/legal accuracy, “calculator + chatbot” perception if the audit is shallow, prior-work reuse optics.

**S2. Kata — silent-debit detective.** Statement PDFs/SMS → recurring debits, trials, autopay mandates, price hikes, duplicates → leak report + cancel drafts/reminders.  
**Update:** Lekha already includes forgotten renewals; Autopay Katha and SpendShield explicitly target recurring payments/leaks. **Crowded; downgrade.**

**S3. Dawa Daam — branded vs generic medicine price truth.** Prescription → molecule match → Jan Aushadhi/branded price comparison → monthly/annual savings + doctor-question slip.  
**Update:** strong social impact but arguably health more than money; generic-medicine apps exist; safety/data burden; prescription handwriting extraction. Lower track fit than S1.

## 8. Council scoring rubric

Score each idea 1–10 on:
- **Works** — can the main feature be used start-to-finish by a judge without keys, reliably?
- **Depth** — is Sarvam structurally necessary across the loop (not one call)?
- **Useful** — real, large, painful problem; clear user and outcome.
- **Original** — fresh vs the 418 repos, wall, Discord and prior winners; not a clone.
- **Demo** — 60–90 sec “oh, I need that” moment; polish potential.
- **Winnable** — probability of beating the benchmark in its own track, given the field and Jay’s 68 hours.

Weights for the overall: Works 25%, Depth 15%, Useful 20%, Original 15%, Demo 10%, Winnable 15%. Each advisor may use their own weighting, but must state it.

## 9. What the Council must answer

1. Score all 9 ideas on the six dimensions + overall; state weighting.
2. Pick the single best track and single best idea; give the strongest argument for and against.
3. Rank the top 3 ideas overall.
4. Name what must be true for the pick to win, and the first 48-hour build order.
5. Identify the fatal flaw / hidden cost the other advisors may miss.


---

# Phase 2 — Five Advisor Deliberations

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


---

# Phase 3 — Anonymous Peer Review

# Anonymous peer review

Advisor responses were anonymized as **A–E** before review. Reviewer identities are separate from the advisor identities.

## Reviewer 1

**Strongest argument:** Response B (the execution lens) is the most useful because it turns the decision into a shippable sequence: deterministic audit first, Sarvam layer second, live deployment on day two. It correctly notices that a broken upload will destroy more judge trust than a missing feature.

**Fatal blind spot:** Response C (the red team) treats Pramaan Vaani as merely “adjacent.” A judge may not make that distinction. Both are “salary/tax document goes in, trustworthy answer comes out.” If Pagar’s first screen does not visibly separate monthly salary truth from annual tax filing, the council’s consensus is built on a positioning assumption, not evidence.

**Missing consideration:** None of the advisors seriously costed the **share loop**. A one-time utility needs distribution. The “Offer Reality Card” is not a nice-to-have; it is the only reason the product spreads after the hackathon. It should be in the core flow, not the roadmap.

## Reviewer 2

**Strongest argument:** Response D (first principles) has the clearest structural insight: the deterministic engine owns truth, and Sarvam owns reading, language and explanation. That separation is what makes the idea defensible under a judge’s “how do you know?” question.

**Fatal blind spot:** Response A (the outsider) assumes the 90-second demo starts with a clean sample document. Real offer letters and payslips are messy: multi-column tables, scanned images, abbreviations, state-specific professional tax, and missing fields. The product needs a visible “confirm these fields” step and a graceful fallback; otherwise the clearest demo is also the most fragile.

**Missing consideration:** Privacy and legal scope. Payslips and offer letters contain salary, PAN, bank details and address. “We do not store your document” must be true in the architecture, not just the README. The tool must say it is not tax/legal advice and must not file anything.

## Reviewer 3

**Strongest argument:** Response E (expansionist) is the only one that names the real strategic upside of G3: a daily habit in women’s health is a bigger company than a one-time salary audit, and it is a better long-term Sarvam story. The disagreement with the room is healthy.

**Fatal blind spot:** Response E underestimates the content and safety burden. A women-first fitness product is not a wedge you can bolt onto a generic exercise list. The adaptation rules, exercise safety, period/energy mode and non-medical scope are the product. A male solo builder also needs a credible research/validation story, not just sensitive copy.

**Missing consideration:** The **10% leaderboard** and the 68-hour clock. The council is optimizing the 90% rubric, but the top of the board is already at 249 points with 11 products and 10 languages. S1 can use 6 products deeply, which is right for the rubric, but the team should still post daily, add the feedback form, and keep the README/demo polished. The CP2 deadline has passed; the remaining time should go to final submission, not checkpoint theatre.


---

# Phase 4 — Chairman Synthesis and Final Recommendation

# Sarvam Year-End Hackathon — Final Track + Project Report

**Prepared:** 26 Dec 2026, 23:10 UTC / 27 Dec 2026, 04:40 IST  
**Builder:** Jay Gopal Tripathy (solo)  
**Remaining time:** final submission is due 30 Dec 2026, 00:00 IST (29 Dec 18:30 UTC) — about **67 hours**. CP2 (26 Dec 23:59 IST) has passed; checkpoints are optional bonus points, not eligibility.

---

## Executive answer

### Build **Pagar** in the **Save More Money** track.

**Pagar (पगार)** is a salary-truth agent: upload an offer letter or payslip; it tells you what you will actually take home, checks the salary against statutory rules, flags offer-letter traps, explains the gap in your language by voice, and gives you a cited HR email or negotiation script.

**One-line pitch:** *“Your offer says ₹12 LPA. Your bank says ₹78,000 a month. Know why before you sign.”*

It is built on the open-source rules engine from Jay’s existing **PayHaq** project, but as a new hackathon product with a new repo, new UI, new offer-letter path, and a new Sarvam voice/document layer.

**Council score:** **8.55/10** — first of nine ideas.  
**Runner-up:** **Pehla Kadam** (women-first home fitness, Hit the Gym) — 7.90/10.  
**Third:** **Khaana Ke Baad** (post-meal walking habit, Hit the Gym) — 7.55/10.

| Decision | Choice | Score | Why |
|---|---|---:|---|
| Best track | **Save More Money** | 8.5/10 winnability | Best white space + founder fit + track fit; strong adjacent benchmark but no direct entrant |
| Best project | **Pagar / PayHaq** | 8.55/10 | Deterministic audit + deep Sarvam layer + live, key-free demo + real rupees + Jay already owns the engine |
| Best benchmark in Save | Pramaan Vaani | 8.7/10 | Live, double-read Form 16 vs AIS; adjacent, **not** monthly salary/offer truth |
| Best benchmark in Gym | MudraCoach | 8.5/10 | Live pose/rehab/blood-report/physio-note coach in 10 languages |
| Best benchmark in Books | Manan | 8.6/10 | Live page reader, bridge mode, grounded Q&A, spaced spoken recall |

> **Important honesty note:** the hackathon is still running. There are **no official winners yet**; winners are announced after 30 Dec. “Top project per track” below means the **current benchmark leader / most likely winner if the event ended now**, based on public repos, live links, READMEs, Discord, the wall and YouTube — not an announced result.

---

## 1. What was researched

### Sources actually used

- **Official event page, FAQ, wall, board API, studio:** track briefs, rubric, point logic, deadlines, submission rules.
- **Discord:** `#community-buildathons` (1,576 messages), 64-message FAQ thread with 18 staff answers, 117 wall posts, leaderboard.
- **last30days v4.9.0:** 2 active sources (GitHub 3 items, Reddit 5 threads). It warned that grounding, Instagram, TikTok and YouTube failed; the output was thin, so it was used as one signal, not the evidence base.
- **GitHub:** 444 recent Sarvam/hackathon repos matched; **418 READMEs fetched and keyword-scanned**. Explicit track mentions: Call Family More 33, Stop Procrastinating 32, Learn a New Skill 30, Save More Money 23, Beta Testers 21, Open Initiative 20, Read More Books 16, Hit the Gym 16, Post More Online 3; 227 had no explicit track.
- **YouTube:** yt-dlp searches for overall and per-track demos; ~35 relevant current-hackathon videos; Hit the Gym is sparse.
- **Web:** Exa/agent-reach searches across all tracks, Dev.to build logs, LinkedIn/prior-winner announcements, official Sarvam docs/pricing.
- **Live verification:** HTTP 200 + title checks on the strongest live links: MudraCoach, Manan, Pramaan Vaani, Left Hanging, Lekha, Phatak, Galla, CHECKOUT, Folio, SMRITI, Debate the Author, Missed Call, Paisa Vasool, Chalo Aunty.

### Board snapshot

At **26 Dec 2026, 19:17 UTC**:

- 6,427 registered rows.
- 1,375 scored.
- 5,187 “none”, 882 “building”, 358 “started”, **0 “shipped”**.
- 615 live links, 591 demo videos, 1,146 READMEs.
- 604 projects claim 10 languages.
- Median scorer: 138 points.
- Top 3 tied at 249; all use 11 products, 10 languages, live + demo + README.

### Coverage caveats

- No official winners yet.
- X/Twitter, Reddit-via-agent-reach and host WebSearch were unavailable or failed; last30days supplied 5 Reddit threads but warned that its TikTok, Instagram and YouTube sources failed.
- Site-restricted TikTok/Instagram searches returned no relevant current-hackathon project videos; they were not used in scoring.
- GitHub READMEs are self-reported; live links were checked for HTTP/title, not fully used end-to-end.
- Discord main-channel scan has gaps; counts are minimums, not a census.
- “Competition density” is a directional signal, not a precise market share.

---

## 2. Top project per track (current benchmarks)

| Track | Current benchmark leader | Why it leads | Live? | Threat to Jay |
|---|---|---|---|---|
| **Save More Money** | **Pramaan Vaani** | Form 16 vs AIS tax reconciliation; double-read Document AI (Extract + Parse); abstains on uncertain values; fix list in user’s language; 6 Sarvam products; 2:44 demo | Yes | **High but adjacent** — same “trustworthy salary/tax document” category, different job |
| **Hit the Gym** | **MudraCoach** | On-device joint tracking, Prism injury-risk checks, 105B Indian-food/safe-swap coaching, Document AI for blood reports and physio notes, Bulbul cues in 10 languages | Yes | **High** — directly covers the physio/rehab idea (G1) |
| **Read More Books** | **Manan** | Snap a page → Document AI paragraphs → Bulbul line-by-line reading with highlight; bridge mode; word lens; page-grounded Q&A; read-along fluency coach; Prism-graded spoken spaced recall; 11 languages | Yes | **Very high** — almost the whole reading loop |
| **Call Family More** | **Maa Calling** | AI operator with one job: get you to call your mother; elder speaks in her language, family hears her voice and knows what to ask; live | Yes | High — crowded, strong emotional hook. Roz is the strongest concept but is repo-only, not clearly live |
| **Stop Procrastinating** | **Niptara** | Turns insurance denial/bank penalty/deposit deduction into a calm verdict, 3 tiny steps, fact-checked reply and WhatsApp voice note in ~15 seconds; 8 engines; live | Yes | High — very strong “scary paperwork” wedge |
| **Learn a New Skill** | **SkillSathi 5.0** | Live multilingual adaptive technical learning coach; 10/10 Sarvam products verified; 11 languages; evidence/demo | Yes | High — depth and completeness |
| **Beta Testers** | **ChaosVoice** | Autonomous red-teaming fuzzer + deterministic preflight shield for the latest TTS model; 67 adversarial cases; live; 67s demo film | Yes | High — technical depth, exactly the track’s ask |
| **Open Initiative** | **Saigai** | Offline, on-device Android bridge for Indian Sign Language ↔ spoken Tamil/English at hospital/bank counters; 20 high-priority phrases; offline where it matters | Demo | High — strong “AI for Bharat” story |
| **Post More Online** | **ClipKatha** | Any short clip → finished faceless explainer, voiced and captioned in 11 languages; live | Yes | Medium — track is thin, but the brief is a social post, not a live product problem |

### Runners-up worth naming

- **Save More Money:** Lekha (bill + recurring-renewal leak auditor, live, 6 products), Bachat Saathi (credit-card/smart-spend voice advisor), Phatak (UPI budget barrier), Galla (kirana cash-flow), CHECKOUT (rent-exit cost), ClauseGuard (property contract audit).
- **Hit the Gym:** Akhada (voice spotter + desi nutrition), Chalo Aunty (breath-aware walking coach), Agla Rep (between-rep coaching), VyayamShala (akhada theme + thali nutrition), FitBud (voice coach + physio page), Move (Wear OS auto-detection), Forma AI, RepQuest, FitSaathi, SaathSet, Walk with Amma.
- **Read More Books:** Left Hanging (book calls, reads, hangs up mid-sentence), Missed Call (book character phones you), Folio (PDF → 15-min chapter + recall), Shravan Smaran (book club as a call), Debate the Author, Jirah, Blurt (voice reading journal), Vākya Vault, SMRITI, ReadBack, Reamora, Kitty Reads.
- **Call Family More:** Roz (prescription → parent’s daily call → family voice summary; strongest concept, repo-only), Ghar Ki Kahani (family stories by voice; early), Chitthi (voice letters across languages; live), Kinfolk, Suno, Kalaji, Kural, Smriti, Parivaar, Aangan.

---

## 3. Why the shortlist is Save More Money, Hit the Gym, Read More Books

The nine-track scan showed three useful things:

1. **Call Family More, Stop Procrastinating and Learn a New Skill are the most crowded** (33, 32, 30 explicit repos). They also have several complete, live products. A solo builder entering now is competing on polish against teams that started on day one.
2. **Post More Online is the emptiest** (3 explicit repos), but its brief is “share your hackathon build journey in the most engaging social post”. That is a content track, not a live-product track. It is a poor fit for the user’s requirement of a real, working app with societal impact.
3. **Hit the Gym and Read More Books are less crowded than the big three, but their top entries are unusually strong.** Hit the Gym has MudraCoach and Akhada; Read More Books has Manan and Left Hanging. Save More Money is denser, but it has a genuine **unoccupied niche**: payslip/offer-letter truth.

**Track shortlist, in order:**

1. **Save More Money** — best combination of white space, founder edge and track fit.
2. **Hit the Gym** — real open niche (women-first, post-meal walking), lower density, but harder content/safety execution and a strong rehab benchmark.
3. **Read More Books** — best ideas already taken; originality bar is brutal.

---

## 4. Council scoring

### Common rubric weights

The Chairman used: **Works 25% · Sarvam depth 15% · Usefulness 20% · Originality 15% · Demo/polish 10% · Track winnability 15%**. Advisors also gave holistic scores with their own weights; the common-rubric table is the decision table.

| Idea | Track | Works | Depth | Useful | Original | Demo | Winnable | **Weighted** |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| **S1 Pagar / PayHaq** | Save More Money | 8.5 | 8.0 | 10.0 | 8.0 | 9.0 | 7.5 | **8.55** |
| G3 Pehla Kadam | Hit the Gym | 8.0 | 7.0 | 9.0 | 8.0 | 8.0 | 7.0 | **7.90** |
| G2 Khaana Ke Baad | Hit the Gym | 7.5 | 7.0 | 9.0 | 7.0 | 8.0 | 6.5 | **7.55** |
| S2 Kata | Save More Money | 7.5 | 7.0 | 8.0 | 5.0 | 8.0 | 5.0 | **6.83** |
| R3 Kinaara | Read More Books | 7.0 | 7.0 | 7.5 | 6.0 | 7.0 | 4.5 | **6.58** |
| G1 Sthir | Hit the Gym | 7.0 | 8.0 | 8.0 | 4.5 | 7.5 | 4.0 | **6.58** |
| S3 Dawa Daam | Save More Money | 6.0 | 7.0 | 9.0 | 6.0 | 6.5 | 4.0 | **6.50** |
| R2 Aage Padho | Read More Books | 7.0 | 6.0 | 6.0 | 5.0 | 7.0 | 4.0 | **5.90** |
| R1 Aakhri Panna | Read More Books | 7.0 | 6.0 | 7.0 | 4.0 | 7.0 | 3.5 | **5.88** |

### How each lens voted

| Lens | Best track | Best idea | Main reason |
|---|---|---|---|
| Contrarian | Save More Money | S1 Pagar | Every other idea is already occupied or is a feature; S1’s artifact is the moat |
| First Principles | Save More Money | S1 Pagar | Deterministic engine owns truth; Sarvam owns language/explanation; the loop changes the outcome |
| Expansionist | **Hit the Gym** | **G3 Pehla Kadam** | Bigger long-term company: women’s health habit, daily use, larger Sarvam story |
| Outsider | Save More Money | S1 Pagar | “₹12 LPA is not ₹1 lakh a month” is the clearest 90-second hook |
| Executor | Save More Money | S1 Pagar | Only idea with a running rules engine and a live, key-free demo path in 67 hours |

The council split **4–1** for S1. The Expansionist dissent is genuine: G3 has the bigger long-term ceiling. The Chairman overrides on **execution reliability, founder edge and track fit** — the hackathon is a 67-hour sprint, not a seed round.

### Why S1 beat G3

- **Founder edge:** Jay already has PayHaq’s live audit engine, rules and evidence pack. G3 is from scratch: exercise library, safety review, audio session state, adaptation rules, content.
- **“Does it work” reliability:** S1’s core is deterministic and testable. G3’s core is a voice workout session; more moving parts, more content risk.
- **Clarity:** S1’s result is a rupee number and an action. G3’s result is a habit, which is harder to prove in 90 seconds.
- **Track fit:** S1 is literally “spend smarter and save more”; the first step to saving is knowing what you actually earn.
- **Risk:** G3 can be perceived as a fitness chatbot with a socially correct wrapper, and exercise advice can hurt someone. S1’s risk (extraction/accuracy) is mitigable with deterministic rules, confidence and confirmation.

### Peer-review blind spots the council had to fix

- **Positioning risk:** Pramaan Vaani is not “adjacent” to a judge who sees two salary/tax document tools. Pagar must separate monthly salary/offer truth from annual tax filing on the first screen.
- **Extraction risk:** a clean synthetic sample is not enough. The product needs confidence, field confirmation, a manual fallback, and a graceful failure path.
- **Privacy/legal scope:** payslips contain PAN, bank details and address. “We don’t store your document” must be true in the architecture, not just the README.
- **Distribution:** a one-time utility needs a share loop. The “Offer Reality Card” is core, not roadmap.
- **Leaderboard:** the top of the board is at 249 points with 11 products and 10 languages. S1 should use 6 products deeply, but still do daily posts, the feedback form, README, demo and live link.

---

## 5. The winner: Save More Money + Pagar

### The problem

A salaried Indian receives two numbers that rarely match:

- The offer letter says **₹12 LPA**.
- The bank account says **₹78,000 a month**.

The gap is not mysterious: employer PF and gratuity are part of CTC but not take-home; variable pay is conditional; joining bonuses are one-time; stock vests over years; insurance and relocation have conditions; professional tax varies by state; TDS is an estimate; and some employers make mistakes — or quietly pass on costs they should not.

Most tools are built for employers. Employees get salary calculators that assume they typed the components correctly, or tax tools that start at Form 16. Almost nobody checks the **actual document** against the **actual rules** and gives the employee a **rupee figure and an action**.

### The product

**Pagar** is a document-first, voice-first salary truth agent.

**Inputs:**
- Offer letter / appointment letter (PDF or photo).
- Payslip (PDF or photo).
- Optional: two offers for comparison.

**Outputs:**
- Real monthly in-hand, with fixed / variable / one-time separated.
- First-year month-by-month cash flow (joining bonus, variable payout, stock vesting, probation).
- Statutory audit: PF, EPS, ESI, professional tax, TDS sanity, LWF, gratuity, overtime, unauthorized deductions.
- Offer traps: bond, clawback, notice period, variable conditions, relocation, insurance, “CTC includes gratuity” wording.
- A cited explanation for every flag: rule, formula, parsed values, confidence.
- Voice Q&A in 10 Indian languages.
- A ready HR email / WhatsApp message / negotiation script.
- A shareable **Offer Reality Card** with no PII.

### The 60-second demo

1. Upload a sample offer letter: “₹12 LPA”.
2. Pagar shows: “Fixed ₹9.6 LPA · Variable ₹1.8 LPA · Joining bonus ₹60,000 · Employer PF ₹3,000/month at the ₹25,000 statutory ceiling · PF basis: confirm actual vs ceiling · Gratuity included in CTC”.
3. Real monthly in-hand: **₹78,400** (example), with a range for variable.
4. Upload a sample payslip with a deliberate ESI error.
5. Pagar flags: “ESI should not be deducted at ₹30,000 gross. The ceiling is ₹21,000 (₹25,000 for a person with disability). This payslip deducts ₹225. Gap: ₹225 this month.”
6. Tap “Why?” → rule, formula, parsed values.
7. Tap “Ask in Hindi” → Saaras hears the question; 105B answers from the audit; Bulbul speaks the answer.
8. Tap “Write to HR” → a ready email with the numbers and the rule.
9. Share the Offer Reality Card.

That is the whole product in one loop: **document → truth → explanation → action**.

### Why this is not a gimmick

- The audit is deterministic. The model never invents a rupee figure.
- Every flag is traceable to a parsed field and a cited rule.
- The product can be tested with known-error fixtures.
- The user leaves with money-relevant action, not a summary.
- It works for a real user on day one: a fresher comparing offers, or a salaried employee checking a payslip.

---

## 6. Sarvam product mapping (depth, not decoration)

| Sarvam product | Job in Pagar | Why it is necessary |
|---|---|---|
| **Document AI — Parse** | Read the offer letter/payslip into layout-aware text; cross-check the Extract result | Salaries are in tables, footnotes and multi-column layouts; a plain text extractor loses structure |
| **Document AI — Extract** | Fill a schema: CTC, basic, HRA, special allowance, variable, PF, ESI, PT, TDS, gratuity, bond, notice, etc., with confidence and page box | Structured fields are the input to the rules engine; confidence drives the “confirm” step |
| **Sarvam Prism** | Classify each deduction/clause as normal / needs review / high risk; classify the user’s voice intent | Fast, probability-based triage; keeps the LLM from making the risk call |
| **Sarvam 105B** | Explain the audit in plain language; answer the user’s question grounded in the audit JSON; draft HR/negotiation messages | The reasoning/explanation layer; must be constrained to the audit facts |
| **Saaras** | Transcribe code-mixed voice questions in 10 Indian languages | The user should not have to type “mera PF deduction sahi hai?” |
| **Bulbul** | Speak the verdict and the explanation; read the HR email aloud | Voice is the accessibility layer for users who prefer to listen |
| **Mayura / Translate** | Translate the report and the HR message; support cross-language document labels | The user may read English but think in Hindi/Tamil/Telugu; HR may need English |
| **Dictate** (optional) | Voice-note capture for “what did HR say?” follow-ups | Useful, but not core; do not add unless the main loop is done |
| **Voice Agents** (optional) | In-app rehearsal of the HR conversation | A “wow” feature, but telephony is a demo risk; keep it out of the critical path |
| **Token Factory** (optional) | A small open-weight model for PII redaction or local extraction fallback | Only if it solves a real reliability problem; do not add for a badge |

**Recommended core:** 6 products — Document AI, Prism, 105B, Saaras, Bulbul, Mayura. That is enough to make Sarvam structurally necessary without turning the demo into a product-tour.

### Product cost sanity

A single audit uses a few document pages, a short voice question and a short spoken answer. With 1,000 hackathon credits and the published rates (Document AI Parse ₹0.50/page, Extract ₹1.00–2.50/page, Saaras ₹0.49/min, Bulbul ₹2.00/1k chars, 105B ₹10/₹25 per 1M tokens), a demo session is inexpensive. Do not burn credits on batch experiments; cache sample outputs for the demo video.

---

## 7. Competition and differentiation

### Direct/adjacent projects found

| Project | What it does | Overlap | Why Pagar is different |
|---|---|---|---|
| **Pramaan Vaani** | Form 16 vs AIS tax reconciliation before filing; double-read; 6 products | Same “trustworthy salary/tax document” category | Annual tax filing vs monthly salary/offer truth; no PF/ESI/PT audit; no offer-letter traps; no negotiation/HR action |
| **Lekha** | Bill + recurring-renewal leak auditor | Money leaks; document AI | Spending leaks vs salary underpayment; no employment document |
| **Offline-World / Sarvam-Finance** | Salary/spend/savings planner; sample payslip reader | Salary + payslip | Budgeting forecast, not statutory audit or offer decoding |
| **ClauseGuard** | Spoken broker promise vs signed property contract | Document vs promise audit | Property sale, not employment |
| **Autopay Katha / SpendShield** | Recurring payments / money leaks | Save More Money | Not salary truth |
| **Omnivoo, toolsflow, ctcinhand, salarybreakdown, SalaryTruth** | Web payslip checkers / offer scanners / calculators | Same user problem | English, form-first, no voice, no evidence pack, no HR action, no multilingual Indian workflow |
| **Kaam Setu** (pre-event, Dec 14) | Voice wage-slip/PF helper for informal workers, Marathi first | Adjacent prior art | Informal wage complaints vs salaried offer/payslip truth; no offer-letter decoding, no 10-language voice agent, no share card |

**Conclusion:** Pagar is not first to the general problem, but it is **first in this hackathon** to the specific product: a multilingual, voice-first, document-grounded salary/offer truth agent with a statutory audit and an action. That is enough for the “fresh idea / new take on a known one” rubric.

### Positioning statement

> “Pramaan Vaani checks your tax before you file. Pagar checks your salary before you sign — and every month after.”

Put that on the landing page and in the README. Do not make judges discover the difference.

---

## 8. Prior winners: what they teach, and whether they help

| Winner | What won | Lesson for Pagar |
|---|---|---|
| **Tarang FM** — 1st, Sarvam Bulbul Build Challenge | Live AI radio station, 5 languages, callable studio line, RJ personality, local news, serial | A voice product with a **world** and a personality beats a generic voice chatbot; make Pagar’s voice feel like a helpful colleague, not a TTS reader |
| **WireVoice** — Sarvam buildathon winner | Voice-first assistant for technicians on electrical schematics; hands-busy, blue-collar | Voice is strongest when the user’s hands/eyes are busy; Pagar’s voice Q&A is for people who don’t want to read a payslip table |
| **CredSetu** — 1st, Cashfree × Sarvam 2026 | AI credit management/lending, grievance redressal and collections for small businesses | Fintech + document + workflow is a proven Sarvam-winning pattern; Pagar is the employee-side mirror |
| **TarangAI** — 2nd, Cashfree × Sarvam | Agentic hardware payment device / voice teammate for the merchant counter | End-to-end action beats a dashboard; Pagar ends in an HR email, not a chart |
| **Awaaz** — winner, Paytm × Sarvam | Voice + camera AI for Paytm merchants: speak, show, done | “Show the document, speak the question, get the action” is the right interaction model |
| **Sahayak Agent + UCXP** — 2nd, Sarvam Epoch | Customer support for India using Sarvam models | A narrow, painful workflow with a clear handoff wins |
| **Quotra** — winner, Sarvam BuildIn’ Hours | AI agent for manufacturing MSMEs evaluating government tenders, cited reasoning | Cited reasoning is a differentiator; Pagar’s “rule + formula + parsed values” is the same trust move |
| **FraudPakad** | Saaras v4 + 105B + Twilio + Telegram + FastAPI; scam/fraud call protection | Multi-product, real-world protection; but telephony is a demo risk |

**Do these help Jay win?** Yes, as **pattern evidence**, not as direct competition. They show the judges reward voice-first, multilingual, end-to-end, live products with a real workflow. They do not compete in Save More Money. Pagar should borrow the pattern — voice-first, document-grounded, action-ending — without copying any of their surface ideas.

---

## 9. Detailed product specification

### 9.1 Users and jobs

**Persona 1 — Fresher with an offer.**  
Job: “I have an offer letter. What will actually reach my bank? Is this variable/bond/clawback normal? What should I ask HR before I sign?”

**Persona 2 — Salaried employee.**  
Job: “My payslip deductions changed. Is my PF/ESI/PT/TDS correct? How much am I owed? What do I say to HR?”

**Persona 3 — Job switcher.**  
Job: “I have two offers. Which one actually pays more in the first year, after variable, bonus, stock and notice/bond costs?”

### 9.2 End-to-end flow

1. **Landing:** “Know your real salary.” Three sample buttons: *Fresher offer · Salary slip · Compare two offers*. No login.
2. **Upload:** PDF/photo; or try a sample. Show privacy note: processed in memory, not stored.
3. **Read:** Document AI Parse + Extract; show a field confirmation screen with confidence chips. User can correct any field.
4. **Compute:** deterministic engine calculates in-hand, first-year cash flow, statutory checks, offer traps.
5. **Explain:** one-screen verdict: “Your real monthly in-hand is ₹78,400; a rupee amount is at risk.” Tabs: *What you get · What is missing · What to ask*.
6. **Ask:** mic button; Saaras → 105B grounded in audit JSON → Bulbul spoken answer. Language picker (10 Indian languages + English).
7. **Act:** “Write to HR” / “Ask these 5 questions before signing” / “Compare with another offer” / “Download evidence pack”.
8. **Share:** Offer Reality Card (CTC, fixed, variable, in-hand, one risk). No PII.
9. **Return:** optional magic link to save the audit; default is no storage.

### 9.3 Feature list (MVP → stretch)

**MVP (must ship):**
- Offer letter parse: CTC, basic, HRA, special allowance, variable, joining bonus, PF, gratuity, insurance, bond, notice, clawback.
- Payslip parse: earnings, deductions, PF, ESI, PT, TDS, LWF, net pay.
- Deterministic audit rules with citations and unit tests.
- In-hand calculation and first-year cash flow.
- Field confirmation + confidence + manual fallback.
- One-screen report with “what you get / what is missing / what to ask”.
- Voice Q&A in Hindi + English (then 10 languages).
- HR email draft + evidence pack.
- Sample documents; no-key demo.
- Privacy note + disclaimer.

**Stretch (only after MVP is live):**
- Two-offer comparison.
- Offer Reality Card share image.
- Negotiation rehearsal (text or in-app voice).
- State-specific professional tax table for all states.
- Old vs new tax regime estimate (with clear disclaimer; do not file).
- “What did HR say?” voice note → action list.
- Family mode: explain the salary to a parent in their language.

**Do not build:**
- Tax filing.
- Investment advice.
- A generic chatbot.
- A resume/job board.
- A full payroll system.
- Camera/pose/health features.
- A blockchain/credential gimmick.

### 9.4 Rule engine scope

At minimum, implement and test:

- **PF:** 12% of PF wages. The statutory wage ceiling is **₹25,000/month from 17 Sep 2026** (employee/employer ₹3,000 each at the ceiling; EPS 8.33% ≈ ₹2,083). Employers may contribute on actual basic+DA above the ceiling; the engine must take the employer’s PF basis as an input and flag only contradictions/underpayment against that basis or the statutory minimum. Do not assume every employer caps at ₹25,000.
- **ESI:** employee 0.75%, employer 3.25%; gross ceiling **₹21,000** (₹25,000 for a person with disability), effective 21 Nov 2026; no ESI above the applicable ceiling.
- **Professional tax:** state slab; Karnataka is nil below ₹25,000 gross, ₹200/month at/above ₹25,000, and ₹300 in February (₹2,500/year). Implement at least Karnataka, Maharashtra, Tamil Nadu, Telangana, West Bengal and Delhi (nil) for the demo.
- **TDS:** sanity check against annual estimate and declared regime; do not present as a final tax computation.
- **Gratuity:** 4.81% of basic + DA; included in CTC is a disclosure issue, not take-home.
- **LWF:** state-specific; flag if deducted in a non-applicable state.
- **Overtime:** twice the ordinary rate for workers covered by the Factories Act / Minimum Wages; flag 1× payments.
- **Unauthorized deductions:** recovery without written authorization; notice-pay recovery; bond penalties.
- **Offer traps:** variable pay conditions, joining-bonus clawback, stock vesting, bond, notice period, probation, relocation repayment, insurance opt-out, “CTC includes gratuity”.
- **Minimum wage / Form V** for the informal-worker edge case (optional; do not over-scope).

Every rule needs: `id`, `description`, `formula`, `source`, `applies_to`, `severity`, `suggested_action`. The LLM receives only the engine output and the parsed fields; it must not calculate.

**Current statutory anchors to verify before submission:** EPFO wage ceiling ₹25,000/month from 17 Sep 2026 (PIB / Gazette); ESI ceiling ₹21,000 general / ₹25,000 for persons with disability from 21 Nov 2026; Karnataka PT nil below ₹25,000, ₹200/month above, ₹300 in February. These changed recently, so the README should date-stamp the rules and link to the source. This is a genuine differentiator: most salary calculators still use the old ₹15,000 PF ceiling.

### 9.5 Report design

**Header:** “Your salary, checked.”  
**Three numbers:** Offer CTC · Real monthly in-hand · At-risk annual amount.  
**Verdict:** “2 issues need attention” or “No statutory issue found; 3 questions before you sign.”  
**Cards:**
- What you get (fixed / variable / one-time).
- What is missing or at risk (each with rule + confidence).
- What to ask (5 questions, copyable).
- Your first year (month-by-month).
- Your rights (one-line citations).
**Footer:** not tax/legal advice; privacy; sources.

### 9.6 Voice design

- **Language picker:** Hindi, English, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia (10 Indian + English).
- **Code-mixed:** “Mera PF deduction kitna hona chahiye?” works.
- **Answer style:** one sentence answer, then “why?”; no long monologue.
- **Numbers:** spoken in the user’s language; show the same number on screen.
- **Fallback:** if STT confidence is low, show the transcript and ask to confirm; do not guess.
- **Latency:** stream Bulbul if possible; if not, show “thinking” and speak the short verdict first.

### 9.7 Privacy and trust

- Process documents in memory; do not persist by default.
- If saving is offered, explicit opt-in, encrypted at rest, delete button.
- Redact PAN, bank account, address, employee ID from logs.
- No document content in analytics.
- “We are not a law firm, tax adviser or payroll processor. We flag issues and draft questions; you decide.”
- Show the exact parsed values and page box for every flag.
- Abstain when confidence is low: “I could not read this field; please confirm.”

---

## 10. Tech stack and architecture

**Recommended stack (current, mainstream, solo-friendly):**

- **Frontend:** Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS; shadcn/ui-style components only if useful; no heavy design system.
- **Backend:** FastAPI (Python 3.12) for the rules engine and document pipeline — reuse PayHaq’s Python engine; Next.js API routes for auth/session and lightweight orchestration.
- **Database:** Supabase Postgres (optional; demo can be stateless); object storage only if the user opts in.
- **AI:** Sarvam Python/JS SDK; Document AI, Prism, 105B, Saaras, Bulbul, Mayura.
- **PDF/OCR:** PDF.js for preview; Document AI for extraction; fallback parser for common text PDFs.
- **Deploy:** Vercel (frontend) + Render/Fly.io (FastAPI) or a single Next.js deployment with Python serverless; keep the live path simple. A single Vercel + FastAPI service is fine.
- **Testing:** pytest for rules; Playwright for the three demo flows; fixture documents with known ground truth.
- **Observability:** structured logs with PII redaction; a `/health` endpoint; a demo-mode flag.
- **Repo:** new public repo `pagar` (or `payhaq-pagar`), MIT license, README with setup, architecture, rule sources, privacy, demo script.

**Architecture:**

```
Browser (Next.js)
  ├─ upload / sample docs / field confirmation
  ├─ report + voice Q&A + share card
  └─ API routes
        ├─ /api/parse        → Sarvam Document AI (Parse + Extract)
        ├─ /api/audit        → FastAPI rules engine (deterministic)
        ├─ /api/ask          → Saaras → 105B (grounded) → Bulbul
        ├─ /api/translate    → Mayura
        └─ /api/share        → no-PII card
```

**Key design decision:** the audit JSON is the contract between the rules engine and the LLM. The LLM gets `{parsed_fields, audit_findings, citations}` and is instructed to answer only from it. If a number is not in the JSON, the answer is “I don’t know; please confirm this field.”

**Cost/latency:** cache parse results for sample docs; precompute the demo audit JSON; stream TTS; keep the voice answer under 20 seconds.

---

## 11. 67-hour build plan

### Hour 0–6 (now): foundation

- Create new public repo; copy the PayHaq rules engine as a dependency/module with attribution; write “what is new in this hackathon” in README.
- Freeze **6 sample documents**: 3 offer letters (fresher, variable-heavy, bond/clawback) + 3 payslips (clean, ESI error, PT error). Store ground truth JSON.
- Write the audit spec: 20 rules, each with source, formula, severity, action.
- Scaffold Next.js + FastAPI; deploy a skeleton live URL; add `/health`.
- Verify Sarvam credits/keys; make one Document AI Parse call and one Extract call; log schema.

### Hour 6–18: document pipeline

- Implement `/api/parse`: Document AI Parse + Extract; normalize fields; confidence; page boxes.
- Build field confirmation UI; manual fallback form.
- Implement deterministic parser fallback for text PDFs.
- Unit tests for 20 rules; run against ground truth.
- First end-to-end: sample offer → parsed fields → in-hand number.

### Hour 18–30: audit + report

- Implement offer decoder and payslip audit.
- Build the three-number report, finding cards, first-year cash flow.
- Add rule citations and evidence pack.
- Add HR email generator (template + audit JSON).
- Deploy live; test on phone; fix layout.

### Hour 30–42: Sarvam voice + language

- Saaras mic input; language picker; transcript confirmation.
- 105B grounded answer with strict JSON-only prompt; fallback template if the model fails.
- Bulbul spoken verdict; Mayura translation for report/email.
- Prism classification for clauses/deductions and voice intent.
- Test 10 languages with short prompts; record latency.

### Hour 42–52: polish + demo

- Offer Reality Card share image (no PII).
- Sample-doc demo mode; no-key path.
- Empty/error/loading states; mobile layout; accessibility labels.
- 2:30 demo video: problem → offer → payslip error → voice Q&A → HR email → share card → architecture.
- README: problem, demo, architecture, Sarvam mapping, rules/sources, privacy, setup, tests, limitations.

### Hour 52–62: judging assets + leaderboard

- Post build updates (daily; 4 points each up to 5/day).
- Submit product feedback form (10 points).
- Ensure 10 languages and 6 products are visible in README/board.
- Final live-link test on a clean browser, no keys, no login.
- Record backup demo video and screenshots in case the live link is down.

### Hour 62–67: final submission

- Fill the final submission form early; include demo video, repo, live link, track, team (solo).
- Re-test the live link after submission.
- Do not make risky changes after the final test.
- Keep the repo public until after the event.

> CP2 has passed. Do not spend time trying to recreate it; the remaining points are in the final submission, live link, demo, README, languages, products, posts and feedback.

---

## 12. 90-second demo script

**0:00–0:10 — Hook.**  
“This is a ₹12 LPA offer. This is what actually reaches the bank. The difference is not a mystery — and it is checkable.”

**0:10–0:25 — Offer decode.**  
Upload sample offer. “Pagar reads the document, not a form. Fixed, variable, joining bonus, employer PF, gratuity — separated. Real monthly in-hand: ₹78,400. Variable is conditional; the first year is not one number.”

**0:25–0:45 — Payslip audit.**  
Upload payslip with an ESI error. “ESI should not be deducted at ₹30,000 gross. The ceiling is ₹21,000 (₹25,000 for a person with disability). This payslip deducts ₹225. Gap: ₹225 this month. Here is the parsed field, the formula and the source.”

**0:45–1:00 — Voice.**  
Tap mic, ask in Hindi: “Mera ESI deduction sahi hai?” Saaras transcribes; 105B answers from the audit; Bulbul speaks: “Nahi, ₹225 galat kata hai. Yeh rule hai; HR ko yeh email bhejein.”

**1:00–1:15 — Action.**  
Show HR email and five questions before signing. “The product does not just explain; it gives you the action.”

**1:15–1:30 — Close.**  
“Pagar is built on my open-source PayHaq rules engine, with Sarvam Document AI, Prism, 105B, Saaras, Bulbul and Mayura. It is live, it needs no key, and it works in 10 Indian languages. Your offer is not your salary. Know the difference before you sign.”

---

## 13. Risks and mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Document AI extracts a field incorrectly | High | Double read (Extract + Parse), confidence chips, user confirmation, deterministic fallback, abstain when unsure |
| Judge sees Pramaan Vaani overlap | Medium-high | First-screen positioning: “tax filing vs salary truth”; comparison table in README; different sample docs |
| Prior-work optics (PayHaq) | Medium | New repo, new UI/voice/offer path; README states exactly what is reused and what is new; do not hide it |
| Tax/legal accuracy complaint | Medium | Cite rules; disclaim “not tax/legal advice”; do not file; conservative flags; show parsed values |
| Voice latency / STT failure | Medium | Stream; short verdict first; transcript confirmation; text fallback; cache demo audio |
| Live link fails during judging | Medium | Deploy early; `/health`; demo video backup; sample mode works without API key; no login |
| Scope creep | High | MVP list; no telephony, no tax filing, no investment advice, no camera |
| Credits exhausted | Low-medium | Cache sample outputs; limit test calls; monitor usage; 1,000 credits is enough for demo |
| Privacy concern | Medium | In-memory processing; no storage by default; PII redaction; explicit consent; delete |
| Leaderboard gap | Medium | 6 products, 10 languages, live, demo, README, daily posts, feedback form; final submission early |

---

## 14. Rubric mapping (why it scores)

| Rubric dimension | How Pagar scores |
|---|---|
| **Does it work?** | Three sample documents work end-to-end; own upload has confirmation and fallback; live link needs no key; deterministic audit |
| **Sarvam depth** | Document AI reads, Prism classifies, 105B explains, Saaras hears, Bulbul speaks, Mayura translates — each with a necessary job |
| **Usefulness** | Real money problem for every salaried Indian and fresher; tangible rupee outcome; fits “spend smarter and save more” exactly |
| **Originality** | No direct event entrant; new take on salary calculators (document-first, audit-first, voice-first, action-first); distinct from Pramaan Vaani |
| **Polish** | Strong README, architecture, rule sources, privacy note, 2:30 demo, mobile layout, accessible states |
| **Leaderboard (10%)** | 6 products, 10 languages, live, demo, README, posts, feedback, daily commits |

---

## 15. What would change this recommendation

- If **Pramaan Vaani adds a payslip/offer audit** before submission, S1’s differentiation narrows. Response: double down on offer-letter traps and the HR action; do not compete on Form 16/AIS.
- If **MudraCoach or another Gym entrant drops out**, G3’s winnability rises. But the content/safety burden remains, and 67 hours is tight.
- If **Jay cannot reuse PayHaq** for rules/legal reasons, S1’s execution advantage shrinks; G3 becomes more competitive.
- If **Sarvam Document AI is unavailable or unreliable** during the event, S1’s core breaks; the fallback parser and guided form become critical. If both fail, pivot to G3 (voice-first, no document dependency).
- If the **judges explicitly reward social impact over fintech**, G3 may outperform. The council’s 4–1 split reflects that.

---

## 16. Sources and evidence

### Official
- Event: https://www.sarvam.ai/year-end-hackathon
- FAQ: https://www.sarvam.ai/year-end-hackathon/faq
- Wall: https://www.sarvam.ai/year-end-hackathon/wall
- Board API: https://www.sarvam.ai/year-end-hackathon/api/board
- Pricing: https://docs.sarvam.ai/api/getting-started/pricing.md
- Models: https://www.sarvam.ai/models
- Cookbook: https://github.com/sarvamai/sarvam-ai-cookbook
- Keys/credits: https://indus.sarvam.ai/key-management
- EPFO ceiling (PIB, 16 Sep 2026): https://www.pib.gov.in/PressReleasePage.aspx?PRID=2311968
- ESI ceiling (ESIC standard note / Gazette, Nov 2026): https://dmn.esic.gov.in/attachments/publicationfile/Standard_Note_on_ESI_Scheme_
- Karnataka professional tax FAQ: https://ptax.karnataka.gov.in/ptemployer/FAQ

### Benchmark projects
- Pramaan Vaani: https://github.com/yablokolabs/pramaan-vaani · https://yablokolabs.github.io/pramaan-vaani/
- MudraCoach: https://github.com/anudeep2710/mudracoach · https://mudracoach.vercel.app
- Manan: https://github.com/mandar-342/Manan · https://manan-seven.vercel.app
- Left Hanging: https://github.com/jagritvats/left-hanging · https://left-hanging.synpse.app
- Lekha: https://github.com/ranjeetds/lekha · https://lekha.ranjeetrdhumal.workers.dev
- Akhada: https://github.com/sonawane-chetan/akhada
- Chalo Aunty: https://github.com/LSUDOKO/chalo-aunty · https://chalo-aunty.adoranto737.workers.dev
- Niptara: https://github.com/Ashutos1997/Sarvam-Hackathon · https://niptara.vercel.app
- SkillSathi: https://github.com/flashvenkat/SkillSathi-Public · https://skillsathi-c4zs.onrender.com
- ChaosVoice: https://github.com/Gourav-Shetty/sarvam-break-lab · https://gourav-shetty.github.io/sarvam-break-lab/
- Saigai: https://github.com/moonknight1025/saigai-sarvam
- ClipKatha: https://github.com/fawazfff/ClipKatha · https://clipkatha.vercel.app
- Maa Calling: https://github.com/ChaitanyaT0109/maa-calling · https://maa-calling.vercel.app
- Roz: https://github.com/suprith41/sarvam

### Jay’s existing work
- PayHaq: https://github.com/j4yop/payhaq · https://payhaq.vercel.app/app.html
- Scar Tissue: https://github.com/j4yop/scar-tissue
- Passthru: https://github.com/j4yop/passthru

### Prior winners / pattern evidence
- Tarang FM: https://github.com/harshbhx/tarang-fm
- Cashfree × Sarvam winners: https://www.linkedin.com/posts/cashfree_buildathon-cashfreexsarvam-aiagents-activity-75352139
- WireVoice / Sarvam buildathon: https://www.linkedin.com/in/vinayakgavariya
- Awaaz / Paytm × Sarvam: https://github.com/piyush-mk/Awaaz
- Sahayak Agent + UCXP: https://www.linkedin.com/posts/akash-meruva-ab1420222_sarvamai-buildinpublic-hackatho
- Quotra / Sarvam BuildIn’ Hours: https://www.linkedin.com/posts/vinayakgavariya_it-always-feels-special-to-see-wheneve

### Local research artifacts
- Dossier: `council/dossier-v2.md`
- Advisor reports: `council/advisor-reports.md`
- Peer review: `council/peer-review.md`
- Council transcript: `council-transcript-20261226-231024.md`
- Scorecard: `council-scorecard-20261226-231024.png`
- last30days output: `/Users/jaygopal/Documents/Last30Days/sarvam-year-end-hackathon-raw-v4.md`

---

## Bottom line

**Do not build another reading app, gym coach, or subscription detector.** Those lanes are already occupied by Manan, Left Hanging, MudraCoach, Akhada, Lekha, Autopay Katha and SpendShield.

**Build Pagar.** It is the one idea where Jay’s prior work, the track’s promise, the current field’s white space and Sarvam’s document + voice stack line up. The demo is a rupee number, a cited rule, a spoken answer and an HR email. That is concrete, useful, live and hard to clone in three days.

**Next action:** create the new repo, freeze the six sample documents, write the 20-rule audit spec, and deploy a skeleton today. The first 6 hours decide whether this wins.


---

# Appendix — Method and source notes

The full source list is embedded in the Chairman synthesis above. The key limitation is that the event is still running: no official winners exist yet. “Benchmark” means the strongest public entrant found at the snapshot, not an announced winner. Live links were checked for HTTP 200 and page title; they were not fully exercised end-to-end by the council. GitHub READMEs are self-reported. X/Twitter, Reddit-via-agent-reach, TikTok, Instagram and host WebSearch were unavailable or failed during the research window.
