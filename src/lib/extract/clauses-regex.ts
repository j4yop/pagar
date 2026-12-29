/**
 * Deterministic clause candidate extractor. Produces ClauseRecords with verbatim quotes
 * taken from the parsed document text. These run with or without an LLM; when Sarvam 105B
 * is configured its verified records take precedence and these fill any missing types.
 *
 * PDF text wraps mid-sentence, so sentences are rebuilt from physical lines before any
 * clause pattern runs. Quotes are always exact substrings of the parsed text.
 */

import type { ClauseFields, ClauseRecord, ClauseType } from "../engine/clauses";
import { getLines, normalizeText, parseAllAmounts, percentToBps } from "./fields";

const HEADING_RE = /^\d+(?:\.\d+)*\.?\s+[A-Z]/;
const BANNER_RE = /^SAMPLE\b|synthetic document, not a real|page \d+ of \d+|generated for pagar/i;
const END_PUNCTUATION_RE = /[.!?:;]$/;

export interface DocumentSentence {
  /** One sentence rebuilt across wrapped lines. Verbatim substring of the parsed text. */
  text: string;
  /** The coherent paragraph this sentence belongs to (used for field extraction). */
  paragraph: string;
}

function startsLower(line: string): boolean {
  return /^[a-z]/.test(line);
}

function buildParagraphs(text: string): string[] {
  const lines = getLines(text);
  const paragraphs: string[] = [];
  let buffer = "";
  const flush = () => {
    if (buffer.trim() !== "") paragraphs.push(buffer.replace(/\s+/g, " ").trim());
    buffer = "";
  };
  for (const line of lines) {
    if (BANNER_RE.test(line) || HEADING_RE.test(line)) {
      flush();
      buffer = line;
      continue;
    }
    if (buffer === "") {
      buffer = line;
      continue;
    }
    if (startsLower(line)) {
      buffer += " " + line;
      continue;
    }
    // Next line starts with a capital: a wrapped sentence only when the previous line
    // visibly stopped mid-thought without terminal punctuation AND the line is long.
    if (!END_PUNCTUATION_RE.test(buffer) && buffer.length > 70 && !END_PUNCTUATION_RE.test(line)) {
      buffer += " " + line;
      continue;
    }
    flush();
    buffer = line;
  }
  flush();
  return paragraphs;
}

/** Split a paragraph into sentences while keeping exact text. */
export function splitSentences(paragraph: string): string[] {
  const parts = paragraph
    .split(/(?<=[.!?])\s+(?=[A-Z0-9(])/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length >= 8);
  if (parts.length === 0 && paragraph.trim() !== "") return [paragraph.trim()];
  return parts;
}

export function documentSentences(text: string): DocumentSentence[] {
  const out: DocumentSentence[] = [];
  for (const paragraph of buildParagraphs(normalizeText(text))) {
    for (const sentence of splitSentences(paragraph)) {
      out.push({ text: sentence, paragraph });
    }
  }
  return out;
}

function firstAmount(sentences: string[]): number | undefined {
  for (const s of sentences) {
    const amounts = parseAllAmounts(s);
    if (amounts.length > 0) return amounts[0];
  }
  return undefined;
}

function parseIntMatch(match: RegExpMatchArray | null): number | undefined {
  if (!match) return undefined;
  for (let i = 1; i < match.length; i++) {
    if (match[i] !== undefined) {
      const n = Number(match[i]);
      if (Number.isFinite(n)) return n;
    }
  }
  return undefined;
}

function matching(sentences: DocumentSentence[], test: (s: DocumentSentence) => boolean): DocumentSentence[] {
  return sentences.filter(test);
}

/** Pick the paragraph that carries the most clause facts; summaries are penalised. */
function bestParagraph(matches: DocumentSentence[], scoreParagraph?: (p: string) => number): string {
  const unique = [...new Set(matches.map((m) => m.paragraph))];
  if (unique.length === 0) return "";
  if (!scoreParagraph) return unique.sort((a, b) => b.length - a.length)[0];
  let best = unique[0];
  let bestScore = -Infinity;
  for (const p of unique) {
    let score = scoreParagraph(p) + Math.min(3, p.length / 120);
    if (/how to read|summary|key terms|at a glance/i.test(p)) score -= 8;
    if (score > bestScore) {
      best = p;
      bestScore = score;
    }
  }
  return best;
}

function extractBond(sents: DocumentSentence[]): ClauseRecord | null {
  const allMatches = matching(sents, (s) => /\bbond\b/i.test(s.paragraph));
  if (allMatches.length === 0) return null;
  const primary = allMatches.filter(
    (s) => !/how to read|summary|key terms|at a glance/i.test(s.paragraph) && /bond[^.]{0,80}(?:₹|rs\.?|inr|months?)/i.test(s.paragraph),
  );
  const matches = primary.length > 0 ? primary : allMatches;
  const paragraph = bestParagraph(matches, (p) => {
    let score = 0;
    if (/bond\s+of\s+(?:₹|rs\.?|inr)/i.test(p)) score += 3;
    if (/\b\d{1,3}\s*[- ]?\s*months?\b[^.]{0,40}\bbond\b|\bbond\b[^.]{0,60}\b\d{1,3}\s*[- ]?\s*months?\b/i.test(p)) score += 2;
    if (/training cost/i.test(p)) score += 1;
    return score;
  });
  const fields: ClauseFields = {};
  const amount = firstAmount([paragraph]);
  if (amount !== undefined) fields.amountPaise = amount;
  const months = parseIntMatch(paragraph.match(/\b(\d{1,3})\s*[- ]?\s*months?\b/i));
  if (months !== undefined) fields.months = months;
  const allText = sents.map((s) => s.paragraph).join(" ");
  if (/\bno (?:separate |documented |stated )?training cost\b|\btraining cost (?:is|was) not\b|\bwithout any (?:stated )?training cost\b/i.test(allText)) {
    fields.trainingCostStated = false;
  } else {
    const tc = allText.match(/\btraining cost(?:\s+of)?\s*(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
    if (tc) {
      fields.trainingCostStated = true;
      const paise = parseAllAmounts(tc[0])[0];
      if (paise !== undefined) fields.trainingCostPaise = paise;
    }
  }
  if (/\bgross\b[^.]{0,40}\b(?:salary|recover|repay|refund)\b/i.test(paragraph)) fields.recoveryBasis = "gross";
  if (Object.keys(fields).length === 0) return null;
  const quote = matches.find((s) => /bond\s+of\s+(?:₹|rs)/i.test(s.text)) ?? matches.find((s) => /\bbond\b/i.test(s.text)) ?? matches[0];
  return { type: "bond", quote: quote.text, fields };
}

function extractClawback(sents: DocumentSentence[]): ClauseRecord | null {
  const matches = matching(
    sents,
    (s) =>
      /joining bonus|sign[- ]?on bonus|joinee bonus|clawback|retention bonus/i.test(s.paragraph) &&
      /repay|refund|recover|clawback|all[- ]or[- ]nothing|forfeit|pro[- ]?rata/i.test(s.paragraph),
  );
  if (matches.length === 0) return null;
  const fields: ClauseFields = {};
  // Score each paragraph by the clause facts it carries; table-row fragments score lower.
  const scored = matches
    .map((s) => {
      let score = 0;
      if (/repay|refund|recover|forfeit/i.test(s.paragraph)) score += 4;
      if (/\bwithin\s+\d+\s+months?|\bfirst\s+\d+\s+months?/i.test(s.paragraph)) score += 3;
      if (/all[- ]or[- ]nothing|pro[- ]?rata/i.test(s.paragraph)) score += 2;
      if (/clawback applies/i.test(s.text) && !/repay|refund|recover/i.test(s.paragraph)) score -= 3;
      return { sentence: s, score };
    })
    .sort((a, b) => b.score - a.score);
  const best = scored[0].sentence;
  const paragraph = best.paragraph;
  const months = parseIntMatch(
    paragraph.match(/\bwithin\s+(\d{1,3})\s+months?\b/i) ??
      paragraph.match(/\b(?:first|initial)\s+(\d{1,3})\s+months?\b/i) ??
      paragraph.match(/\bfor\s+(?:a period of\s+)?(\d{1,3})\s+months?\b/i),
  );
  if (months !== undefined) fields.months = months;
  if (/all[- ]or[- ]nothing|repaid?\s+(?:by you\s+)?in full|in full on an all|whole (?:joining )?bonus|no pro[- ]?rata/i.test(paragraph)) {
    fields.clawbackType = "all_or_nothing";
  } else if (/pro[- ]?rata/i.test(paragraph)) {
    fields.clawbackType = "pro_rata";
  }
  if (/termination for (?:any|whatever) reason|without cause|regardless of (?:the )?reason|including (?:if|where) the (?:company|employer) terminates/i.test(paragraph)) {
    fields.clawbackOnEmployerTermination = true;
  } else if (/for cause|you resign|resignation|voluntary/i.test(paragraph)) {
    fields.clawbackOnEmployerTermination = false;
  }
  const amount = firstAmount([paragraph]);
  if (amount !== undefined) fields.bonusAmountPaise = amount;
  if (/\brecov(?:er|ery|ered)[^.]{0,30}\bgross\b|\bgross\b[^.]{0,20}\brecov/i.test(paragraph)) fields.recoveryBasis = "gross";
  else if (/\brecov(?:er|ery|ered)[^.]{0,30}\bnet\b|\bnet\b[^.]{0,20}\brecov/i.test(paragraph)) fields.recoveryBasis = "net";
  if (Object.keys(fields).length === 0) return null;
  return { type: "clawback", quote: best.text, fields };
}

function extractNotice(sents: DocumentSentence[]): ClauseRecord | null {
  const matches = matching(
    sents,
    (s) => /notice period|written notice|\bnotice\b.*\bdays?\b|salary in lieu|payment in lieu|notice pay|\bin lieu\b/i.test(s.paragraph),
  );
  if (matches.length === 0) return null;
  const paragraph = bestParagraph(matches, (p) => {
    let score = 0;
    if (/\b\d{2,3}\s+days?\b/i.test(p)) score += 3;
    if (/written notice|either party|terminate|in lieu/i.test(p)) score += 2;
    if (/probation/i.test(p)) score += 1;
    return score;
  });
  const fields: ClauseFields = {};
  const nonProbationParts = paragraph
    .split(/(?<=[.!?])\s+/)
    .filter((p) => !/probation/i.test(p))
    .join(" ");
  const probationParts = paragraph
    .split(/(?<=[.!?])\s+/)
    .filter((p) => /probation/i.test(p))
    .join(" ");
  const noticeDays = parseIntMatch(nonProbationParts.match(/\b(\d{2,3})\s*(?:calendar\s*|working\s*)?days?\b/i));
  if (noticeDays !== undefined) fields.noticeDays = noticeDays;
  const probationDays = parseIntMatch(probationParts.match(/\b(\d{2,3})\s*(?:calendar\s*|working\s*)?days?\b/i));
  if (probationDays !== undefined) fields.probationNoticeDays = probationDays;
  const inLieuParts = paragraph.split(/(?<=[.!?])\s+/).filter((p) => /in lieu/i.test(p));
  if (inLieuParts.length > 0) {
    const capped = inLieuParts.some((s) => /\bcapped\b|\bmaximum of\b|\blimited to\b|\bnot exceed\b/i.test(s));
    fields.buyoutUncapped = !capped;
  }
  const quote =
    matches.find((s) => !/probation/i.test(s.paragraph) && /\b\d{2,3}\s*(?:calendar\s*|working\s*)?days?\b/i.test(s.text)) ??
    matches.find((s) => /\b\d{2,3}\s*(?:calendar\s*|working\s*)?days?\b/i.test(s.text)) ??
    matches[0];
  if (Object.keys(fields).length === 0 && !/\bnotice\b/i.test(quote.text)) return null;
  return { type: "notice", quote: quote.text, fields };
}

function extractProbation(sents: DocumentSentence[]): ClauseRecord | null {
  const matches = matching(sents, (s) => /\bprobation\b/i.test(s.paragraph));
  if (matches.length === 0) return null;
  const paragraph = bestParagraph(matches, (p) => {
    let score = 0;
    if (/probation[^.]{0,60}\d{1,2}\s*[- ]?\s*months?|\d{1,2}\s*[- ]?\s*months?[^.]{0,40}probation/i.test(p)) score += 3;
    if (/extend/i.test(p)) score += 2;
    return score;
  });
  const fields: ClauseFields = {};
  const months = parseIntMatch(paragraph.match(/\bprobation[^.]{0,60}?(\d{1,2})\s*[- ]?\s*months?\b/i) ?? paragraph.match(/\b(\d{1,2})\s*[- ]?\s*months?\b[^.]{0,40}?probation\b/i));
  if (months !== undefined) fields.probationMonths = months;
  const joined = matches.map((s) => s.paragraph).join(" ");
  if (/\bextend(?:ed|able|sion)?\b[^.]{0,40}\bonce\b|\bone extension\b|\bextend(?:ed|able)?\s+only\s+once\b/i.test(joined)) {
    fields.probationExtendableOnce = true;
  }
  if (/\bextend(?:ed|able|sion)?\b[^.]{0,60}(?:any number|indefinitely|repeatedly|without limit|more than once)/i.test(joined)) {
    fields.probationExtensionUnlimited = true;
  }
  const quote =
    matches.find((s) => /\bprobation\b[^.]{0,60}\d{1,2}\s*[- ]?\s*months?|\d{1,2}\s*[- ]?\s*months?[^.]{0,50}\bprobation\b/i.test(s.text)) ??
    matches.find((s) => /\bextend/i.test(s.text)) ??
    matches[0];
  if (Object.keys(fields).length === 0 && !/\bextend/i.test(quote.text)) return null;
  return { type: "probation", quote: quote.text, fields };
}

function extractNonCompete(sents: DocumentSentence[]): ClauseRecord | null {
  const matches = matching(
    sents,
    (s) =>
      /non[- ]compete|shall not (?:join|be employed|provide services|work (?:for|with)|engage)|competitor/i.test(s.paragraph),
  );
  if (matches.length === 0) return null;
  const paragraph = bestParagraph(matches, (p) => {
    let score = 0;
    if (/shall not|competitor|restraint/i.test(p)) score += 3;
    if (/\b\d{1,2}\s+months?\b/i.test(p)) score += 2;
    if (/following .*termination|post[- ]employment/i.test(p)) score += 2;
    return score;
  });
  const fields: ClauseFields = {};
  const months = parseIntMatch(
    paragraph.match(/\b(?:period of|for|within|during)\s+(?:the\s+)?(?:first\s+)?(\d{1,2})\s+months?\b/i) ??
      paragraph.match(/\b(\d{1,2})[- ]month\b/i),
  );
  if (months !== undefined) fields.months = months;
  if (/following (?:the )?(?:termination|ending|cessation)|after (?:the )?termination|post[- ]employment|upon (?:leaving|resignation|termination)|after you leave|from (?:the )?date of (?:termination|separation)/i.test(paragraph)) {
    fields.postEmployment = true;
  } else if (/during (?:your |the )?employment|while (?:you are )?employed/i.test(paragraph) && !/termination/i.test(paragraph)) {
    fields.postEmployment = false;
  }
  if (Object.keys(fields).length === 0) return null;
  const quote =
    matches.find((s) => /\b\d{1,2}\s+months?\b/i.test(s.text) && /shall not|competitor/i.test(s.text)) ??
    matches.find((s) => /shall not (?:join|be employed|provide services)/i.test(s.text)) ??
    matches[0];
  return { type: "non_compete", quote: quote.text, fields };
}

function extractVariable(sents: DocumentSentence[], text: string): ClauseRecord | null {
  const matches = matching(sents, (s) => /variable pay|performance[- ]linked|performance bonus|annual incentive|discretionary bonus/i.test(s.paragraph));
  if (matches.length === 0) return null;
  const paragraph = bestParagraph(matches, (p) => {
    let score = 0;
    if (/discretion|minimum|guarantee|pro[- ]?rata/i.test(p)) score += 3;
    if (/%\s*of\s*(?:the\s*)?ctc/i.test(p)) score += 2;
    return score;
  });
  const fields: ClauseFields = {};
  const pctMatch =
    paragraph.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(?:the\s*)?(?:annual\s*)?(?:ctc|cost to company)/i) ??
    text.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(?:the\s*)?(?:annual\s*)?(?:ctc|cost to company)/i);
  if (pctMatch) fields.variablePercentBps = percentToBps(pctMatch[1]);
  if (/fully discretionary|sole(?:ly)? (?:and absolute )?discretion|at the (?:sole |absolute )?discretion(?: of the company)?|discretionary/i.test(paragraph)) {
    fields.variableDiscretionary = true;
  }
  if (/no minimum|not guaranteed|no guaranteed|zero minimum|no assured/i.test(paragraph)) {
    fields.variableMinimumGuaranteed = false;
  } else if (/minimum (?:guaranteed|payout)|guaranteed (?:variable|bonus|payout|minimum)/i.test(paragraph)) {
    fields.variableMinimumGuaranteed = true;
  }
  if (/not (?:earned|paid|payable) (?:on a )?pro[- ]?rata|no pro[- ]?rata|not pro[- ]?rated/i.test(paragraph)) {
    fields.proRata = false;
  } else if (/pro[- ]?rata|pro[- ]?rated/i.test(paragraph)) {
    fields.proRata = true;
  }
  if (Object.keys(fields).length === 0) return null;
  const quote =
    matches.find((s) => /discretion|minimum|guarantee/i.test(s.text)) ?? matches[0];
  return { type: "variable", quote: quote.text, fields };
}

function extractRelocation(sents: DocumentSentence[]): ClauseRecord | null {
  const matches = matching(sents, (s) => /\brelocation\b/i.test(s.paragraph));
  if (matches.length === 0) return null;
  const paragraph = bestParagraph(matches);
  const fields: ClauseFields = {};
  const amount = firstAmount([paragraph]);
  if (amount !== undefined) fields.amountPaise = amount;
  const months = parseIntMatch(paragraph.match(/\b(?:within|for)\s+(\d{1,3})\s+months?\b/i));
  if (months !== undefined) fields.months = months;
  if (/no pro[- ]?rata|not pro[- ]?rated|full amount/i.test(paragraph)) fields.proRata = false;
  else if (/pro[- ]?rata/i.test(paragraph)) fields.proRata = true;
  if (Object.keys(fields).length === 0) return null;
  return { type: "relocation", quote: matches[0].text, fields };
}

function extractEsop(sents: DocumentSentence[]): ClauseRecord | null {
  const matches = matching(sents, (s) => /\besops?\b|stock options?|employee stock|vesting/i.test(s.paragraph));
  if (matches.length === 0) return null;
  const paragraph = bestParagraph(matches);
  const fields: ClauseFields = {};
  const vesting = parseIntMatch(paragraph.match(/\b(?:vest(?:ing)?(?: period)?(?: of)?|over)\s+(\d{1,3})\s+months?\b/i));
  if (vesting !== undefined) fields.vestingMonths = vesting;
  const cliff = parseIntMatch(paragraph.match(/\b(?:cliff(?: of)?|after)\s+(\d{1,2})\s+months?\b/i));
  if (cliff !== undefined) fields.cliffMonths = cliff;
  if (Object.keys(fields).length === 0) return null;
  return { type: "esop", quote: matches[0].text, fields };
}

function extractBgv(sents: DocumentSentence[]): ClauseRecord | null {
  const matches = matching(sents, (s) => /background (?:verification|check|screening)|\bbgv\b/i.test(s.paragraph));
  if (matches.length === 0) return null;
  const paragraph = bestParagraph(matches);
  const fields: ClauseFields = {};
  if (/any discrepancy|any mismatch|any adverse (?:finding|report)|any information (?:found|is found) (?:false|incorrect)/i.test(paragraph)) {
    fields.anyDiscrepancyTermination = true;
  }
  return { type: "bgv", quote: matches[0].text, fields };
}

/** Extract clause candidate records using deterministic patterns only. */
export function extractClauseRecordsRegex(rawText: string): ClauseRecord[] {
  const text = normalizeText(rawText);
  const sents = documentSentences(text);
  if (sents.length === 0) return [];
  const records: ClauseRecord[] = [];
  const candidates: (ClauseRecord | null)[] = [
    extractBond(sents),
    extractClawback(sents),
    extractNotice(sents),
    extractProbation(sents),
    extractNonCompete(sents),
    extractVariable(sents, text),
    extractRelocation(sents),
    extractEsop(sents),
    extractBgv(sents),
  ];
  const seen = new Set<ClauseType>();
  for (const rec of candidates) {
    if (rec && !seen.has(rec.type)) {
      seen.add(rec.type);
      records.push(rec);
    }
  }
  return records;
}
