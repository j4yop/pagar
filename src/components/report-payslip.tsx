"use client";

import { useMemo } from "react";
import { clearOverDeductionText } from "@/lib/engine/payslip-audit";
import type { PayslipAudit } from "@/lib/engine/types";
import { formatINR, formatINRRange, formatPercentBps } from "@/lib/format";
import { buildPayslipActionPack } from "@/lib/action-pack";
import { ActionPackPanel } from "./action-pack";
import { FindingCard } from "./finding-card";
import { Callout, Eyebrow, SectionTitle } from "./ui";

function monthLabel(month: string): string {
  const [year, m] = month.split("-");
  const date = new Date(Number(year), Number(m) - 1, 1);
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(date);
}

function compactFinding(finding: PayslipAudit["findings"][number]) {
  return <FindingCard key={finding.id} finding={finding} />;
}

export function ReportPayslip({
  audit,
  source,
  onBack,
  onStartOver,
  onVoice,
}: {
  audit: PayslipAudit;
  source: string;
  onBack: () => void;
  onStartOver: () => void;
  onVoice: () => void;
}) {
  const action = audit.findings.filter((f) => f.severity === "error" || f.severity === "likely");
  const confirm = audit.findings.filter((f) => f.severity === "verify");
  const checked = audit.findings.filter((f) => f.severity === "ok" || f.severity === "not_checked");
  const wage50 = audit.findings.find((f) => f.id === "wage50");
  const ratio = typeof wage50?.inputs.ratioBps === "number" ? wage50.inputs.ratioBps : null;
  const arithmeticGap = audit.computedNetPaise - audit.netPaidPaise;

  const headlineTone = useMemo(() => {
    if (audit.headlines.clearOverDeduction.maxPaise > 0) return "danger";
    if (audit.headlines.likelyAnnualGap.maxPaise > 0) return "amber";
    return "good";
  }, [audit]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 no-print">
        <div>
          <Eyebrow>Step 3 of 3 · Report</Eyebrow>
          <h1 className="display mt-1 text-3xl sm:text-4xl">Your payslip, checked</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {monthLabel(audit.month)} · {audit.stateName}
            {audit.employerName ? ` · ${audit.employerName}` : ""} · <span className="chip chip-accent">{source}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            Edit inputs
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
            Print
          </button>
          <button type="button" className="btn btn-ghost" onClick={onStartOver}>
            Clear session
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`rounded-xl border p-4 ${headlineTone === "danger" ? "border-[#e6b8ad] bg-danger-wash" : headlineTone === "amber" ? "border-[#e2c894] bg-amber-wash" : "border-[#b9cfbc] bg-good-wash"}`}>
          <span className="smallcaps text-[0.62rem] text-muted">Clear over-deduction this month</span>
          <p className="mono mt-1 text-2xl font-bold tracking-tight">
            {audit.headlines.clearOverDeduction.maxPaise > 0 ? clearOverDeductionText(audit.headlines.clearOverDeduction) : "₹0"}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            {audit.headlines.clearOverDeduction.maxPaise > 0
              ? "Error-level findings only. No estimate is added to this number."
              : "No error-level over-deduction found. Nothing is added to this number."}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-white/60 p-4">
          <span className="smallcaps text-[0.62rem] text-muted">Likely statutory gap / year</span>
          <p className="mono mt-1 text-2xl font-bold tracking-tight">
            {audit.headlines.likelyAnnualGap.maxPaise > 0
              ? formatINRRange(audit.headlines.likelyAnnualGap.minPaise, audit.headlines.likelyAnnualGap.maxPaise)
              : "₹0"}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">Separate from the clear total; mainly the 50% wage-rule impact.</p>
        </div>
        <div className="rounded-xl border border-line bg-white/60 p-4">
          <span className="smallcaps text-[0.62rem] text-muted">Net paid</span>
          <p className="mono mt-1 text-2xl font-bold tracking-tight">{formatINR(audit.netPaidPaise)}</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            {audit.headlines.arithmeticOk
              ? "Matches earnings minus deductions."
              : `Payslip arithmetic is off by ${formatINR(Math.abs(arithmeticGap))}.`}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-white/60 p-4">
          <span className="smallcaps text-[0.62rem] text-muted">Basic + DA share of gross</span>
          <p className="mono mt-1 text-2xl font-bold tracking-tight">{ratio !== null ? formatPercentBps(ratio) : "—"}</p>
          <p className="mt-1 text-xs leading-5 text-muted">50% is the wage-rule floor for the audit; see the finding for caveats.</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-paper-deep/45 px-4 py-3 text-sm no-print">
        <span className="font-semibold">What next:</span>
        {audit.headlines.clearOverDeduction.maxPaise > 0 ? (
          <span>Ask HR to correct the clear over-deduction before the next payroll run.</span>
        ) : (
          <span>No clear over-deduction found. Review the likely/verify items below and keep this report.</span>
        )}
        <button type="button" className="btn btn-secondary ml-auto text-[0.78rem]" onClick={onVoice}>
          Ask Pagar about this report →
        </button>
      </div>

      {action.length > 0 ? (
        <section className="mt-7">
          <SectionTitle kicker="Action first" title="Money and rules worth questioning">
            These are the findings that can change what you take home. Read the formula before you send anything.
          </SectionTitle>
          <div className="space-y-3">{action.map(compactFinding)}</div>
        </section>
      ) : (
        <div className="mt-6">
          <Callout tone="good">
            <strong>No error-level or likely finding on this payslip.</strong> That does not mean every deduction is lawful in
            every establishment; the items marked “needs confirmation” below are the remaining checks.
          </Callout>
        </div>
      )}

      {confirm.length > 0 ? (
        <section className="mt-7">
          <SectionTitle kicker="Needs your confirmation" title="Grey areas, not accusations">
            Pagar does not turn a missing fact into a rupee claim. These items need one more document or a payroll answer.
          </SectionTitle>
          <div className="space-y-3">{confirm.map(compactFinding)}</div>
        </section>
      ) : null}

      {checked.length > 0 ? (
        <details className="mt-7 panel p-4 sm:p-5">
          <summary className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Eyebrow>Checked</Eyebrow>
              <h2 className="display mt-1 text-2xl">What already looks right</h2>
            </div>
            <span className="chip chip-muted">{checked.length} items</span>
          </summary>
          <div className="mt-4 space-y-3">{checked.map(compactFinding)}</div>
        </details>
      ) : null}

      <div className="mt-7">
        <ActionPackPanel
          kind="payslip"
          findings={audit.findings}
          employerName={audit.employerName}
          build={(ids) =>
            buildPayslipActionPack({
              employerName: audit.employerName,
              employeeName: audit.employeeName,
              month: audit.month,
              stateName: audit.stateName,
              audit,
              selectedFindingIds: ids,
            })
          }
        />
      </div>

      <section className="mt-7 panel p-4 sm:p-5 no-print">
        <SectionTitle kicker="How to read this" title="The limits, stated plainly" />
        <div className="grid gap-3 text-sm leading-6 text-muted sm:grid-cols-2">
          <p>
            “Clear” means a statutory arithmetic mismatch Pagar can show from the payslip itself. “Likely” means the rule is
            high-confidence but its application to PF/gratuity is new or facts are missing. “Needs confirmation” carries no
            rupee claim.
          </p>
          <p>
            Pagar is not legal, tax or investment advice. It does not file taxes, sync EPFO, access your bank, or send anything
            to your employer. Your document text stays in this browser tab and is cleared when you start over.
          </p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="chip chip-muted">No database</span>
          <span className="chip chip-muted">No document logs</span>
          <span className="chip chip-muted">PII redacted before text LLM</span>
          <span className="chip chip-muted">INR / Indian law only</span>
        </div>
      </section>
    </div>
  );
}
