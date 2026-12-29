"use client";

import { formatINR, formatINRRange } from "@/lib/format";
import type { Finding } from "@/lib/engine/types";
import { SeverityChip } from "./ui";

function displayInputValue(key: string, value: string | number | boolean | null): string {
  if (value === null) return "—";
  if (typeof value === "number" && /paise/i.test(key)) return formatINR(value);
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "number") return String(value);
  return value;
}

function inputLabel(key: string): string {
  return key
    .replace(/Paise$/, "")
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

export function FindingCard({ finding }: { finding: Finding }) {
  const amount =
    finding.amountPaise !== undefined
      ? finding.amountMaxPaise !== undefined
        ? formatINRRange(finding.amountPaise, finding.amountMaxPaise)
        : formatINR(finding.amountPaise)
      : null;
  const amountSuffix = finding.amountPaise !== undefined ? (finding.amountIsAnnual ? "per year" : "this month") : null;
  const inputs = Object.entries(finding.inputs ?? {}).filter(([, value]) => value !== null && value !== undefined);

  return (
    <article className="panel overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <SeverityChip severity={finding.severity} />
            <span className="chip chip-muted">{finding.kind.replaceAll("_", " ")}</span>
            {finding.riskLevel ? <span className="chip chip-accent">{finding.riskLevel} risk</span> : null}
          </div>
          <h3 className="text-[1.02rem] font-bold leading-6 text-ink">{finding.title}</h3>
          <p className="mt-1 text-sm leading-6 text-muted">{finding.result}</p>
        </div>
        {amount ? (
          <div className="shrink-0 text-right">
            <div className="mono text-xl font-bold tracking-tight text-ink">{amount}</div>
            <div className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-muted">{amountSuffix}</div>
          </div>
        ) : null}
      </div>

      <div className="px-4 py-4 text-sm leading-6 text-ink sm:px-5">
        <p>{finding.explanation}</p>

        {finding.quote ? (
          <blockquote className="mt-3 border-l-2 border-accent/60 bg-paper-deep/45 px-3.5 py-2.5 font-serif text-[0.98rem] italic leading-7 text-[#43372a]">
            “{finding.quote}”
          </blockquote>
        ) : null}

        {finding.questionForHr ? (
          <div className="mt-3 rounded-lg border border-line bg-paper-deep/40 px-3.5 py-2.5">
            <span className="smallcaps text-[0.65rem] text-muted">Ask HR</span>
            <p className="mt-0.5 font-semibold text-ink">{finding.questionForHr}</p>
          </div>
        ) : null}

        <details className="group mt-3 border-t border-line/70 pt-3">
          <summary className="flex items-center gap-2 text-[0.8rem] font-bold text-accent-deep">
            <span className="chevron text-[0.65rem]">▶</span>
            Show the math and rule source
          </summary>
          <div className="mt-3 space-y-3 text-[0.82rem] leading-6">
            <div>
              <span className="font-semibold text-ink">Formula</span>
              <p className="mt-0.5 text-muted">{finding.formula}</p>
            </div>
            {finding.math.length > 0 ? (
              <div>
                <span className="font-semibold text-ink">Working</span>
                <ul className="mt-1 space-y-0.5 font-mono text-[0.78rem] leading-5 text-[#43372a]">
                  {finding.math.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {inputs.length > 0 ? (
              <div>
                <span className="font-semibold text-ink">Inputs</span>
                <dl className="mt-1 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                  {inputs.map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-3 border-b border-line/40 py-0.5">
                      <dt className="text-muted">{inputLabel(key)}</dt>
                      <dd className="text-right font-medium text-ink">{displayInputValue(key, value)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] text-muted">
              <span className="font-mono">Rule {finding.ruleId}</span>
              <span>Effective {finding.effectiveFrom}</span>
              <span>Confidence: {finding.confidence}</span>
              <a className="link" href={finding.sourceUrl} target="_blank" rel="noreferrer">
                Source
              </a>
            </div>
            {finding.caveat ? <p className="text-[0.78rem] leading-5 text-muted">{finding.caveat}</p> : null}
          </div>
        </details>
      </div>
    </article>
  );
}
