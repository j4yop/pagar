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
