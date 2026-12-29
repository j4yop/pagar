"use client";

import { useMemo, useState } from "react";
import type { ActionPack } from "@/lib/action-pack";
import type { Finding } from "@/lib/engine/types";
import { Callout, SeverityChip, SectionTitle } from "./ui";

function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary text-[0.8rem]"
      onClick={() => {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand("copy");
        } catch {
          // Clipboard API remains a best-effort fallback.
          void navigator.clipboard?.writeText(text).catch(() => undefined);
        }
        area.remove();
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
    >
      {copied ? "Copied" : label}
    </button>
  );
}

export function ActionPackPanel({
  kind,
  findings,
  build,
  employerName,
}: {
  kind: "payslip" | "offer";
  findings: Finding[];
  build: (selectedIds: string[]) => ActionPack | null;
  employerName?: string;
}) {
  const eligible = useMemo(
    () =>
      findings.filter(
        (f) =>
          (f.kind === "clause" && f.riskLevel !== "low") ||
          f.severity === "error" ||
          f.severity === "likely" ||
          (kind === "offer" && (f.id === "wage50" || f.id === "employer_cost")),
      ),
    [findings, kind],
  );
  const defaultIds = eligible
    .filter(
      (f) =>
        f.severity === "error" ||
        f.severity === "likely" ||
        (f.kind === "clause" && f.riskLevel !== "low"),
    )
    .slice(0, 5)
    .map((f) => f.id);
  const [selected, setSelected] = useState<string[]>(defaultIds);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const pack = selected.length > 0 ? build(selected) : null;

  if (eligible.length === 0) return null;

  const toggle = (id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  };

  return (
    <section className="panel p-4 sm:p-6" id="action-pack">
      <SectionTitle kicker="F10 · HR action pack" title="Turn the findings into a written query">
        Pick what you want to raise. Pagar writes the email, follow-up and evidence list from the audit only. Nothing is sent
        automatically.
      </SectionTitle>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <div className="space-y-2">
            {eligible.map((finding) => (
              <label
                key={finding.id}
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-white/45 p-3 transition-colors hover:bg-paper-deep/50"
              >
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4"
                  checked={selected.includes(finding.id)}
                  onChange={() => toggle(finding.id)}
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <SeverityChip severity={finding.severity} />
                    <span className="text-[0.82rem] font-bold text-ink">{finding.title}</span>
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted">{finding.result}</span>
                </span>
              </label>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary text-[0.78rem]" onClick={() => setSelected(eligible.map((f) => f.id))}>
              Select all
            </button>
            <button type="button" className="btn btn-ghost text-[0.78rem]" onClick={() => setSelected([])}>
              Clear selection
            </button>
          </div>

          <Callout tone="muted" className="mt-4 text-[0.8rem]">
            Do not include PAN, Aadhaar, UAN, bank account or salary figures you do not want to share. Replace{" "}
            <span className="font-mono">[Name]</span> and <span className="font-mono">[Employee ID]</span> before sending.
          </Callout>
        </div>

        <div className="min-w-0">
          {pack ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-line bg-paper-deep/35">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span className="smallcaps text-[0.62rem] text-muted">Subject</span>
                    <p className="truncate text-sm font-semibold text-ink">{pack.subject}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <CopyButton text={`${pack.subject}\n\n${pack.body}`} label="Copy email" />
                    <button
                      type="button"
                      className="btn btn-secondary text-[0.8rem]"
                      onClick={() => downloadText(`pagar-${kind}-email.txt`, `${pack.subject}\n\n${pack.body}\n\n---\n\n${pack.followUpSubject}\n\n${pack.followUpBody}\n\n---\n\nEvidence checklist\n${pack.evidenceChecklist.map((x) => `- ${x}`).join("\n")}`)}
                    >
                      Download .txt
                    </button>
                  </div>
                </div>
                <pre className="max-h-[22rem] overflow-auto whitespace-pre-wrap px-3.5 py-3 text-[0.78rem] leading-6 text-[#3d3328]">
                  {pack.body}
                </pre>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  className="btn btn-primary text-[0.8rem]"
                  href={`mailto:?subject=${encodeURIComponent(pack.subject)}&body=${encodeURIComponent(pack.body)}`}
                >
                  Open in email app
                </a>
                <button type="button" className="btn btn-ghost text-[0.8rem]" onClick={() => setShowFollowUp((v) => !v)}>
                  {showFollowUp ? "Hide follow-up" : "Show follow-up email"}
                </button>
              </div>

              {showFollowUp ? (
                <div className="rounded-lg border border-line bg-white/50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{pack.followUpSubject}</p>
                    <CopyButton text={`${pack.followUpSubject}\n\n${pack.followUpBody}`} label="Copy follow-up" />
                  </div>
                  <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap text-[0.78rem] leading-6 text-[#3d3328]">
                    {pack.followUpBody}
                  </pre>
                </div>
              ) : null}

              <details className="rounded-lg border border-line bg-white/45 p-3.5">
                <summary className="text-sm font-bold text-accent-deep">Evidence checklist before you send</summary>
                <ul className="mt-2 space-y-1 text-[0.8rem] leading-5 text-muted">
                  {pack.evidenceChecklist.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden>☐</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          ) : (
            <div className="flex min-h-52 items-center justify-center rounded-lg border border-dashed border-line p-6 text-center text-sm leading-6 text-muted">
              Select at least one finding to generate the email
              {employerName ? ` for ${employerName}` : ""}.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
