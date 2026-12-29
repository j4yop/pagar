"use client";

import type { ReactNode } from "react";
import type { Confidence, Severity } from "@/lib/rules/rule-pack";

export function cn(...values: (string | false | null | undefined)[]): string {
  return values.filter(Boolean).join(" ");
}

const SEVERITY_LABEL: Record<Severity, string> = {
  error: "Clear error",
  likely: "Likely — verify",
  verify: "Needs confirmation",
  ok: "Checked",
  not_checked: "Not checked",
};

const SEVERITY_CLASS: Record<Severity, string> = {
  error: "chip chip-error",
  likely: "chip chip-likely",
  verify: "chip chip-verify",
  ok: "chip chip-ok",
  not_checked: "chip chip-muted",
};

export function SeverityChip({ severity }: { severity: Severity }) {
  return <span className={SEVERITY_CLASS[severity]}>{SEVERITY_LABEL[severity]}</span>;
}

export function ConfidenceBadge({ confidence }: { confidence: Confidence | undefined }) {
  if (!confidence) return null;
  const label = confidence === "high" ? "high confidence" : confidence === "medium" ? "medium confidence" : "confirm this";
  return <span className={cn("chip", confidence === "high" ? "chip-ok" : confidence === "medium" ? "chip-verify" : "chip-likely")}>{label}</span>;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("smallcaps text-accent-deep", className)}>{children}</p>;
}

export function SectionTitle({
  kicker,
  title,
  children,
  id,
}: {
  kicker?: string;
  title: string;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-4" id={id}>
      {kicker ? <Eyebrow className="mb-1.5">{kicker}</Eyebrow> : null}
      <h2 className="display text-2xl sm:text-[1.8rem]">{title}</h2>
      {children ? <div className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">{children}</div> : null}
    </div>
  );
}

export function MoneyInput({
  id,
  label,
  value,
  onChange,
  confidence,
  hint,
  placeholder = "0",
  disabled,
}: {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  confidence?: Confidence;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block" htmlFor={id}>
      <span className="mb-1 flex flex-wrap items-center gap-1.5 text-[0.82rem] font-semibold text-ink">
        {label}
        <ConfidenceBadge confidence={confidence} />
      </span>
      <span className="relative block">
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted">
          ₹
        </span>
        <input
          id={id}
          className="field field-money pl-8"
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
        />
      </span>
      {hint ? <span className="mt-1 block text-xs leading-5 text-muted">{hint}</span> : null}
    </label>
  );
}

export function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  hint,
  confidence,
  type = "text",
}: {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  confidence?: Confidence;
  type?: string;
}) {
  return (
    <label className="block" htmlFor={id}>
      <span className="mb-1 flex flex-wrap items-center gap-1.5 text-[0.82rem] font-semibold text-ink">
        {label}
        <ConfidenceBadge confidence={confidence} />
      </span>
      <input
        id={id}
        type={type}
        className="field"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
      {hint ? <span className="mt-1 block text-xs leading-5 text-muted">{hint}</span> : null}
    </label>
  );
}

export function Toggle({
  id,
  checked,
  onChange,
  label,
  hint,
}: {
  id: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label htmlFor={id} className="flex items-start gap-2.5 rounded-lg border border-line bg-white/50 p-3 text-sm">
      <input id={id} type="checkbox" className="mt-1 h-4 w-4" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        {hint ? <span className="mt-0.5 block text-xs leading-5 text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}

export function Callout({
  tone = "accent",
  children,
  className,
}: {
  tone?: "accent" | "good" | "amber" | "muted";
  children: ReactNode;
  className?: string;
}) {
  const toneClass =
    tone === "good"
      ? "border-[#b9cfbc] bg-good-wash text-[#244936]"
      : tone === "amber"
        ? "border-[#e2c894] bg-amber-wash text-[#5f410d]"
        : tone === "muted"
          ? "border-line bg-paper-deep/60 text-muted"
          : "border-[#e3bda6] bg-accent-wash text-accent-deep";
  return <div className={cn("rounded-lg border p-3 text-sm leading-6", toneClass, className)}>{children}</div>;
}

export function ErrorNotice({ title, children, onRetry }: { title: string; children: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-[#e6b8ad] bg-danger-wash p-4 text-sm leading-6 text-[#7d241a]">
      <p className="font-bold">{title}</p>
      <div className="mt-1">{children}</div>
      {onRetry ? (
        <button type="button" className="btn btn-secondary mt-3 border-[#e6b8ad] bg-white/50 text-[#7d241a]" onClick={onRetry}>
          Try another document
        </button>
      ) : null}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}
