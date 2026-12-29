/**
 * F9 — grounded voice Q&A, deterministic core.
 * The model may phrase an answer, but it may only reuse numbers already present in the
 * audit context, and it must cite a finding ID from the audit. Anything else is rejected.
 */

import type { Finding } from "./engine/types";
import { formatINR } from "./format";

export const VOICE_LANGUAGES = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिन्दी · Hindi" },
  { code: "bn-IN", label: "বাংলা · Bengali" },
  { code: "gu-IN", label: "ગુજરાતી · Gujarati" },
  { code: "kn-IN", label: "ಕನ್ನಡ · Kannada" },
  { code: "ml-IN", label: "മലയാളം · Malayalam" },
  { code: "mr-IN", label: "मराठी · Marathi" },
  { code: "od-IN", label: "ଓଡ଼ିଆ · Odia" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ · Punjabi" },
  { code: "ta-IN", label: "தமிழ் · Tamil" },
  { code: "te-IN", label: "తెలుగు · Telugu" },
] as const;

export type VoiceLanguageCode = (typeof VOICE_LANGUAGES)[number]["code"];

export function isVoiceLanguage(code: string): code is VoiceLanguageCode {
  return VOICE_LANGUAGES.some((language) => language.code === code);
}

export interface VoiceFinding {
  id: string;
  title: string;
  severity: string;
  kind: string;
  result: string;
  explanation: string;
  questionForHr?: string;
  ruleId: string;
  amountText?: string;
}

export interface VoiceMeta {
  employerName?: string;
  month?: string;
  stateName?: string;
  netPaidPaise?: number;
}

export interface VoiceContext {
  kind: "payslip" | "offer";
  meta: VoiceMeta;
  findings: VoiceFinding[];
}

export function compactFindings(findings: Finding[]): VoiceFinding[] {
  return findings.map((finding) => ({
    id: finding.id,
    title: finding.title,
    severity: finding.severity,
    kind: finding.kind,
    result: finding.result,
    explanation: finding.explanation,
    questionForHr: finding.questionForHr,
    ruleId: finding.ruleId,
    amountText:
      finding.amountPaise !== undefined
        ? finding.amountMaxPaise !== undefined
          ? finding.amountPaise === finding.amountMaxPaise
            ? formatINR(finding.amountPaise)
            : `${formatINR(finding.amountPaise)}–${formatINR(finding.amountMaxPaise)}`
          : formatINR(finding.amountPaise)
        : undefined,
  }));
}

const OUT_OF_SCOPE =
  /tax\s*(?:filing|return|regime|planning|saving|save|slab)|file\s+(?:my\s+)?(?:it|tax)|\bitr\b|form\s*16|\bepfo\b|passbook|investment|mutual\s+fund|\bsip\b|\bstock\b|crypto|property|home\s+loan|credit\s+card|legal\s+advice|\bsue\b|\bcourt\b|lawyer|\bvisa\b|abroad|another\s+(?:company|job|offer)|\bfriend\b|colleague|future\s+salary|negotiat|resignation\s+letter|notice\s+to\s+quit/i;

const OVERVIEW =
  /summar|overview|what(?:'s| is| are).*(?:wrong|found|issue|problem|matter)|explain.*(?:report|payslip|offer|audit)|what\s+should\s+i\s+(?:do|ask)|top\s+(?:issue|finding)|biggest|most\s+important|how\s+much.*(?:wrong|extra|deduct)|kitna|kya\s+(?:problem|galat)|मुख्य|सारांश/i;

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "this",
  "that",
  "what",
  "why",
  "how",
  "does",
  "did",
  "was",
  "are",
  "is",
  "my",
  "me",
  "you",
  "can",
  "could",
  "please",
  "explain",
  "tell",
  "about",
  "from",
  "have",
  "has",
  "there",
  "here",
  "which",
  "when",
  "who",
  "will",
  "should",
  "would",
  "salary",
  "payslip",
  "offer",
  "report",
  "pagar",
  "mujhe",
  "mera",
  "meri",
  "hai",
  "hain",
  "kya",
  "kaise",
  "kyun",
]);

const SYNONYMS: { pattern: RegExp; terms: string[] }[] = [
  { pattern: /\bpf\b|provident|epf|pension|retirement/i, terms: ["pf", "provident", "epf"] },
  { pattern: /\besi\b|state insurance|medical/i, terms: ["esi", "insurance"] },
  { pattern: /professional\s*tax|\bpt\b/i, terms: ["professional", "tax", "pt"] },
  { pattern: /\btds\b|income\s*tax|withholding/i, terms: ["tds", "tax"] },
  { pattern: /50\s*%|half|wage\s*rule|basic|gratuity|statutory/i, terms: ["wage", "basic", "gratuity", "50"] },
  { pattern: /net|in[\s-]?hand|take[\s-]?home|credited|bank/i, terms: ["net", "arithmetic", "paid"] },
  { pattern: /bond|clawback|notice|probation|non[\s-]?compete|bgv|variable|ctc|fixed/i, terms: ["clause", "bond", "clawback", "notice", "probation", "variable"] },
];

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%]+/gu, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export type Route = { type: "finding"; id: string } | { type: "overview" } | { type: "out_of_scope" } | { type: "none" };

/** Deterministic question router used alone or as the fallback for Prism. */
export function routeQuestion(question: string, findings: VoiceFinding[]): Route {
  if (findings.length === 0) return { type: "none" };
  if (OUT_OF_SCOPE.test(question)) return { type: "out_of_scope" };

  const questionTokens = new Set(tokens(question));
  for (const synonym of SYNONYMS) {
    if (synonym.pattern.test(question)) for (const term of synonym.terms) questionTokens.add(term);
  }

  // A general "biggest issue" question stays an overview unless it names a rule domain.
  if (OVERVIEW.test(question) && !/\bpf\b|provident|\besi\b|professional\s*tax|\btds\b|bond|clawback|notice|probation|non[\s-]?compete|variable|ctc|gratuity|wage/i.test(question)) {
    return { type: "overview" };
  }

  let best: { id: string; score: number } | null = null;
  for (const finding of findings) {
    const haystack = `${finding.id} ${finding.title} ${finding.result} ${finding.ruleId} ${finding.kind}`.toLowerCase();
    let score = 0;
    for (const token of questionTokens) {
      if (haystack.includes(token)) score += token.length > 4 ? 2 : 1;
      if (finding.id.toLowerCase().includes(token)) score += 2;
    }
    if (finding.severity === "error" && /wrong|extra|over|deduct|issue|problem/i.test(question)) score += 1;
    if (!best || score > best.score) best = { id: finding.id, score };
  }

  if (best && best.score >= 2) return { type: "finding", id: best.id };
  if (OVERVIEW.test(question) || questionTokens.size <= 2) return { type: "overview" };
  return best && best.score >= 1 ? { type: "finding", id: best.id } : { type: "overview" };
}

function firstSentence(text: string): string {
  const match = text.match(/^.*?[.!?](?:\s|$)/);
  return (match ? match[0] : text).trim();
}

export interface DeterministicAnswer {
  answer: string;
  citations: string[];
  refusal?: boolean;
}

/** Answer built only from the audit context. No arithmetic, no new numbers. */
export function deterministicAnswer(context: VoiceContext, question: string, route: Route): DeterministicAnswer {
  if (context.findings.length === 0) {
    return {
      answer: "There is no completed audit to explain yet. Run a payslip or offer check first.",
      citations: [],
      refusal: true,
    };
  }
  if (route.type === "out_of_scope") {
    return {
      answer:
        "Pagar can only explain this audit under Indian payroll rules. It cannot advise on tax filing, investments, legal action, another employer, or future salary negotiations.",
      citations: [],
      refusal: true,
    };
  }
  if (route.type === "none") {
    return { answer: "There is nothing in this audit to explain.", citations: [], refusal: true };
  }

  if (route.type === "finding") {
    const finding = context.findings.find((item) => item.id === route.id);
    if (finding) {
      const amount = finding.amountText ? ` The amount on the report is ${finding.amountText}.` : "";
      const question = finding.questionForHr ? ` The question to ask HR is: ${finding.questionForHr}` : "";
      return {
        answer: `${finding.title}: ${finding.result}.${amount} ${firstSentence(finding.explanation)}${question}`.replace(/\s+/g, " ").trim(),
        citations: [finding.id],
      };
    }
  }

  const ranked = [...context.findings].sort((a, b) => {
    const order = { error: 0, likely: 1, verify: 2, ok: 3, not_checked: 4 } as Record<string, number>;
    return (order[a.severity] ?? 9) - (order[b.severity] ?? 9);
  });
  const top = ranked[0];
  const second = ranked[1];
  const headline = context.kind === "payslip" ? "payslip audit" : "offer decode";
  return {
    answer: `In this ${headline}, the most important finding is ${top.title}: ${top.result}.${top.questionForHr ? ` Ask HR: ${top.questionForHr}` : ""}${second ? ` Another item to review is ${second.title}: ${second.result}.` : ""}`,
    citations: [top.id, ...(second ? [second.id] : [])],
  };
}

function canonicalNumbers(text: string): string[] {
  const matches = text.match(/\d[\d,]*(?:\.\d+)?%?/g) ?? [];
  return matches.map((value) =>
    value
      .replace(/,/g, "")
      .replace(/%$/, "")
      .replace(/\.0+$/, "")
      .replace(/^0+(?=\d)/, ""),
  );
}

export interface NumericGuardResult {
  ok: boolean;
  unsupported: string[];
}

/**
 * Every numeric token in a model answer must already exist in the audit context,
 * the deterministic answer, or the user's question. Amounts are never calculated by the model.
 */
export function numericGuard(answer: string, allowedText: string): NumericGuardResult {
  const allowed = new Set(canonicalNumbers(allowedText));
  const unsupported: string[] = [];
  for (const value of canonicalNumbers(answer)) {
    if (!allowed.has(value)) unsupported.push(value);
  }
  return { ok: unsupported.length === 0, unsupported };
}

export function citedFindings(answer: string, context: VoiceContext): { valid: string[]; invalid: string[] } {
  const ids = context.findings.map((finding) => finding.id);
  const valid: string[] = [];
  const invalid: string[] = [];
  const explicit = answer.match(/\[([a-z0-9_]+)\]/gi)?.map((token) => token.slice(1, -1)) ?? [];
  const candidates = new Set(explicit);
  for (const id of candidates) {
    if (ids.includes(id)) valid.push(id);
    else if (id !== "") invalid.push(id);
  }
  return { valid, invalid };
}

export function buildAllowedText(context: VoiceContext, question: string, deterministic: string): string {
  const findingText = context.findings
    .map((finding) => `${finding.amountText ?? ""} ${finding.result} ${finding.title} ${finding.ruleId} ${finding.explanation}`)
    .join(" ");
  const meta = `${context.meta.employerName ?? ""} ${context.meta.month ?? ""} ${context.meta.stateName ?? ""} ${context.meta.netPaidPaise ? formatINR(context.meta.netPaidPaise) : ""}`;
  return `${findingText} ${meta} ${question} ${deterministic} ${context.findings.length}`;
}

export interface AiAnswerCheck {
  accepted: boolean;
  answer: string;
  citations: string[];
  reason?: "no_json" | "no_citation" | "unsupported_number" | "out_of_scope";
}

/** Validate a model answer; fall back to the deterministic answer unless every check passes. */
export function validateAiAnswer(options: {
  raw: { answer?: unknown; citationIds?: unknown } | null;
  context: VoiceContext;
  question: string;
  deterministic: DeterministicAnswer;
}): AiAnswerCheck {
  const fallback = (reason: AiAnswerCheck["reason"]): AiAnswerCheck => ({
    accepted: false,
    answer: options.deterministic.answer,
    citations: options.deterministic.citations,
    reason,
  });
  if (!options.raw || typeof options.raw.answer !== "string" || options.raw.answer.trim() === "") {
    return fallback("no_json");
  }
  const answer = options.raw.answer.replace(/\s+/g, " ").trim();
  if (answer.length < 8 || answer.length > 700) return fallback("no_json");
  if (OUT_OF_SCOPE.test(answer) && !options.deterministic.refusal) return fallback("out_of_scope");

  const cited = citedFindings(answer, options.context);
  const requested = Array.isArray(options.raw.citationIds)
    ? options.raw.citationIds.filter((id): id is string => typeof id === "string")
    : [];
  const validCitations = [...new Set([...cited.valid, ...requested.filter((id) => options.context.findings.some((f) => f.id === id))])];
  if (validCitations.length === 0) return fallback("no_citation");

  const guard = numericGuard(answer, buildAllowedText(options.context, options.question, options.deterministic.answer));
  if (!guard.ok) return fallback("unsupported_number");

  return { accepted: true, answer, citations: validCitations };
}
