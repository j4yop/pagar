"use client";

import { buildOfferActionPack } from "@/lib/action-pack";
import type { OfferDecode } from "@/lib/engine/types";
import { formatINR, formatPercentBps } from "@/lib/format";
import { ActionPackPanel } from "./action-pack";
import { FindingCard } from "./finding-card";
import { Callout, Eyebrow, SectionTitle } from "./ui";

function MoneyRow({
  label,
  value,
  detail,
  strong,
}: {
  label: string;
  value: string;
  detail?: string;
  strong?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-line/60 py-2 text-sm ${strong ? "font-bold" : ""}`}>
      <span className="text-ink">
        {label}
        {detail ? <span className="block text-xs font-normal leading-5 text-muted">{detail}</span> : null}
      </span>
      <span className="mono whitespace-nowrap font-semibold">{value}</span>
    </div>
  );
}

export function ReportOffer({
  offer,
  source,
  onBack,
  onStartOver,
  onVoice,
}: {
  offer: OfferDecode;
  source: string;
  onBack: () => void;
  onStartOver: () => void;
  onVoice: () => void;
}) {
  const scenarios = offer.firstYearScenarios;
  const at0 = scenarios.find((s) => s.variablePayoutBps === 0) ?? scenarios[0];
  const monthlyRunRate = Math.round((at0.estimatedBankInHandAnnualPaise - at0.joiningBonusPaise) / 12);
  const clauses = offer.findings.filter((f) => f.kind === "clause");
  const analysis = offer.findings.filter((f) => f.kind !== "clause");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 no-print">
        <div>
          <Eyebrow>Step 3 of 3 · Offer report</Eyebrow>
          <h1 className="display mt-1 text-3xl sm:text-4xl">What the offer actually pays</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {offer.employerName ?? "Offer"} · {offer.stateName} · <span className="chip chip-accent">{source}</span>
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
        <div className="rounded-xl border border-line bg-white/60 p-4">
          <span className="smallcaps text-[0.62rem] text-muted">Annual CTC</span>
          <p className="mono mt-1 text-2xl font-bold tracking-tight">{formatINR(offer.annualCtcPaise)}</p>
          <p className="mt-1 text-xs leading-5 text-muted">Not all of this is cash; employer PF and gratuity sit inside it.</p>
        </div>
        <div className="rounded-xl border border-line bg-white/60 p-4">
          <span className="smallcaps text-[0.62rem] text-muted">Fixed gross / month</span>
          <p className="mono mt-1 text-2xl font-bold tracking-tight">{formatINR(offer.fixedMonthly.totalPaise)}</p>
          <p className="mt-1 text-xs leading-5 text-muted">{formatPercentBps(offer.fixedMonthly.basicPlusDaPercentOfFixedBps)} is Basic+DA.</p>
        </div>
        <div className="rounded-xl border border-line bg-white/60 p-4">
          <span className="smallcaps text-[0.62rem] text-muted">Regular cash / month</span>
          <p className="mono mt-1 text-2xl font-bold tracking-tight">{formatINR(monthlyRunRate)}</p>
          <p className="mt-1 text-xs leading-5 text-muted">At 0% variable, excluding the one-time joining bonus. Year-one average is {formatINR(at0.estimatedBankInHandMonthlyPaise)}/mo.</p>
        </div>
        <div className="rounded-xl border border-[#e2c894] bg-amber-wash p-4">
          <span className="smallcaps text-[0.62rem] text-muted">Variable at risk / year</span>
          <p className="mono mt-1 text-2xl font-bold tracking-tight">{formatINR(offer.headlines.variableAtRiskAnnualPaise)}</p>
          <p className="mt-1 text-xs leading-5 text-muted">The part that can disappear from first-year cash.</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-paper-deep/45 px-4 py-3 text-sm no-print">
        <span className="font-semibold">What next:</span>
        <span>Use the 0% scenario for rent, EMI and savings decisions. Treat variable pay as upside, not salary.</span>
        <button type="button" className="btn btn-secondary ml-auto text-[0.78rem]" onClick={onVoice}>
          Ask Pagar about this offer →
        </button>
      </div>

      <section className="mt-7">
        <SectionTitle kicker="First-year cash" title="Variable at 0%, 50% and 100%">
          Bank in-hand after employee PF, professional tax and the labelled FY 2026-27 TDS sanity estimate. Joining bonus is
          assumed paid once in year one.
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-3">
          {scenarios.map((scenario) => (
            <div key={scenario.variablePayoutBps} className={`rounded-xl border p-4 ${scenario.variablePayoutBps === 0 ? "border-ink bg-ink text-paper" : "border-line bg-white/60"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`smallcaps text-[0.62rem] ${scenario.variablePayoutBps === 0 ? "text-paper/70" : "text-muted"}`}>
                  Variable at {scenario.variablePayoutPercent} · year-one avg
                </span>
                {scenario.variablePayoutBps === 0 ? <span className="chip chip-accent">plan on this</span> : null}
              </div>
              <p className="mono mt-2 text-2xl font-bold tracking-tight">{formatINR(scenario.estimatedBankInHandMonthlyPaise)}<span className={`text-sm font-medium ${scenario.variablePayoutBps === 0 ? "text-paper/70" : "text-muted"}`}>/mo</span></p>
              <p className={`mt-1 text-sm ${scenario.variablePayoutBps === 0 ? "text-paper/80" : "text-muted"}`}>
                {formatINR(scenario.estimatedBankInHandAnnualPaise)} in year one
              </p>
              <dl className={`mt-3 space-y-1 border-t pt-2 text-xs ${scenario.variablePayoutBps === 0 ? "border-paper/20 text-paper/80" : "border-line/60 text-muted"}`}>
                <div className="flex justify-between gap-2"><dt>Variable paid</dt><dd className="mono">{formatINR(scenario.variablePaidPaise)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Employee PF</dt><dd className="mono">{formatINR(scenario.employeePfAnnualPaise)}</dd></div>
                <div className="flex justify-between gap-2"><dt>Estimated TDS</dt><dd className="mono">{formatINR(scenario.estimatedTdsAnnualPaise)}</dd></div>
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs leading-5 text-muted">{at0.note}</p>
      </section>

      <div className="mt-7 grid gap-5 lg:grid-cols-2">
        <section className="panel p-4 sm:p-5">
          <SectionTitle kicker="CTC anatomy" title="Where the ₹ goes" />
          <div>
            <MoneyRow label="Annual fixed gross" value={formatINR(offer.components.fixedGrossAnnualPaise)} detail="Paid monthly" />
            <MoneyRow label="Variable pay" value={formatINR(offer.components.variableAnnualPaise)} detail={offer.components.variablePercentStatedBps !== null ? `Stated as ${formatPercentBps(offer.components.variablePercentStatedBps)} of CTC` : "No stated percentage"} />
            <MoneyRow label="Joining bonus" value={formatINR(offer.components.joiningBonusPaise)} detail="One-time, often clawback-bound" />
            <MoneyRow label="Employer PF" value={formatINR(offer.components.employerPfAnnualPaise)} detail="Employer cost, not monthly cash" />
            <MoneyRow label="Gratuity accrual" value={formatINR(offer.components.gratuityAnnualPaise)} detail="Employer cost after vesting" />
            <MoneyRow label="Computed CTC" value={formatINR(offer.components.computedCtcPaise)} strong />
            <MoneyRow label="Stated CTC" value={formatINR(offer.annualCtcPaise)} strong />
          </div>
          {!offer.components.ctcArithmeticOk ? (
            <Callout tone="amber" className="mt-3 text-[0.8rem]">
              Component total differs from stated CTC by {formatINR(Math.abs(offer.components.ctcGapPaise))}. Ask payroll for the
              missing component before accepting.
            </Callout>
          ) : (
            <Callout tone="good" className="mt-3 text-[0.8rem]">
              The listed components add up to the stated CTC within ₹10.
            </Callout>
          )}
        </section>

        <section className="panel p-4 sm:p-5">
          <SectionTitle kicker="Monthly fixed" title="Basic, HRA and the rest" />
          <div>
            <MoneyRow label="Basic salary" value={formatINR(offer.fixedMonthly.basicPaise)} detail={offer.fixedMonthly.daPaise > 0 ? `DA ${formatINR(offer.fixedMonthly.daPaise)}` : undefined} />
            {offer.fixedMonthly.retainingAllowancePaise > 0 ? <MoneyRow label="Retaining allowance" value={formatINR(offer.fixedMonthly.retainingAllowancePaise)} /> : null}
            <MoneyRow label="HRA" value={formatINR(offer.fixedMonthly.hraPaise)} />
            <MoneyRow label="Special allowance" value={formatINR(offer.fixedMonthly.specialAllowancePaise)} />
            {offer.fixedMonthly.otherAllowances.map((item) => (
              <MoneyRow key={item.label} label={item.label} value={formatINR(item.amountPaise)} />
            ))}
            <MoneyRow label="Total fixed / month" value={formatINR(offer.fixedMonthly.totalPaise)} strong />
          </div>
          <div className="mt-3 rounded-lg border border-line bg-paper-deep/40 p-3 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">Basic+DA share</span>
              <span className="mono font-bold">{formatPercentBps(offer.fixedMonthly.basicPlusDaPercentOfFixedBps)}</span>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted">
              A low Basic trims PF and gratuity today, but the 50% wage rule flags it as a retirement gap. See the wage-rule
              finding for the exact likely range.
            </p>
          </div>
          <Callout tone="muted" className="mt-3 text-[0.8rem]">
            Employer PF + gratuity inside CTC: {formatINR(offer.employerCostAnnual.totalPaise)} per year. This is employer cost,
            not money in your bank.
          </Callout>
        </section>
      </div>

      {analysis.length > 0 ? (
        <section className="mt-7">
          <SectionTitle kicker="Offer audit" title="Arithmetic, take-home and the 50% rule">
            TDS is a sanity estimate, not tax advice. Clause findings below are obligation risks, not enforceability verdicts.
          </SectionTitle>
          <div className="space-y-3">{analysis.map((finding) => <FindingCard key={finding.id} finding={finding} />)}</div>
        </section>
      ) : null}

      {clauses.length > 0 ? (
        <section className="mt-7">
          <SectionTitle kicker="Read before signing" title="Clause traps and the exact questions to ask">
            Quotes are verified against the offer text. Missing clauses are not invented; if a term is blank, ask for it in
            writing.
          </SectionTitle>
          <div className="space-y-3">{clauses.map((finding) => <FindingCard key={finding.id} finding={finding} />)}</div>
        </section>
      ) : null}

      <div className="mt-7">
        <ActionPackPanel
          kind="offer"
          findings={offer.findings}
          employerName={offer.employerName}
          build={(ids) =>
            buildOfferActionPack({
              employerName: offer.employerName,
              employeeName: offer.employeeName,
              decode: offer,
              selectedFindingIds: ids,
            })
          }
        />
      </div>

      <section className="mt-7 panel p-4 sm:p-5 no-print">
        <SectionTitle kicker="How to read this" title="The limits, stated plainly" />
        <p className="text-sm leading-6 text-muted">
          CTC includes employer costs and variable pay you may never receive. The 0% scenario is the number to use for a
          budget. Pagar is not legal, tax or investment advice, does not verify the employer, and never sends anything to
          anyone. Your document stays in this browser tab until you clear the session.
        </p>
      </section>
    </div>
  );
}
