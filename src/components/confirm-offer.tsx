"use client";

import { useMemo, useState } from "react";
import { clausesFromOffer, evaluateClauses, type ClauseRecord } from "@/lib/engine/clauses";
import { checkJurisdiction } from "@/lib/engine/jurisdiction";
import { decodeOffer } from "@/lib/engine/offer-decode";
import type { Gender, OfferDecode, OfferInput } from "@/lib/engine/types";
import { formatINR, parseINR } from "@/lib/format";
import type { OfferExtraction } from "@/lib/extract/offer";
import { getStateName, isIndianStateCode, STATE_OPTIONS, type StateSelection } from "@/lib/rules/states";
import { Callout, ErrorNotice, Eyebrow, MoneyInput, SectionTitle, TextField, Toggle } from "./ui";

type Row = { id: string; label: string; amount: string };
let rowCounter = 0;
function rowId(): string {
  rowCounter += 1;
  return `offer-row-${rowCounter}`;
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

function toNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function rowsFrom(items: { label: string; amountPaise: number }[]): Row[] {
  return items.map((item) => ({ id: rowId(), label: item.label, amount: toInput(item.amountPaise) }));
}

export function ConfirmOffer({
  initial,
  clauseRecords,
  clauseSource,
  text,
  source,
  warnings,
  onBack,
  onSubmit,
}: {
  initial: OfferExtraction;
  clauseRecords: ClauseRecord[];
  clauseSource: "regex" | "hybrid";
  text: string;
  source: string;
  warnings: string[];
  onBack: () => void;
  onSubmit: (decode: OfferDecode) => void;
}) {
  const clause = useMemo(() => new Map(clauseRecords.map((record) => [record.type, record])), [clauseRecords]);
  const notice = clause.get("notice")?.fields ?? {};
  const probation = clause.get("probation")?.fields ?? {};
  const bond = clause.get("bond")?.fields ?? {};
  const clawback = clause.get("clawback")?.fields ?? {};
  const nonCompete = clause.get("non_compete")?.fields ?? {};
  const variable = clause.get("variable")?.fields ?? {};
  const relocation = clause.get("relocation")?.fields ?? {};
  const esop = clause.get("esop")?.fields ?? {};
  const bgv = clause.get("bgv")?.fields ?? {};

  const [employerName, setEmployerName] = useState(initial.employerName ?? "");
  const [employeeName, setEmployeeName] = useState(initial.employeeName ?? "");
  const [city, setCity] = useState(initial.city ?? "");
  const [state, setState] = useState<StateSelection>(
    initial.state && isIndianStateCode(initial.state) ? initial.state : "OTHER",
  );
  const [gender, setGender] = useState<Gender | "">("");
  const [annualCtc, setAnnualCtc] = useState(toInput(initial.annualCtcPaise));
  const [fixedAnnual, setFixedAnnual] = useState(toInput(initial.fixedAnnualPaise));
  const [variableAnnual, setVariableAnnual] = useState(toInput(initial.variableAnnualPaise));
  const [variablePercent, setVariablePercent] = useState(
    initial.variablePercentStatedBps ? String(initial.variablePercentStatedBps / 100) : "",
  );
  const [joiningBonus, setJoiningBonus] = useState(toInput(initial.joiningBonusPaise));
  const [employerPf, setEmployerPf] = useState(toInput(initial.employerPfAnnualPaise));
  const [gratuity, setGratuity] = useState(toInput(initial.gratuityAnnualPaise));
  const [monthlyBasic, setMonthlyBasic] = useState(toInput(initial.monthlyBasicPaise));
  const [monthlyHra, setMonthlyHra] = useState(toInput(initial.monthlyHraPaise));
  const [monthlySpecial, setMonthlySpecial] = useState(toInput(initial.monthlySpecialAllowancePaise));
  const [otherAllowances, setOtherAllowances] = useState<Row[]>(rowsFrom(initial.monthlyOtherAllowances));
  const [pfActualBasis, setPfActualBasis] = useState(initial.pfActualBasis === true);

  const [noticeDays, setNoticeDays] = useState(notice.noticeDays?.toString() ?? "");
  const [probationNoticeDays, setProbationNoticeDays] = useState(notice.probationNoticeDays?.toString() ?? "");
  const [buyoutUncapped, setBuyoutUncapped] = useState(notice.buyoutUncapped === true);
  const [probationMonths, setProbationMonths] = useState(probation.probationMonths?.toString() ?? "");
  const [probationOnce, setProbationOnce] = useState(probation.probationExtendableOnce === true);
  const [probationUnlimited, setProbationUnlimited] = useState(probation.probationExtensionUnlimited === true);
  const [bondAmount, setBondAmount] = useState(toInput(typeof bond.amountPaise === "number" ? bond.amountPaise : undefined));
  const [bondMonths, setBondMonths] = useState(typeof bond.months === "number" ? bond.months.toString() : "");
  const [trainingCost, setTrainingCost] = useState<"unknown" | "yes" | "no">(
    bond.trainingCostStated === true ? "yes" : bond.trainingCostStated === false ? "no" : "unknown",
  );
  const [trainingCostAmount, setTrainingCostAmount] = useState(
    toInput(typeof bond.trainingCostPaise === "number" ? bond.trainingCostPaise : undefined),
  );
  const [clawbackMonths, setClawbackMonths] = useState(typeof clawback.months === "number" ? clawback.months.toString() : "");
  const [clawbackType, setClawbackType] = useState<"" | "all_or_nothing" | "pro_rata">(
    clawback.clawbackType === "all_or_nothing" || clawback.clawbackType === "pro_rata" ? clawback.clawbackType : "",
  );
  const [clawbackOnEmployer, setClawbackOnEmployer] = useState(clawback.clawbackOnEmployerTermination === true);
  const [nonCompeteMonths, setNonCompeteMonths] = useState(
    typeof nonCompete.months === "number" ? nonCompete.months.toString() : "",
  );
  const [postEmployment, setPostEmployment] = useState(nonCompete.postEmployment !== false);
  const [variableDiscretionary, setVariableDiscretionary] = useState(variable.variableDiscretionary === true);
  const [variableMinimum, setVariableMinimum] = useState(variable.variableMinimumGuaranteed === true);
  const [bgvRequired, setBgvRequired] = useState(clause.has("bgv"));
  const [bgvBroad, setBgvBroad] = useState(bgv.anyDiscrepancyTermination === true);
  const [relocationAmount, setRelocationAmount] = useState(
    toInput(typeof relocation.amountPaise === "number" ? relocation.amountPaise : undefined),
  );
  const [relocationMonths, setRelocationMonths] = useState(
    typeof relocation.months === "number" ? relocation.months.toString() : "",
  );
  const [relocationProRata, setRelocationProRata] = useState(relocation.proRata !== false);
  const [esopVesting, setEsopVesting] = useState(typeof esop.vestingMonths === "number" ? esop.vestingMonths.toString() : "");
  const [esopCliff, setEsopCliff] = useState(typeof esop.cliffMonths === "number" ? esop.cliffMonths.toString() : "");

  const [error, setError] = useState<string | null>(null);
  const [showWarnings, setShowWarnings] = useState(false);

  const live = useMemo(() => {
    const monthlyFixed =
      (toPaise(monthlyBasic) ?? 0) +
      (toPaise(monthlyHra) ?? 0) +
      (toPaise(monthlySpecial) ?? 0) +
      otherAllowances.reduce((sum, row) => sum + (toPaise(row.amount) ?? 0), 0);
    const fixedPaise = toPaise(fixedAnnual) ?? 0;
    const mismatch = fixedPaise > 0 && monthlyFixed > 0 ? fixedPaise - monthlyFixed * 12 : 0;
    return { monthlyFixed, mismatch };
  }, [monthlyBasic, monthlyHra, monthlySpecial, otherAllowances, fixedAnnual]);

  const updateAllowance = (id: string, patch: Partial<Row>) => {
    setOtherAllowances((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const submit = () => {
    setError(null);
    const ctcPaise = toPaise(annualCtc);
    const fixedPaise = toPaise(fixedAnnual);
    const basicPaise = toPaise(monthlyBasic);
    if (ctcPaise === null || ctcPaise <= 0) {
      setError("Enter the total annual CTC from the offer letter.");
      return;
    }
    if (fixedPaise === null || fixedPaise <= 0) {
      setError("Enter the annual fixed gross (fixed pay excluding variable and employer PF/gratuity).");
      return;
    }
    if (basicPaise === null || basicPaise <= 0) {
      setError("Enter the monthly Basic salary from the break-up.");
      return;
    }
    const pctValue = variablePercent.trim() ? Number(variablePercent) : undefined;
    if (pctValue !== undefined && (!Number.isFinite(pctValue) || pctValue < 0 || pctValue > 100)) {
      setError("Enter the stated variable percentage as a number between 0 and 100, or leave it blank.");
      return;
    }
    const jurisdiction = checkJurisdiction(
      `${employerName} ${city} ${getStateName(state)} INR CTC`,
      { employerName, city, state, currency: "INR" },
    );
    if (!jurisdiction.allowed) {
      setError(jurisdiction.message ?? "Pagar only supports Indian payroll documents in INR.");
      return;
    }

    const input: OfferInput = {
      employerName: employerName.trim() || undefined,
      employeeName: employeeName.trim() || undefined,
      city: city.trim() || undefined,
      state,
      gender: gender || undefined,
      annualCtcPaise: ctcPaise,
      fixedAnnualPaise: fixedPaise,
      variableAnnualPaise: toPaise(variableAnnual) ?? 0,
      variablePercentStatedBps: pctValue !== undefined ? Math.round(pctValue * 100) : undefined,
      joiningBonusPaise: toPaise(joiningBonus) ?? undefined,
      employerPfAnnualPaise: toPaise(employerPf) ?? undefined,
      gratuityAnnualPaise: toPaise(gratuity) ?? undefined,
      monthlyBasicPaise: basicPaise,
      monthlyHraPaise: toPaise(monthlyHra) ?? 0,
      monthlySpecialAllowancePaise: toPaise(monthlySpecial) ?? 0,
      monthlyOtherAllowances: otherAllowances
        .filter((row) => row.label.trim() && row.amount.trim())
        .map((row) => ({ label: row.label.trim(), amountPaise: toPaise(row.amount) ?? 0 })),
      pfActualBasis,
      noticeDays: toNumber(noticeDays),
      probationNoticeDays: toNumber(probationNoticeDays),
      buyoutUncapped,
      probationMonths: toNumber(probationMonths),
      probationExtendableOnce: probationOnce,
      probationExtensionUnlimited: probationUnlimited,
      bondAmountPaise: toPaise(bondAmount) ?? undefined,
      bondMonths: toNumber(bondMonths),
      bondTrainingCostStated: trainingCost === "unknown" ? undefined : trainingCost === "yes",
      bondTrainingCostPaise: trainingCost === "yes" ? toPaise(trainingCostAmount) ?? undefined : undefined,
      bondRecoveryBasis: "unknown",
      joiningBonusClawbackMonths: toNumber(clawbackMonths),
      joiningBonusClawbackType: clawbackType || undefined,
      joiningBonusClawbackOnEmployerTermination: clawbackOnEmployer,
      nonCompeteMonths: toNumber(nonCompeteMonths),
      nonCompetePostEmployment: nonCompeteMonths.trim() ? postEmployment : undefined,
      variableDiscretionary: variableDiscretionary || undefined,
      variableMinimumGuaranteed: variableMinimum || undefined,
      bgvRequired: bgvRequired || undefined,
      bgvAnyDiscrepancyTermination: bgvBroad || undefined,
      relocationAmountPaise: toPaise(relocationAmount) ?? undefined,
      relocationClawbackMonths: toNumber(relocationMonths),
      relocationProRata: relocationMonths.trim() ? relocationProRata : undefined,
      esopVestingMonths: toNumber(esopVesting),
      esopCliffMonths: toNumber(esopCliff),
      clausesPresent: true,
    };

    const quoteByType = new Map(clauseRecords.map((record) => [record.type, record.quote]));
    const records: ClauseRecord[] = clausesFromOffer(input).map((record) =>
      quoteByType.has(record.type) ? { ...record, quote: quoteByType.get(record.type) } : record,
    );
    for (const record of clauseRecords) {
      if (!records.some((existing) => existing.type === record.type)) records.push(record);
    }
    const findings = evaluateClauses(records, text || undefined);
    onSubmit(decodeOffer(input, findings));
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>Step 2 of 3 · Confirm</Eyebrow>
          <h1 className="display mt-1 text-3xl sm:text-4xl">Check the offer Pagar read</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            CTC is not your salary. Confirm the split, then Pagar shows real first-year cash at 0%, 50% and 100% variable —
            and the clauses worth questioning before you sign.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip chip-accent">{source}</span>
          <span className="chip chip-muted">Clauses: {clauseSource === "hybrid" ? "105B + rules" : "rules"}</span>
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
            <SectionTitle kicker="Offer identity" title="Who, where and how much" />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id="offer-employer" label="Employer" value={employerName} onChange={setEmployerName} confidence={initial.confidence.employerName} />
              <TextField id="offer-employee" label="Candidate name (optional)" value={employeeName} onChange={setEmployeeName} confidence={initial.confidence.employeeName} hint="Used for the email placeholder only." />
              <TextField id="offer-city" label="Work city (optional)" value={city} onChange={setCity} confidence={initial.confidence.city} />
              <label className="block" htmlFor="offer-state">
                <span className="mb-1 flex items-center gap-1.5 text-[0.82rem] font-semibold">
                  Work state / UT
                  {!initial.state ? <span className="chip chip-likely">confirm this</span> : null}
                </span>
                <select id="offer-state" className="field" value={state} onChange={(e) => setState(e.target.value as StateSelection)}>
                  {STATE_OPTIONS.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="panel p-4 sm:p-5">
            <SectionTitle kicker="Annual CTC" title="The headline number, unpacked" />
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyInput id="offer-ctc" label="Total annual CTC" value={annualCtc} onChange={setAnnualCtc} confidence={initial.confidence.annualCtcPaise} />
              <MoneyInput id="offer-fixed" label="Annual fixed gross" value={fixedAnnual} onChange={setFixedAnnual} confidence={initial.confidence.fixedAnnualPaise} hint="Fixed pay only, not variable or employer PF/gratuity." />
              <MoneyInput id="offer-variable" label="Annual variable pay" value={variableAnnual} onChange={setVariableAnnual} confidence={initial.confidence.variableAnnualPaise} />
              <label className="block" htmlFor="offer-variable-pct">
                <span className="mb-1 flex items-center gap-1.5 text-[0.82rem] font-semibold">
                  Stated variable % of CTC
                  {initial.variablePercentStatedBps ? null : <span className="chip chip-likely">confirm this</span>}
                </span>
                <span className="relative block">
                  <input id="offer-variable-pct" className="field field-money pr-7" inputMode="decimal" value={variablePercent} onChange={(e) => setVariablePercent(e.target.value)} placeholder="e.g. 16.4" />
                  <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">%</span>
                </span>
              </label>
              <MoneyInput id="offer-bonus" label="Joining bonus (one-time)" value={joiningBonus} onChange={setJoiningBonus} confidence={initial.confidence.joiningBonusPaise} />
              <MoneyInput id="offer-employer-pf" label="Employer PF (annual, inside CTC)" value={employerPf} onChange={setEmployerPf} confidence={initial.confidence.employerPfAnnualPaise} hint="Leave blank to compute from Basic at the statutory ceiling." />
              <MoneyInput id="offer-gratuity" label="Gratuity accrual (annual, inside CTC)" value={gratuity} onChange={setGratuity} confidence={initial.confidence.gratuityAnnualPaise} hint="Leave blank to compute 15/26 × Basic+DA." />
              <Toggle id="offer-pf-actual" checked={pfActualBasis} onChange={setPfActualBasis} label="PF on actual Basic+DA above the ceiling" hint="Off means the ₹25,000 statutory ceiling basis." />
            </div>
            <Callout tone="muted" className="mt-3 text-[0.8rem]">
              Employer PF and gratuity are employer cost inside CTC. They are not paid to your bank account each month.
            </Callout>
          </div>

          <div className="panel p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <SectionTitle kicker="Monthly fixed" title="What lands every month" />
              <span className="mono text-sm font-bold">Fixed / month {formatINR(live.monthlyFixed)}</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyInput id="offer-basic" label="Basic salary / month" value={monthlyBasic} onChange={setMonthlyBasic} confidence={initial.confidence.monthlyBasicPaise} />
              <MoneyInput id="offer-hra" label="HRA / month" value={monthlyHra} onChange={setMonthlyHra} confidence={initial.confidence.monthlyHraPaise} />
              <MoneyInput id="offer-special" label="Special allowance / month" value={monthlySpecial} onChange={setMonthlySpecial} confidence={initial.confidence.monthlySpecialAllowancePaise} />
              <div />
            </div>
            <div className="mt-3">
              <p className="mb-1.5 text-[0.82rem] font-semibold">Other monthly allowances</p>
              {otherAllowances.length === 0 ? <p className="text-xs text-muted">None found.</p> : null}
              <div className="space-y-2">
                {otherAllowances.map((row) => (
                  <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_8.5rem_2rem] items-center gap-2">
                    <input aria-label="Allowance label" className="field" value={row.label} onChange={(e) => updateAllowance(row.id, { label: e.target.value })} placeholder="Allowance" />
                    <input aria-label="Allowance amount" className="field field-money" inputMode="decimal" value={row.amount} onChange={(e) => updateAllowance(row.id, { amount: e.target.value })} placeholder="₹" />
                    <button type="button" aria-label="Remove allowance" className="btn btn-ghost h-9 w-8 p-0 text-lg" onClick={() => setOtherAllowances((rows) => rows.filter((x) => x.id !== row.id))}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-secondary mt-2 text-[0.8rem]" onClick={() => setOtherAllowances((rows) => [...rows, { id: rowId(), label: "", amount: "" }])}>
                + Add allowance
              </button>
            </div>
            {live.mismatch !== 0 && live.monthlyFixed > 0 && toPaise(fixedAnnual) !== null ? (
              <Callout tone="amber" className="mt-3 text-[0.8rem]">
                Monthly fixed components × 12 differ from annual fixed gross by {formatINR(Math.abs(live.mismatch))}. Check both
                figures before relying on the in-hand estimate.
              </Callout>
            ) : null}
          </div>

          <details className="panel p-4 sm:p-5" open>
            <summary className="flex flex-wrap items-center justify-between gap-2 text-left">
              <div>
                <Eyebrow>Clause terms</Eyebrow>
                <h2 className="display mt-1 text-2xl">What happens if you leave early</h2>
              </div>
              <span className="chip chip-muted">{clauseRecords.length} clause{clauseRecords.length === 1 ? "" : "s"} found</span>
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block" htmlFor="offer-notice">
                <span className="mb-1 block text-[0.82rem] font-semibold">Notice after confirmation (days)</span>
                <input id="offer-notice" className="field" inputMode="numeric" value={noticeDays} onChange={(e) => setNoticeDays(e.target.value)} placeholder="e.g. 90" />
              </label>
              <label className="block" htmlFor="offer-probation-notice">
                <span className="mb-1 block text-[0.82rem] font-semibold">Notice during probation (days)</span>
                <input id="offer-probation-notice" className="field" inputMode="numeric" value={probationNoticeDays} onChange={(e) => setProbationNoticeDays(e.target.value)} placeholder="e.g. 30" />
              </label>
              <Toggle id="offer-buyout" checked={buyoutUncapped} onChange={setBuyoutUncapped} label="Salary in lieu of notice is uncapped" hint="Tick if the offer lets the employer recover gross salary without a stated cap." />
              <label className="block" htmlFor="offer-probation-months">
                <span className="mb-1 block text-[0.82rem] font-semibold">Probation (months)</span>
                <input id="offer-probation-months" className="field" inputMode="numeric" value={probationMonths} onChange={(e) => setProbationMonths(e.target.value)} placeholder="e.g. 6" />
              </label>
              <Toggle id="offer-probation-once" checked={probationOnce} onChange={setProbationOnce} label="Probation extendable once" />
              <Toggle id="offer-probation-unlimited" checked={probationUnlimited} onChange={setProbationUnlimited} label="Probation extension has no stated limit" />
              <MoneyInput id="offer-bond" label="Service bond amount" value={bondAmount} onChange={setBondAmount} hint="Leave blank if there is no bond." />
              <label className="block" htmlFor="offer-bond-months">
                <span className="mb-1 block text-[0.82rem] font-semibold">Bond duration (months)</span>
                <input id="offer-bond-months" className="field" inputMode="numeric" value={bondMonths} onChange={(e) => setBondMonths(e.target.value)} placeholder="e.g. 24" />
              </label>
              <label className="block" htmlFor="offer-training">
                <span className="mb-1 block text-[0.82rem] font-semibold">Training cost stated?</span>
                <select id="offer-training" className="field" value={trainingCost} onChange={(e) => setTrainingCost(e.target.value as "unknown" | "yes" | "no")}>
                  <option value="unknown">Not stated / not sure</option>
                  <option value="yes">Yes, stated in the offer</option>
                  <option value="no">No training cost stated</option>
                </select>
              </label>
              <MoneyInput id="offer-training-cost" label="Stated training cost" value={trainingCostAmount} onChange={setTrainingCostAmount} hint="Only used when training cost is stated." />
              <label className="block" htmlFor="offer-clawback-months">
                <span className="mb-1 block text-[0.82rem] font-semibold">Joining-bonus clawback (months)</span>
                <input id="offer-clawback-months" className="field" inputMode="numeric" value={clawbackMonths} onChange={(e) => setClawbackMonths(e.target.value)} placeholder="e.g. 12" />
              </label>
              <label className="block" htmlFor="offer-clawback-type">
                <span className="mb-1 block text-[0.82rem] font-semibold">Clawback recovery</span>
                <select id="offer-clawback-type" className="field" value={clawbackType} onChange={(e) => setClawbackType(e.target.value as "" | "all_or_nothing" | "pro_rata")}>
                  <option value="">Not stated</option>
                  <option value="all_or_nothing">All-or-nothing</option>
                  <option value="pro_rata">Pro-rata</option>
                </select>
              </label>
              <Toggle id="offer-clawback-employer" checked={clawbackOnEmployer} onChange={setClawbackOnEmployer} label="Clawback applies even if the employer terminates without cause" />
              <label className="block" htmlFor="offer-noncompete">
                <span className="mb-1 block text-[0.82rem] font-semibold">Non-compete (months)</span>
                <input id="offer-noncompete" className="field" inputMode="numeric" value={nonCompeteMonths} onChange={(e) => setNonCompeteMonths(e.target.value)} placeholder="e.g. 12" />
              </label>
              <Toggle id="offer-post-employment" checked={postEmployment} onChange={setPostEmployment} label="Non-compete applies after employment ends" />
              <Toggle id="offer-variable-disc" checked={variableDiscretionary} onChange={setVariableDiscretionary} label="Variable pay is discretionary" />
              <Toggle id="offer-variable-min" checked={variableMinimum} onChange={setVariableMinimum} label="A minimum variable payout is guaranteed" />
              <Toggle id="offer-bgv" checked={bgvRequired} onChange={setBgvRequired} label="Background verification required" />
              <Toggle id="offer-bgv-broad" checked={bgvBroad} onChange={setBgvBroad} label="'Any discrepancy' can terminate the offer" />
              <MoneyInput id="offer-relocation" label="Relocation amount (if any)" value={relocationAmount} onChange={setRelocationAmount} />
              <label className="block" htmlFor="offer-relocation-months">
                <span className="mb-1 block text-[0.82rem] font-semibold">Relocation clawback (months)</span>
                <input id="offer-relocation-months" className="field" inputMode="numeric" value={relocationMonths} onChange={(e) => setRelocationMonths(e.target.value)} />
              </label>
              <Toggle id="offer-relocation-pro" checked={relocationProRata} onChange={setRelocationProRata} label="Relocation recovery is pro-rata" />
              <label className="block" htmlFor="offer-esop-vest">
                <span className="mb-1 block text-[0.82rem] font-semibold">ESOP vesting (months)</span>
                <input id="offer-esop-vest" className="field" inputMode="numeric" value={esopVesting} onChange={(e) => setEsopVesting(e.target.value)} />
              </label>
              <label className="block" htmlFor="offer-esop-cliff">
                <span className="mb-1 block text-[0.82rem] font-semibold">ESOP cliff (months)</span>
                <input id="offer-esop-cliff" className="field" inputMode="numeric" value={esopCliff} onChange={(e) => setEsopCliff(e.target.value)} />
              </label>
            </div>
            {clauseSource === "regex" ? (
              <Callout tone="muted" className="mt-3 text-[0.8rem]">
                Clause terms come from deterministic rules on the parsed text. Quotes are verified before they appear; missing
                terms stay blank instead of being guessed.
              </Callout>
            ) : null}
          </details>

          <div className="panel p-4 sm:p-5">
            <SectionTitle kicker="Professional tax" title="One optional detail" />
            <label className="block sm:max-w-sm" htmlFor="offer-gender">
              <span className="mb-1 block text-[0.82rem] font-semibold">Gender (for Maharashtra PT slabs)</span>
              <select id="offer-gender" className="field" value={gender} onChange={(e) => setGender(e.target.value as Gender | "")}>
                <option value="">Prefer not to say</option>
                <option value="man">Man</option>
                <option value="woman">Woman</option>
                <option value="other">Other</option>
              </select>
            </label>
          </div>
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <div className="panel p-4 sm:p-5">
            <Eyebrow>Live check</Eyebrow>
            <h2 className="display mt-1 text-2xl">CTC is not cash</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3 border-b border-line/60 pb-2">
                <dt className="text-muted">Fixed / month</dt>
                <dd className="mono font-semibold">{formatINR(live.monthlyFixed)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-line/60 pb-2">
                <dt className="text-muted">Variable / year</dt>
                <dd className="mono font-semibold">{toPaise(variableAnnual) !== null ? formatINR(toPaise(variableAnnual) as number) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Joining bonus</dt>
                <dd className="mono font-semibold">{toPaise(joiningBonus) !== null ? formatINR(toPaise(joiningBonus) as number) : "—"}</dd>
              </div>
            </dl>
            <button type="button" className="btn btn-accent mt-4 w-full" onClick={submit}>
              Decode this offer →
            </button>
            <Callout tone="muted" className="mt-3 text-[0.78rem]">
              TDS is a labelled sanity estimate, never tax advice. Clause findings are obligation risks, not enforceability
              verdicts.
            </Callout>
          </div>
        </aside>
      </div>
    </section>
  );
}
