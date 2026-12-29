/**
 * F10 — HR action pack.
 * Copy-ready email, follow-up and evidence checklist built only from audit findings the
 * user selected. Never sends anything. Every amount comes from the deterministic engine.
 */

import { formatINR, formatINRRange, type Paise } from "./format";
import type { Finding, OfferDecode, PayslipAudit } from "./engine/types";

export interface ActionPack {
  subject: string;
  body: string;
  followUpSubject: string;
  followUpBody: string;
  evidenceChecklist: string[];
}

const SIGN_OFF = `Regards,
[Name]
[Employee ID]
[Phone / email]`;

const DISCLAIMER = "Prepared with Pagar. This is not legal or tax advice.";

function amountLine(finding: Finding): string | null {
  if (finding.amountPaise === undefined) return null;
  const range =
    finding.amountMaxPaise !== undefined
      ? formatINRRange(finding.amountPaise, finding.amountMaxPaise)
      : formatINR(finding.amountPaise);
  return `${range}${finding.amountIsAnnual ? " per year" : " this month"}`;
}

function findingBlock(finding: Finding, index: number): string {
  const lines = [`${index}. ${finding.title} — ${finding.result}`];
  lines.push(`   Rule: ${finding.ruleId} (effective ${finding.effectiveFrom})`);
  const amount = amountLine(finding);
  if (amount) lines.push(`   Amount in question: ${amount}`);
  if (finding.questionForHr) lines.push(`   Request: ${finding.questionForHr}`);
  lines.push(`   Source: ${finding.sourceUrl}`);
  return lines.join("\n");
}

export function buildPayslipActionPack(input: {
  employerName?: string;
  employeeName?: string;
  month: string;
  stateName: string;
  audit: PayslipAudit;
  selectedFindingIds: string[];
}): ActionPack | null {
  const selected = input.audit.findings.filter(
    (f) => input.selectedFindingIds.includes(f.id) && (f.severity === "error" || f.severity === "likely" || f.severity === "verify"),
  );
  if (selected.length === 0) return null;

  const subject = `Payslip query — ${input.month} — ${input.employerName ?? "[Employer]"}`;
  const blocks = selected.map((finding, i) => findingBlock(finding, i + 1)).join("\n\n");
  const body = `Dear HR Team,

I am writing about my payslip for ${input.month} (${input.stateName}). After checking the deductions against the applicable Indian statutory rules, I would like a written clarification on the following:

${blocks}

Please check these entries and confirm or correct them in my next payslip. Please respond within 7 working days so I can close this query.

${SIGN_OFF}

${DISCLAIMER}`;

  const followUpSubject = `Follow-up: payslip query — ${input.month}`;
  const followUpBody = `Dear HR Team,

I am following up on my payslip query for ${input.month}, sent on [date]. The query covers ${selected.length} item${selected.length === 1 ? "" : "s"}, including:
${selected.map((f) => `- ${f.title}: ${f.result}`).join("\n")}

Please let me know the status and whether any correction will be reflected in my next payslip.

${SIGN_OFF}

${DISCLAIMER}`;

  const evidenceChecklist = [
    "Your payslip PDF for the month (unredacted for HR; redact account numbers if you prefer)",
    "Bank statement or screenshot showing the net amount credited",
    "Offer/appointment letter showing the agreed salary structure",
    "Latest PF passbook/UAN statement, if PF is in scope",
    "Any state professional-tax registration or deduction evidence",
    "The calculation sheet or screenshots from this Pagar report",
    "This email and the employer's written reply (keep the thread)",
  ];

  return { subject, body, followUpSubject, followUpBody, evidenceChecklist };
}

export function buildOfferActionPack(input: {
  employerName?: string;
  employeeName?: string;
  decode: OfferDecode;
  selectedFindingIds: string[];
}): ActionPack | null {
  const selected = input.decode.findings.filter((f) => input.selectedFindingIds.includes(f.id));
  if (selected.length === 0) return null;
  const clauseFindings = selected.filter((f) => f.kind === "clause");
  const moneyFindings = selected.filter((f) => f.kind !== "clause");

  const subject = `Offer clarification — ${input.employerName ?? "[Employer]"}`;
  const blocks = selected.map((finding, i) => findingBlock(finding, i + 1)).join("\n\n");
  const body = `Dear HR Team,

Thank you for the offer. Before I accept, I would like written clarification on the compensation structure and the terms below. I want to make sure I have understood the offer correctly.

${blocks}

Could you also confirm:
- The fixed monthly pay and the annual fixed gross in writing.
- The variable-pay percentage paid to the team in the last payout cycle and the performance criteria.
- Whether the joining bonus and relocation recovery are pro-rated and calculated on the net amount.
- The PF contribution basis (statutory ceiling or actual Basic+DA).

Please reply within 7 working days so I can complete my review. I am not asking for legal advice; I want the terms recorded clearly in the offer.

${SIGN_OFF}

${DISCLAIMER}`;

  const followUpSubject = `Follow-up: offer clarification — ${input.employerName ?? "[Employer]"}`;
  const followUpBody = `Dear HR Team,

I am following up on my offer clarification request sent on [date]. I have not received a written response on the ${selected.length} item${selected.length === 1 ? "" : "s"} below:
${selected.map((f) => `- ${f.title}: ${f.result}`).join("\n")}

The offer acceptance date is [date]. Please confirm the position in writing before then.

${SIGN_OFF}

${DISCLAIMER}`;

  const evidenceChecklist = [
    "The complete offer letter and annexures (including the salary break-up)",
    "The variable-pay policy or plan document, if one exists",
    "The bond/training agreement and any training-cost invoice",
    "The joining-bonus and relocation policy with the recovery terms",
    "Written confirmation of PF basis and professional-tax state",
    "This email thread and all written replies",
  ];

  if (clauseFindings.length === 0 && moneyFindings.length === 0) return null;
  return { subject, body, followUpSubject, followUpBody, evidenceChecklist };
}

/** Sum the clear over-deduction headlines for display next to the action pack. */
export function selectedClearTotal(selected: Finding[]): Paise {
  return selected
    .filter((f) => f.severity === "error" && f.kind === "over_deduction")
    .reduce((sum, f) => sum + (f.amountPaise ?? 0), 0);
}
