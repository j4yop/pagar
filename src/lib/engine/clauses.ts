/**
 * F4 — Clause risk decoder.
 * Deterministic obligation-risk indicators with the exact question to ask HR.
 * Never an enforceability verdict; quotes are verified against the parsed document
 * (exact substring or ≥ 0.95 similarity) and dropped otherwise.
 */

import { basisPointsOf, formatINR, formatPercentBps, type Paise } from "../format";
import { RULE_META } from "../rules/rule-pack";
import type { Finding, OfferInput, RiskLevel } from "./types";

export type ClauseType =
  | "bond"
  | "clawback"
  | "notice"
  | "probation"
  | "non_compete"
  | "variable"
  | "relocation"
  | "esop"
  | "bgv";

export interface ClauseFields {
  amountPaise?: Paise;
  bonusAmountPaise?: Paise;
  months?: number;
  trainingCostStated?: boolean;
  trainingCostPaise?: Paise;
  recoveryBasis?: "gross" | "net" | "unknown";
  clawbackType?: "all_or_nothing" | "pro_rata";
  clawbackOnEmployerTermination?: boolean;
  noticeDays?: number;
  probationNoticeDays?: number;
  buyoutUncapped?: boolean;
  probationMonths?: number;
  probationExtendableOnce?: boolean;
  probationExtensionUnlimited?: boolean;
  postEmployment?: boolean;
  variablePercentBps?: number;
  variableDiscretionary?: boolean;
  variableConditions?: string;
  variableMinimumGuaranteed?: boolean;
  proRata?: boolean;
  vestingMonths?: number;
  cliffMonths?: number;
  anyDiscrepancyTermination?: boolean;
  /** Free-form extra fields kept for provenance. */
  [key: string]: unknown;
}

export interface ClauseRecord {
  type: ClauseType;
  /** Verbatim quote from the parsed document. Dropped if it cannot be verified. */
  quote?: string;
  fields?: ClauseFields;
}

export type QuoteStatus = "verified" | "approx" | "rejected" | "none";

export const QUOTE_APPROX_THRESHOLD = 0.95;

/** Lowercase, NFKC, normalise quotes and collapse whitespace for quote matching. */
export function normalizeForQuote(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function charSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  // Levenshtein distance with two rows.
  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return 1 - prev[b.length] / maxLen;
}

/**
 * Verify a clause quote against the parsed document text.
 * - "verified": exact substring after whitespace/case/quote normalisation.
 * - "approx": best local window similarity ≥ 0.95 (OCR garble).
 * - "rejected": otherwise; caller must drop the clause.
 */
export function verifyQuote(quote: string, docText: string): QuoteStatus {
  const q = normalizeForQuote(quote);
  const doc = normalizeForQuote(docText);
  if (!q || !doc) return "rejected";
  if (doc.includes(q)) return "verified";

  const qWords = q.split(" ");
  const docWords = doc.split(" ");
  if (q.length > 600 || docWords.length > 15000 || qWords.length === 0) return "rejected";

  const quoteWordSet = new Set(qWords);
  let best = 0;
  const minSize = Math.max(1, qWords.length - 2);
  const maxSize = qWords.length + 2;
  for (let size = minSize; size <= maxSize; size++) {
    for (let i = 0; i + size <= docWords.length; i++) {
      // Cheap word-overlap prefilter before Levenshtein.
      let shared = 0;
      for (let k = 0; k < size; k++) {
        if (quoteWordSet.has(docWords[i + k])) shared++;
      }
      if (shared / qWords.length < 0.6) continue;
      const candidate = docWords.slice(i, i + size).join(" ");
      if (Math.abs(candidate.length - q.length) > Math.max(12, q.length * 0.15)) continue;
      const sim = charSimilarity(q, candidate);
      if (sim > best) best = sim;
      if (best >= QUOTE_APPROX_THRESHOLD) return "approx";
    }
  }
  return "rejected";
}

interface ClauseRisk {
  ruleId: keyof typeof RULE_META;
  title: string;
  riskLevel: RiskLevel;
  result: string;
  explanation: string;
  formula: string;
  math: string[];
  questionForHr: string;
  exposurePaise?: Paise;
}

const nn = (value: number | undefined): number => Math.max(0, Math.round(value ?? 0));
const cap = (risk: RiskLevel): string => `${risk[0].toUpperCase()}${risk.slice(1)}`;

function bondRisk(f: ClauseFields): ClauseRisk {
  const amount = nn(f.amountPaise);
  const months = nn(f.months);
  const trainingStated = f.trainingCostStated;
  const trainingCost = nn(f.trainingCostPaise);
  const exceedsTraining = trainingStated === true && amount > trainingCost;
  const reasons: string[] = [];
  let risk: RiskLevel = "low";
  if (months > 24) {
    risk = "high";
    reasons.push(`duration ${months} months is above 24 months`);
  }
  if (trainingStated === false) {
    risk = "high";
    reasons.push("no training cost is stated");
  }
  if (exceedsTraining) {
    risk = "high";
    reasons.push(`bond amount ${formatINR(amount)} exceeds stated training cost ${formatINR(trainingCost)}`);
  }
  if (f.recoveryBasis === "gross") {
    risk = "high";
    reasons.push("full/gross recovery basis");
  }
  if (risk !== "high" && (amount > 0 || months > 0)) risk = "medium";

  const part = amount > 0 ? `${formatINR(amount)} bond` : "service bond";
  const dur = months > 0 ? ` over ${months} months` : "";
  const noCost = trainingStated === false ? "; no training cost stated" : "";
  const result =
    risk === "low"
      ? `Low obligation risk — ${part}${dur}`
      : `${cap(risk)} obligation risk — ${part}${dur}${noCost}`;

  const explanation =
    "A service bond creates a repayment obligation if you leave before the agreed period. It is not automatically illegal or unenforceable: Indian courts examine whether the amount is a reasonable pre-estimate of the employer's actual training or placement cost. " +
    (trainingStated === false
      ? `${amount > 0 ? formatINR(amount) : "The bond amount"} is not linked to any training cost on the face of the offer — ask for the actual cost and for the bond to be capped at it.`
      : "Ask for the actual training cost and whether the bond is capped at it.");

  return {
    ruleId: "CLAUSE_BOND",
    title: "Service bond / training agreement",
    riskLevel: risk,
    result,
    explanation,
    formula:
      "High if bond duration > 24 months, no training cost stated, bond amount exceeds stated training cost, or full-salary recovery; medium otherwise; never labelled illegal.",
    math: [
      `Bond amount = ${amount > 0 ? formatINR(amount) : "not stated"}`,
      `Bond duration = ${months > 0 ? `${months} months` : "not stated"}`,
      `Training cost = ${trainingStated === false ? "not stated" : trainingStated === true ? formatINR(trainingCost) : "not stated"}`,
      `Risk = ${cap(risk)}${reasons.length ? ` (${reasons.join("; ")})` : ""}`,
    ],
    questionForHr: "What is the actual training cost, and is the bond amount capped at that cost?",
    exposurePaise: amount > 0 ? amount : undefined,
  };
}

function clawbackRisk(f: ClauseFields): ClauseRisk {
  const months = nn(f.months);
  const amount = nn(f.bonusAmountPaise ?? f.amountPaise);
  const type = f.clawbackType;
  const gross = f.recoveryBasis === "gross";
  const allOrNothing = type === "all_or_nothing";
  const reasons: string[] = [];
  let risk: RiskLevel = "low";
  if (allOrNothing || months > 12 || gross || f.clawbackOnEmployerTermination === true) {
    risk = "high";
    if (allOrNothing) reasons.push("all-or-nothing recovery");
    if (months > 12) reasons.push(`window ${months} months > 12`);
    if (gross) reasons.push("gross recovery");
    if (f.clawbackOnEmployerTermination === true) reasons.push("clawback on employer termination without cause");
  } else if (months > 0 || type === "pro_rata") {
    risk = "medium";
  }
  const kind = allOrNothing ? "all-or-nothing" : type === "pro_rata" ? "pro-rata" : "joining bonus";
  const dur = months > 0 ? ` over ${months} months` : "";
  const grossText = gross ? " (gross recovery)" : "";
  const result = `${cap(risk)} obligation risk — ${kind} clawback${dur}${grossText}`;
  const exposure = amount > 0 ? ` on a ${formatINR(amount)} bonus` : "";
  const explanation =
    "The joining or retention bonus is recovered if you leave within the clawback window. " +
    (allOrNothing
      ? `An all-or-nothing clause${dur} means leaving in month 9 can trigger repayment of the full bonus${exposure}, not just the unserved portion. `
      : `Check whether recovery is pro-rated by the months left${exposure}. `) +
    "The bonus is taxable salary when paid, so repaying the gross amount after receiving the net amount is a common trap. Ask for pro-rata recovery on the net amount.";

  return {
    ruleId: "CLAUSE_CLAWBACK",
    title: "Joining / retention bonus clawback",
    riskLevel: risk,
    result,
    explanation,
    formula:
      "High if all-or-nothing, window > 12 months, gross recovery, or clawback on employer termination without cause; medium if pro-rata or window stated; low otherwise.",
    math: [
      `Bonus amount = ${amount > 0 ? formatINR(amount) : "not stated"}`,
      `Clawback window = ${months > 0 ? `${months} months` : "not stated"}`,
      `Recovery type = ${allOrNothing ? "all-or-nothing" : type === "pro_rata" ? "pro-rata" : "not stated"}`,
      `Recovery basis = ${gross ? "gross" : f.recoveryBasis === "net" ? "net" : "not stated"}`,
      `Risk = ${cap(risk)}${reasons.length ? ` (${reasons.join("; ")})` : ""}`,
    ],
    questionForHr: "If I leave after 9 of 12 months, what exactly do I repay — gross or net?",
    exposurePaise: amount > 0 ? amount : undefined,
  };
}

function noticeRisk(f: ClauseFields): ClauseRisk {
  const days = f.noticeDays;
  const probationDays = f.probationNoticeDays;
  const dual = days !== undefined && probationDays !== undefined && days !== probationDays;
  let risk: RiskLevel = "low";
  const reasons: string[] = [];
  if ((days ?? 0) >= 90 || dual || f.buyoutUncapped === true) {
    risk = "high";
    if ((days ?? 0) >= 90) reasons.push(`${days}-day notice`);
    if (dual) reasons.push(`dual standard (${days} vs ${probationDays} days on probation)`);
    if (f.buyoutUncapped === true) reasons.push("uncapped buyout");
  } else if (days === undefined || days > 60) {
    risk = "medium";
    if (days !== undefined) reasons.push(`${days}-day notice`);
  }
  const dayText = days !== undefined ? `${days}-day notice` : "notice period not stated";
  const probText = probationDays !== undefined ? ` (${probationDays} days during probation)` : "";
  const buyText = f.buyoutUncapped === true ? "; uncapped buyout" : "";
  return {
    ruleId: "CLAUSE_NOTICE",
    title: "Notice period and buyout",
    riskLevel: risk,
    result: `${cap(risk)} obligation risk — ${dayText}${probText}${buyText}`,
    explanation:
      "A long notice period slows your exit and can cost salary in lieu if you resign without serving it. " +
      (dual
        ? `The notice differs between confirmation (${days} days) and probation (${probationDays} days); ask which applies after confirmation and during probation. `
        : "") +
      "Ask whether buyout is allowed and whether it is calculated on basic or gross salary.",
    formula: "High if notice ≥ 90 days, dual standards, or uncapped buyout; medium if > 60 days or not stated; low otherwise.",
    math: [
      `Notice after confirmation = ${days !== undefined ? `${days} days` : "not stated"}`,
      `Notice during probation = ${probationDays !== undefined ? `${probationDays} days` : "not stated"}`,
      `Buyout = ${f.buyoutUncapped === true ? "uncapped" : "not stated"}`,
      `Risk = ${cap(risk)}${reasons.length ? ` (${reasons.join("; ")})` : ""}`,
    ],
    questionForHr: "Is notice during probation 30 days, and is buyout calculated on basic or gross?",
  };
}

function probationRisk(f: ClauseFields): ClauseRisk {
  const months = f.probationMonths;
  let risk: RiskLevel = "low";
  if (f.probationExtensionUnlimited === true) risk = "high";
  else if (f.probationExtendableOnce === true || months === undefined || months >= 6) risk = "medium";
  const monthsText = months !== undefined ? `${months}-month probation` : "probation period";
  const extText = f.probationExtensionUnlimited === true
    ? ", extendable without a stated limit"
    : f.probationExtendableOnce === true
      ? ", extendable once"
      : "";
  return {
    ruleId: "CLAUSE_PROBATION",
    title: "Probation and confirmation",
    riskLevel: risk,
    result: `${cap(risk)} obligation risk — ${monthsText}${extText}`,
    explanation:
      "Probation affects notice, confirmation and job security. " +
      (f.probationExtendableOnce === true && months !== undefined
        ? `A ${months}-month probation that can be extended once can keep you on probation for up to ${months * 2} months. `
        : f.probationExtensionUnlimited === true
          ? "Unlimited extension can keep you on probation indefinitely. "
          : "") +
      "Ask for the confirmation criteria, the maximum extension and the probation notice period in writing.",
    formula: "High if probation extension is unlimited; medium if extendable once or 6+ months; low otherwise.",
    math: [
      `Probation length = ${months !== undefined ? `${months} months` : "not stated"}`,
      `Extension = ${f.probationExtensionUnlimited === true ? "unlimited" : f.probationExtendableOnce === true ? "extendable once" : "none stated"}`,
      `Risk = ${cap(risk)}`,
    ],
    questionForHr: "What are the confirmation criteria and maximum probation extension?",
  };
}

function nonCompeteRisk(f: ClauseFields): ClauseRisk {
  const months = f.months;
  const post = f.postEmployment !== false;
  let risk: RiskLevel = "low";
  if (post) risk = (months ?? 0) > 12 ? "high" : "medium";
  const durText = months !== undefined ? `${months}-month ` : "";
  return {
    ruleId: "CLAUSE_NON_COMPETE",
    title: "Non-compete",
    riskLevel: risk,
    result: `${cap(risk)} obligation risk — ${durText}${post ? "post-employment" : "during-employment"} non-compete`,
    explanation:
      "A post-employment non-compete restricts where you can work after leaving. Under Section 27 of the Indian Contract Act 1872, agreements in restraint of trade are void, and Indian courts generally do not enforce post-employment non-competes; confidentiality and non-solicit obligations can still survive. " +
      "This is an obligation flag, not a legal opinion — ask to narrow the scope and duration.",
    formula: "Post-employment restraint flagged under Indian Contract Act 1872 s.27; high if duration > 12 months, medium otherwise.",
    math: [
      `Duration = ${months !== undefined ? `${months} months` : "not stated"}`,
      `Post-employment = ${post ? "yes" : "no"}`,
      `Risk = ${cap(risk)}`,
    ],
    questionForHr: "Can this be limited to clients I actually worked with?",
  };
}

function variableRisk(f: ClauseFields): ClauseRisk {
  const pct = nn(f.variablePercentBps);
  const conditions = (f.variableConditions ?? "").trim();
  const noMinimum = f.variableMinimumGuaranteed !== true && conditions.length === 0;
  let risk: RiskLevel = "low";
  const reasons: string[] = [];
  if (pct > 2000 || (f.variableDiscretionary === true && noMinimum)) {
    risk = "high";
    if (pct > 2000) reasons.push(`${formatPercentBps(pct)} of CTC is above 20%`);
    if (f.variableDiscretionary === true && noMinimum) reasons.push("fully discretionary with no stated minimum");
  } else if (pct > 0 || f.variableDiscretionary === true || conditions.length > 0) {
    risk = "medium";
  }
  const pctText = formatPercentBps(pct);
  const discText = f.variableDiscretionary === true ? ", discretionary" : "";
  const minText = f.variableDiscretionary === true && noMinimum ? " with no stated minimum" : "";
  return {
    ruleId: "CLAUSE_VARIABLE",
    title: "Variable pay / performance bonus",
    riskLevel: risk,
    result: `${cap(risk)} obligation risk — ${pctText} variable pay${discText}${minText}`,
    explanation:
      `Variable pay of ${pctText} of CTC is not guaranteed unless the clause says so; the 0% payout scenario removes that amount from first-year cash. ` +
      (f.variableDiscretionary === true
        ? "This clause is discretionary with no minimum stated. "
        : "") +
      "Ask what percentage was actually paid to the team last year, the performance criteria, and whether it is pro-rated for joiners.",
    formula: "High if > 20% of CTC or discretionary with no minimum/conditions; medium if conditional or > 0%; low otherwise.",
    math: [
      `Variable share of CTC = ${pctText}`,
      `Discretionary = ${f.variableDiscretionary === true ? "yes" : "no"}`,
      `Minimum guaranteed = ${f.variableMinimumGuaranteed === true ? "yes" : "no"}`,
      `Conditions = ${conditions || "none stated"}`,
      `Risk = ${cap(risk)}${reasons.length ? ` (${reasons.join("; ")})` : ""}`,
    ],
    questionForHr: "What % of variable pay was paid to the team last year, and on what criteria?",
  };
}

function relocationRisk(f: ClauseFields): ClauseRisk {
  const amount = nn(f.amountPaise);
  const months = nn(f.months);
  const proRata = f.proRata;
  let risk: RiskLevel = "low";
  if (amount > 0 && ((months >= 24 && proRata === false) || (proRata === false && months > 12))) {
    risk = "high";
  } else if (amount > 0 || months > 0) {
    risk = "medium";
  }
  const amountText = amount > 0 ? formatINR(amount) : "relocation";
  const durText = months > 0 ? ` over ${months} months` : "";
  const proText = proRata === false ? " (no pro-rata stated)" : proRata === true ? " (pro-rata)" : "";
  return {
    ruleId: "CLAUSE_RELOCATION",
    title: "Relocation repayment",
    riskLevel: risk,
    result: `${cap(risk)} obligation risk — ${amountText}${durText}${proText}`,
    explanation:
      "A relocation clause can claw back relocation money if you leave before a service window. " +
      (proRata === false
        ? "No pro-rata recovery is stated, so leaving early may trigger full repayment. "
        : "") +
      "Ask whether recovery is pro-rated by months served and whether it is gross or net.",
    formula: "High if full repayment applies on exit before 24 months; medium if a window or amount is stated; low otherwise.",
    math: [
      `Relocation amount = ${amount > 0 ? formatINR(amount) : "not stated"}`,
      `Service window = ${months > 0 ? `${months} months` : "not stated"}`,
      `Pro-rata = ${proRata === true ? "yes" : proRata === false ? "no" : "not stated"}`,
      `Risk = ${cap(risk)}`,
    ],
    questionForHr: "Is relocation repayment pro-rated by months served?",
    exposurePaise: amount > 0 ? amount : undefined,
  };
}

function esopRisk(f: ClauseFields): ClauseRisk {
  const vesting = f.vestingMonths;
  const cliff = f.cliffMonths;
  const vestText = vesting !== undefined ? `${vesting} months` : "not stated";
  const cliffText = cliff !== undefined ? `, ${cliff}-month cliff` : "";
  return {
    ruleId: "CLAUSE_ESOP",
    title: "ESOP / RSU vesting",
    riskLevel: "medium",
    result: `Medium obligation risk — ESOP/RSU vesting ${vestText}${cliffText}`,
    explanation:
      "ESOPs and RSUs are contingent equity, not cash. Pagar does not value them and never adds them to in-hand salary. " +
      "Their value depends on vesting, exercise price, dilution and what happens to unvested grants when you leave. Ask for the vesting schedule, exercise window and leaver treatment.",
    formula: "Equity is shown as contingent, never in in-hand; medium obligation risk whenever equity is part of the offer.",
    math: [
      `Vesting schedule = ${vestText}`,
      `Cliff = ${cliff !== undefined ? `${cliff} months` : "not stated"}`,
      "In-hand cash impact = ₹0 (equity not valued)",
    ],
    questionForHr: "What is the vesting schedule and exercise window if I resign?",
  };
}

function bgvRisk(f: ClauseFields): ClauseRisk {
  const broad = f.anyDiscrepancyTermination === true;
  const risk: RiskLevel = broad ? "high" : "low";
  return {
    ruleId: "CLAUSE_BGV",
    title: "Background verification",
    riskLevel: risk,
    result: broad
      ? "High obligation risk — background check with broad 'any discrepancy' wording"
      : "Low obligation risk — background verification required",
    explanation:
      "Background verification is routine; the obligation is to provide accurate documents within the stated timeline. " +
      (broad
        ? "The clause ties any discrepancy to termination; ask what counts as a discrepancy and whether you can respond before any action."
        : "Ask which documents are required and by when."),
    formula: "High if broad 'any discrepancy = termination' wording; low otherwise.",
    math: [
      "Background verification required = yes",
      `Broad discrepancy wording = ${broad ? "yes" : "no"}`,
      `Risk = ${cap(risk)}`,
    ],
    questionForHr: "Which documents are required, and by when?",
  };
}

function riskFor(type: ClauseType, f: ClauseFields): ClauseRisk {
  switch (type) {
    case "bond":
      return bondRisk(f);
    case "clawback":
      return clawbackRisk(f);
    case "notice":
      return noticeRisk(f);
    case "probation":
      return probationRisk(f);
    case "non_compete":
      return nonCompeteRisk(f);
    case "variable":
      return variableRisk(f);
    case "relocation":
      return relocationRisk(f);
    case "esop":
      return esopRisk(f);
    case "bgv":
      return bgvRisk(f);
  }
}

const RISK_ORDER: Record<RiskLevel, number> = { high: 0, medium: 1, low: 2 };

/**
 * Evaluate clause records into findings. When a record carries a quote, the quote must
 * verify against docText (verified or approx); otherwise the clause is dropped.
 */
export function evaluateClauses(records: ClauseRecord[], docText?: string): Finding[] {
  const findings: { finding: Finding; index: number }[] = [];

  records.forEach((record, index) => {
    const fields = record.fields ?? {};
    let quoteStatus: QuoteStatus = "none";
    if (record.quote !== undefined && record.quote.trim() !== "") {
      if (!docText) return; // A quote without document text cannot be verified → drop.
      quoteStatus = verifyQuote(record.quote, docText);
      if (quoteStatus === "rejected") return;
    }

    const risk = riskFor(record.type, fields);
    const meta = RULE_META[risk.ruleId];
    const finding: Finding = {
      id: `clause_${record.type}`,
      ruleId: meta.id,
      title: risk.title,
      severity: risk.riskLevel === "high" || risk.riskLevel === "medium" ? "verify" : "ok",
      kind: "clause",
      result: risk.result,
      explanation: risk.explanation,
      formula: risk.formula,
      math: risk.math,
      inputs: {
        ...fields,
        quoteStatus,
      },
      sourceUrl: meta.sourceUrl,
      effectiveFrom: meta.effectiveFrom,
      confidence: meta.confidence,
      questionForHr: risk.questionForHr,
      caveat: meta.caveat,
      clauseType: record.type,
      quote: record.quote,
      riskLevel: risk.riskLevel,
      meta: {
        riskLevel: risk.riskLevel,
        quoteStatus,
        exposurePaise: risk.exposurePaise ?? null,
      },
    };
    findings.push({ finding, index });
  });

  return findings
    .sort((a, b) => {
      const aRisk = (a.finding.riskLevel ?? "low") as RiskLevel;
      const bRisk = (b.finding.riskLevel ?? "low") as RiskLevel;
      const diff = RISK_ORDER[aRisk] - RISK_ORDER[bRisk];
      return diff !== 0 ? diff : a.index - b.index;
    })
    .map((x) => x.finding);
}

/** Build structured clause records from manually entered offer fields (no quotes). */
export function clausesFromOffer(input: OfferInput): ClauseRecord[] {
  const records: ClauseRecord[] = [];

  if (
    input.bondAmountPaise !== undefined ||
    input.bondMonths !== undefined ||
    input.bondTrainingCostStated !== undefined ||
    input.bondRecoveryBasis !== undefined
  ) {
    records.push({
      type: "bond",
      fields: {
        amountPaise: input.bondAmountPaise,
        months: input.bondMonths,
        trainingCostStated: input.bondTrainingCostStated,
        trainingCostPaise: input.bondTrainingCostPaise,
        recoveryBasis: input.bondRecoveryBasis,
      },
    });
  }

  if (
    input.joiningBonusClawbackMonths !== undefined ||
    input.joiningBonusClawbackType !== undefined ||
    input.joiningBonusRecoveryBasis !== undefined ||
    input.joiningBonusClawbackOnEmployerTermination !== undefined
  ) {
    records.push({
      type: "clawback",
      fields: {
        bonusAmountPaise: input.joiningBonusPaise,
        months: input.joiningBonusClawbackMonths,
        clawbackType: input.joiningBonusClawbackType,
        recoveryBasis: input.joiningBonusRecoveryBasis,
        clawbackOnEmployerTermination: input.joiningBonusClawbackOnEmployerTermination,
      },
    });
  }

  if (
    input.noticeDays !== undefined ||
    input.probationNoticeDays !== undefined ||
    input.buyoutUncapped !== undefined
  ) {
    records.push({
      type: "notice",
      fields: {
        noticeDays: input.noticeDays,
        probationNoticeDays: input.probationNoticeDays,
        buyoutUncapped: input.buyoutUncapped,
      },
    });
  }

  if (
    input.probationMonths !== undefined ||
    input.probationExtendableOnce !== undefined ||
    input.probationExtensionUnlimited !== undefined
  ) {
    records.push({
      type: "probation",
      fields: {
        probationMonths: input.probationMonths,
        probationExtendableOnce: input.probationExtendableOnce,
        probationExtensionUnlimited: input.probationExtensionUnlimited,
      },
    });
  }

  if (input.nonCompeteMonths !== undefined || input.nonCompetePostEmployment !== undefined) {
    records.push({
      type: "non_compete",
      fields: {
        months: input.nonCompeteMonths,
        postEmployment: input.nonCompetePostEmployment ?? true,
      },
    });
  }

  if (
    input.variableAnnualPaise > 0 ||
    input.variableDiscretionary !== undefined ||
    input.variableConditions !== undefined ||
    input.variableMinimumGuaranteed !== undefined
  ) {
    records.push({
      type: "variable",
      fields: {
        variablePercentBps:
          input.annualCtcPaise > 0 ? basisPointsOf(input.variableAnnualPaise, input.annualCtcPaise) : 0,
        variableDiscretionary: input.variableDiscretionary,
        variableConditions: input.variableConditions,
        variableMinimumGuaranteed: input.variableMinimumGuaranteed,
      },
    });
  }

  if (
    input.relocationAmountPaise !== undefined ||
    input.relocationClawbackMonths !== undefined ||
    input.relocationProRata !== undefined
  ) {
    records.push({
      type: "relocation",
      fields: {
        amountPaise: input.relocationAmountPaise,
        months: input.relocationClawbackMonths,
        proRata: input.relocationProRata,
      },
    });
  }

  if (input.esopVestingMonths !== undefined || input.esopCliffMonths !== undefined) {
    records.push({
      type: "esop",
      fields: {
        vestingMonths: input.esopVestingMonths,
        cliffMonths: input.esopCliffMonths,
      },
    });
  }

  if (input.bgvRequired === true || input.bgvAnyDiscrepancyTermination !== undefined) {
    records.push({
      type: "bgv",
      fields: {
        anyDiscrepancyTermination: input.bgvAnyDiscrepancyTermination,
      },
    });
  }

  return records;
}
