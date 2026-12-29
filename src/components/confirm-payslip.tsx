"use client";

import { useMemo, useState } from "react";
import { auditPayslip } from "@/lib/engine/payslip-audit";
import { checkJurisdiction } from "@/lib/engine/jurisdiction";
import type { Gender, PayslipAudit, PayslipInput } from "@/lib/engine/types";
import { formatINR, parseINR } from "@/lib/format";
import type { PayslipExtraction } from "@/lib/extract/payslip";
import { getStateName, isIndianStateCode, STATE_OPTIONS, type StateSelection } from "@/lib/rules/states";
import { Callout, ErrorNotice, Eyebrow, MoneyInput, SectionTitle, TextField, Toggle, cn } from "./ui";

type Row = { id: string; label: string; amount: string };

let rowCounter = 0;
function rowId(): string {
  rowCounter += 1;
  return `row-${rowCounter}`;
}

function toPaise(value: string): number | null {
  if (!value.trim()) return null;
  try {
    return parseINR(value);
  } catch {
    return null;
  }
}

function toInput(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return "";
  return (paise / 100).toFixed(2).replace(/\.00$/, "");
}

function rowsFrom(items: { label: string; amountPaise: number }[]): Row[] {
  return items.map((item) => ({ id: rowId(), label: item.label, amount: toInput(item.amountPaise) }));
}

function sumRows(rows: Row[]): number {
  return rows.reduce((sum, row) => sum + (toPaise(row.amount) ?? 0), 0);
}

export function ConfirmPayslip({
  initial,
  source,
  warnings,
  onBack,
  onSubmit,
}: {
  initial: PayslipExtraction;
  source: string;
  warnings: string[];
  onBack: () => void;
  onSubmit: (audit: PayslipAudit) => void;
}) {
  const [month, setMonth] = useState(initial.month ?? "");
  const [state, setState] = useState<StateSelection>(
    initial.state && isIndianStateCode(initial.state) ? initial.state : "OTHER",
  );
  const [employerName, setEmployerName] = useState(initial.employerName ?? "");
  const [employeeName, setEmployeeName] = useState(initial.employeeName ?? "");
  const [earnings, setEarnings] = useState<Row[]>(
    initial.earnings.length > 0 ? rowsFrom(initial.earnings) : [{ id: rowId(), label: "Basic Salary", amount: "" }],
  );
  const [pfEmployee, setPfEmployee] = useState(toInput(initial.pfEmployeePaise));
  const [pfEmployer, setPfEmployer] = useState(toInput(initial.pfEmployerPaise));
  const [esiEmployee, setEsiEmployee] = useState(toInput(initial.esiEmployeePaise));
  const [esiEmployer, setEsiEmployer] = useState(toInput(initial.esiEmployerPaise));
  const [pt, setPt] = useState(toInput(initial.ptPaise));
  const [tds, setTds] = useState(toInput(initial.tdsPaise));
  const [gratuityDeducted, setGratuityDeducted] = useState(toInput(initial.gratuityDeductedPaise));
  const [otherDeductions, setOtherDeductions] = useState<Row[]>(rowsFrom(initial.otherDeductions));
  const [netPaid, setNetPaid] = useState(toInput(initial.netPaidPaise));
  const [pfApplicable, setPfApplicable] = useState<boolean | undefined>(
    initial.pfEmployeePaise > 0 ? true : undefined,
  );
  const [pfBasis, setPfBasis] = useState<"unknown" | "ceiling" | "actual">("unknown");
  const [gender, setGender] = useState<Gender | "">("");
  const [disability, setDisability] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWarnings, setShowWarnings] = useState(false);

  const live = useMemo(() => {
    const gross = sumRows(earnings);
    const deductions =
      (toPaise(pfEmployee) ?? 0) +
      (toPaise(esiEmployee) ?? 0) +
      (toPaise(pt) ?? 0) +
      (toPaise(tds) ?? 0) +
      (toPaise(gratuityDeducted) ?? 0) +
      sumRows(otherDeductions);
    return { gross, deductions, net: gross - deductions };
  }, [earnings, pfEmployee, esiEmployee, pt, tds, gratuityDeducted, otherDeductions]);

  const updateRow = (setter: typeof setEarnings, id: string, patch: Partial<Row>) => {
    setter((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const submit = () => {
    setError(null);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      setError("Choose the payslip month in YYYY-MM format.");
      return;
    }
    const earningsParsed = earnings
      .filter((row) => row.label.trim() !== "" && row.amount.trim() !== "")
      .map((row) => ({ label: row.label.trim(), amountPaise: toPaise(row.amount) }));
    if (earningsParsed.length === 0 || earningsParsed.some((row) => row.amountPaise === null || row.amountPaise <= 0)) {
      setError("Add at least one earning with a valid rupee amount.");
      return;
    }
    const netPaise = toPaise(netPaid);
    if (netPaise === null || netPaise < 0) {
      setError("Enter the net amount actually credited to your bank account.");
      return;
    }
    const otherParsed = otherDeductions
      .filter((row) => row.label.trim() !== "" && row.amount.trim() !== "")
      .map((row) => ({ label: row.label.trim(), amountPaise: toPaise(row.amount) ?? 0 }));
    const jurisdiction = checkJurisdiction(
      `${employerName} ${getStateName(state)} INR`,
      { employerName, state, currency: "INR" },
    );
    if (!jurisdiction.allowed) {
      setError(jurisdiction.message ?? "Pagar only supports Indian payroll documents in INR.");
      return;
    }

    const input: PayslipInput = {
      month,
      state,
      employerName: employerName.trim() || undefined,
      employeeName: employeeName.trim() || undefined,
      gender: gender || undefined,
      disability,
      pfApplicable,
      pfActualBasis: pfBasis === "unknown" ? undefined : pfBasis === "actual",
      earnings: earningsParsed.map((row) => ({ label: row.label, amountPaise: row.amountPaise as number })),
      pfEmployeePaise: toPaise(pfEmployee) ?? 0,
      pfEmployerPaise: toPaise(pfEmployer) ?? 0,
      esiEmployeePaise: toPaise(esiEmployee) ?? 0,
      esiEmployerPaise: toPaise(esiEmployer) ?? 0,
      ptPaise: toPaise(pt) ?? 0,
      tdsPaise: toPaise(tds) ?? 0,
      gratuityShownAsDeductionPaise: toPaise(gratuityDeducted) ?? 0,
      otherDeductions: otherParsed,
      netPaidPaise: netPaise,
    };
    onSubmit(auditPayslip(input));
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>Step 2 of 3 · Confirm</Eyebrow>
          <h1 className="display mt-1 text-3xl sm:text-4xl">Check what Pagar read</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Every field below is editable. If a value was not found, it is marked <strong>confirm this</strong> — Pagar never
            silently fills a guess.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip chip-accent">{source}</span>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            Start over
          </button>
        </div>
      </div>

      {warnings.length > 0 ? (
        <div className="mb-4 rounded-lg border border-[#e2c894] bg-amber-wash px-4 py-3 text-sm text-[#5f410d]">
          <button type="button" className="flex w-full items-center justify-between gap-3 text-left font-semibold" onClick={() => setShowWarnings((v) => !v)}>
            <span>{warnings.length} extraction note{warnings.length === 1 ? "" : "s"} — review before checking</span>
            <span aria-hidden>{showWarnings ? "−" : "+"}</span>
          </button>
          {showWarnings ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.82rem] leading-5">
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div className="mb-4">
          <ErrorNotice title="Please fix this before continuing">{error}</ErrorNotice>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          <div className="panel p-4 sm:p-5">
            <SectionTitle kicker="Payslip identity" title="Month, employer and state" />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block" htmlFor="pay-month">
                <span className="mb-1 flex items-center gap-1.5 text-[0.82rem] font-semibold">
                  Pay month
                  {!initial.month ? <span className="chip chip-likely">confirm this</span> : null}
                </span>
                <input id="pay-month" type="month" min="2000-01" max="2100-12" className="field" value={month} onChange={(e) => setMonth(e.target.value)} />
              </label>
              <label className="block" htmlFor="pay-state">
                <span className="mb-1 flex items-center gap-1.5 text-[0.82rem] font-semibold">
                  State / UT of employment
                  {!initial.state ? <span className="chip chip-likely">confirm this</span> : null}
                </span>
                <select id="pay-state" className="field" value={state} onChange={(e) => setState(e.target.value as StateSelection)}>
                  {STATE_OPTIONS.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
              <TextField id="employer" label="Employer (optional)" value={employerName} onChange={setEmployerName} confidence={initial.confidence.employerName} />
              <TextField id="employee" label="Employee name (optional)" value={employeeName} onChange={setEmployeeName} confidence={initial.confidence.employeeName} hint="Used only for the HR email placeholder; never sent to an LLM." />
            </div>
          </div>

          <div className="panel p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <SectionTitle kicker="Earnings" title="Salary components" />
              <span className="mono text-sm font-bold text-ink">Gross {formatINR(live.gross)}</span>
            </div>
            <div className="space-y-2.5">
              {earnings.map((row, index) => (
                <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_8.5rem_2rem] items-end gap-2">
                  <label className="block" htmlFor={`${row.id}-label`}>
                    <span className="mb-1 block text-xs font-semibold text-muted">{index === 0 ? "Component" : " "}</span>
                    <input
                      id={`${row.id}-label`}
                      className="field"
                      value={row.label}
                      onChange={(e) => updateRow(setEarnings, row.id, { label: e.target.value })}
                      placeholder="e.g. Basic Salary"
                    />
                  </label>
                  <label className="block" htmlFor={`${row.id}-amount`}>
                    <span className="mb-1 block text-xs font-semibold text-muted">Monthly ₹</span>
                    <input
                      id={`${row.id}-amount`}
                      className="field field-money"
                      inputMode="decimal"
                      value={row.amount}
                      onChange={(e) => updateRow(setEarnings, row.id, { amount: e.target.value })}
                      placeholder="0"
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove ${row.label || "earning"}`}
                    className="btn btn-ghost mb-0.5 h-9 w-8 p-0 text-lg"
                    onClick={() => setEarnings((rows) => (rows.length > 1 ? rows.filter((x) => x.id !== row.id) : rows))}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-secondary mt-3 text-[0.8rem]" onClick={() => setEarnings((rows) => [...rows, { id: rowId(), label: "", amount: "" }])}>
              + Add earning
            </button>
          </div>

          <div className="panel p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <SectionTitle kicker="Deductions" title="What was taken out" />
              <span className="mono text-sm font-bold text-ink">Deductions {formatINR(live.deductions)}</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyInput id="pf-employee" label="PF — employee" value={pfEmployee} onChange={setPfEmployee} confidence={initial.confidence.pfEmployeePaise} hint="Enter 0 if PF was not deducted." />
              <MoneyInput id="pf-employer" label="PF — employer (not deducted)" value={pfEmployer} onChange={setPfEmployer} confidence={initial.confidence.pfEmployerPaise} hint="Shown for the audit; never subtracted from net pay." />
              <MoneyInput id="esi-employee" label="ESI — employee" value={esiEmployee} onChange={setEsiEmployee} confidence={initial.confidence.esiEmployeePaise} />
              <MoneyInput id="esi-employer" label="ESI — employer (not deducted)" value={esiEmployer} onChange={setEsiEmployer} confidence={initial.confidence.esiEmployerPaise} />
              <MoneyInput id="pt" label="Professional tax" value={pt} onChange={setPt} confidence={initial.confidence.ptPaise} />
              <MoneyInput id="tds" label="Income tax / TDS" value={tds} onChange={setTds} confidence={initial.confidence.tdsPaise} />
              <MoneyInput id="gratuity-ded" label="Gratuity deducted (if any)" value={gratuityDeducted} onChange={setGratuityDeducted} hint="Most payslips do not deduct gratuity; leave 0." />
              <MoneyInput id="net-paid" label="Net paid to bank" value={netPaid} onChange={setNetPaid} confidence={initial.confidence.netPaidPaise} hint="Check your bank credit, not the payslip total." />
            </div>

            <div className="mt-4">
              <p className="mb-1.5 text-[0.82rem] font-semibold">Other deductions</p>
              {otherDeductions.length === 0 ? <p className="text-xs text-muted">None found. Add any canteen, transport, loan or recovery line.</p> : null}
              <div className="space-y-2">
                {otherDeductions.map((row) => (
                  <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_8.5rem_2rem] items-center gap-2">
                    <input
                      aria-label="Other deduction label"
                      className="field"
                      value={row.label}
                      onChange={(e) => updateRow(setOtherDeductions, row.id, { label: e.target.value })}
                      placeholder="Label"
                    />
                    <input
                      aria-label="Other deduction amount"
                      className="field field-money"
                      inputMode="decimal"
                      value={row.amount}
                      onChange={(e) => updateRow(setOtherDeductions, row.id, { amount: e.target.value })}
                      placeholder="₹"
                    />
                    <button type="button" aria-label="Remove deduction" className="btn btn-ghost h-9 w-8 p-0 text-lg" onClick={() => setOtherDeductions((rows) => rows.filter((x) => x.id !== row.id))}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-secondary mt-2 text-[0.8rem]" onClick={() => setOtherDeductions((rows) => [...rows, { id: rowId(), label: "", amount: "" }])}>
                + Add deduction
              </button>
            </div>
          </div>

          <div className="panel p-4 sm:p-5">
            <SectionTitle kicker="Applicability" title="PF, ESI and PT context" />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="block rounded-lg border border-line bg-white/50 p-3 text-sm" htmlFor="pf-applicable">
                <span className="mb-1 block font-semibold">PF coverage</span>
                <select
                  id="pf-applicable"
                  className="field"
                  value={pfApplicable === undefined ? "unknown" : pfApplicable ? "yes" : "no"}
                  onChange={(event) =>
                    setPfApplicable(event.target.value === "unknown" ? undefined : event.target.value === "yes")
                  }
                >
                  <option value="unknown">Not sure — let Pagar assess</option>
                  <option value="yes">PF applies to this employment</option>
                  <option value="no">PF does not apply (excluded / uncovered)</option>
                </select>
                <span className="mt-1 block text-xs leading-5 text-muted">
                  Leave “not sure” unless the payslip or policy is clear. Pagar then asks for confirmation instead of inventing a missing deduction.
                </span>
              </label>
              <label className="block rounded-lg border border-line bg-white/50 p-3 text-sm" htmlFor="pf-basis">
                <span className="mb-1 block font-semibold">PF contribution basis</span>
                <select id="pf-basis" className="field" value={pfBasis} onChange={(e) => setPfBasis(e.target.value as "unknown" | "ceiling" | "actual")}>
                  <option value="unknown">Not sure — show the statutory range</option>
                  <option value="ceiling">Capped at the ₹25,000 statutory ceiling</option>
                  <option value="actual">Actual Basic+DA above the ceiling</option>
                </select>
                <span className="mt-1 block text-xs leading-5 text-muted">
                  Choose “not sure” unless the payslip or policy states the basis. Pagar then shows both permissible PF amounts.
                </span>
              </label>
              <Toggle id="disability" checked={disability} onChange={setDisability} label="Person with disability (ESI ceiling ₹25,000)" />
              <label className="block rounded-lg border border-line bg-white/50 p-3 text-sm" htmlFor="gender">
                <span className="mb-1 block font-semibold">Gender (optional, for Maharashtra PT)</span>
                <select id="gender" className="field" value={gender} onChange={(e) => setGender(e.target.value as Gender | "")}>
                  <option value="">Prefer not to say</option>
                  <option value="man">Man</option>
                  <option value="woman">Woman</option>
                  <option value="other">Other</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <div className="panel p-4 sm:p-5">
            <Eyebrow>Live check</Eyebrow>
            <h2 className="display mt-1 text-2xl">Your numbers</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3 border-b border-line/60 pb-2">
                <dt className="text-muted">Gross earnings</dt>
                <dd className="mono font-semibold">{formatINR(live.gross)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-line/60 pb-2">
                <dt className="text-muted">Deductions</dt>
                <dd className="mono font-semibold">{formatINR(live.deductions)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-line/60 pb-2">
                <dt className="text-muted">Computed net</dt>
                <dd className="mono font-semibold">{formatINR(live.net)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-semibold">Net paid</dt>
                <dd className="mono font-bold">{toPaise(netPaid) !== null ? formatINR(toPaise(netPaid) as number) : "—"}</dd>
              </div>
            </dl>
            <button type="button" className={cn("btn btn-accent mt-4 w-full")} onClick={submit}>
              Check my payslip →
            </button>
            <Callout tone="muted" className="mt-3 text-[0.78rem]">
              Runs the same deterministic engine as every report. No document is stored, logged or sent to a text model.
            </Callout>
          </div>
        </aside>
      </div>
    </section>
  );
}
