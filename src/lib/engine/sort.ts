import type { Severity } from "../rules/rule-pack";
import type { Finding } from "./types";

const SEVERITY_ORDER: Record<Severity, number> = {
  error: 0,
  likely: 1,
  verify: 2,
  ok: 3,
  not_checked: 4,
};

/** Stable sort: error → likely → verify → ok → not_checked, preserving insertion order. */
export function sortFindings(findings: Finding[]): Finding[] {
  return findings
    .map((finding, index) => ({ finding, index }))
    .sort((a, b) => {
      const sev = SEVERITY_ORDER[a.finding.severity] - SEVERITY_ORDER[b.finding.severity];
      return sev !== 0 ? sev : a.index - b.index;
    })
    .map((x) => x.finding);
}
