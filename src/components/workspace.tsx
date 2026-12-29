"use client";

import { useEffect, useRef, useState } from "react";
import type { ClauseRecord } from "@/lib/engine/clauses";
import type { Finding, OfferDecode, PayslipAudit } from "@/lib/engine/types";
import type { OfferExtraction } from "@/lib/extract/offer";
import type { PayslipExtraction } from "@/lib/extract/payslip";
import { ConfirmOffer } from "./confirm-offer";
import { ConfirmPayslip } from "./confirm-payslip";
import { ReportOffer } from "./report-offer";
import { ReportPayslip } from "./report-payslip";
import { VoicePanel } from "./voice-panel";
import { Callout, Eyebrow, Spinner } from "./ui";

type Step = "landing" | "reading" | "confirm" | "report";
type Source = "document-ai" | "local-text" | "manual";
type DocType = "payslip" | "offer";

interface AppError {
  code: string;
  message: string;
}

const SOURCE_LABEL: Record<Source, string> = {
  "document-ai": "Sarvam Document AI",
  "local-text": "Local PDF text layer",
  manual: "Manual entry",
};

function emptyPayslip(): PayslipExtraction {
  return {
    month: null,
    monthRaw: null,
    state: null,
    stateRaw: null,
    employerName: null,
    employeeName: null,
    grossPaise: null,
    earnings: [],
    pfEmployeePaise: 0,
    pfEmployerPaise: 0,
    esiEmployeePaise: 0,
    esiEmployerPaise: 0,
    ptPaise: 0,
    tdsPaise: 0,
    gratuityDeductedPaise: 0,
    otherDeductions: [],
    netPaidPaise: null,
    confidence: {},
    warnings: [],
  };
}

function emptyOffer(): OfferExtraction {
  return {
    employerName: null,
    employeeName: null,
    city: null,
    state: null,
    stateRaw: null,
    annualCtcPaise: null,
    fixedAnnualPaise: null,
    variableAnnualPaise: null,
    variablePercentStatedBps: null,
    joiningBonusPaise: null,
    employerPfAnnualPaise: null,
    gratuityAnnualPaise: null,
    monthlyBasicPaise: null,
    monthlyHraPaise: null,
    monthlySpecialAllowancePaise: null,
    monthlyOtherAllowances: [],
    pfActualBasis: null,
    confidence: {},
    evidence: {},
    warnings: [],
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function stringField(data: Record<string, unknown>, key: string): string | undefined {
  const value = data[key];
  return typeof value === "string" ? value : undefined;
}

export function Workspace() {
  const [step, setStep] = useState<Step>("landing");
  const [docType, setDocType] = useState<DocType>("payslip");
  const [source, setSource] = useState<Source>("manual");
  const [documentText, setDocumentText] = useState("");
  const [payslipFields, setPayslipFields] = useState<PayslipExtraction | null>(null);
  const [offerFields, setOfferFields] = useState<OfferExtraction | null>(null);
  const [clauseRecords, setClauseRecords] = useState<ClauseRecord[]>([]);
  const [clauseSource, setClauseSource] = useState<"regex" | "hybrid">("regex");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [payslipAudit, setPayslipAudit] = useState<PayslipAudit | null>(null);
  const [offerDecode, setOfferDecode] = useState<OfferDecode | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [readingStage, setReadingStage] = useState(0);
  const [fileName, setFileName] = useState("");
  const [sessionId, setSessionId] = useState(0);
  const [busySample, setBusySample] = useState<string | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const uploadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (step !== "landing") window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const reset = () => {
    setStep("landing");
    setDocType("payslip");
    setSource("manual");
    setDocumentText("");
    setPayslipFields(null);
    setOfferFields(null);
    setClauseRecords([]);
    setClauseSource("regex");
    setWarnings([]);
    setPayslipAudit(null);
    setOfferDecode(null);
    setError(null);
    setFileName("");
    setReadingStage(0);
    setSessionId((id) => id + 1);
    setVoiceOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startManual = (type: DocType) => {
    setDocType(type);
    setSource("manual");
    setDocumentText("");
    setClauseRecords([]);
    setClauseSource("regex");
    setWarnings([]);
    setError(null);
    setSessionId((id) => id + 1);
    if (type === "payslip") {
      setPayslipFields(emptyPayslip());
      setOfferFields(null);
    } else {
      setOfferFields(emptyOffer());
      setPayslipFields(null);
    }
    setStep("confirm");
  };

  const interpret = async (
    text: string,
    hint: DocType | "auto",
    nextSource: Source,
    uploadWarnings: string[],
  ) => {
    setReadingStage(3);
    const response = await fetch("/api/doc/interpret", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, docType: hint }),
    });
    const data = await readJson(response);
    if (!response.ok) {
      throw {
        code: stringField(data, "code") ?? "INTERPRET_FAILED",
        message: stringField(data, "message") ?? "Pagar could not interpret this document.",
      } satisfies AppError;
    }
    if (data.ok !== true) {
      throw {
        code: stringField(data, "code") ?? "INTERPRET_FAILED",
        message: stringField(data, "message") ?? "Pagar could not interpret this document.",
      } satisfies AppError;
    }
    const detected = data.docType === "offer" ? "offer" : "payslip";
    setDocType(detected);
    setSource(nextSource);
    setDocumentText(typeof data.documentText === "string" ? data.documentText : text);
    setWarnings([...uploadWarnings, ...(Array.isArray(data.warnings) ? data.warnings.filter((x): x is string => typeof x === "string") : [])]);
    setClauseRecords(Array.isArray(data.clauseRecords) ? (data.clauseRecords as ClauseRecord[]) : []);
    setClauseSource(data.clauseSource === "hybrid" ? "hybrid" : "regex");
    if (detected === "payslip") {
      setPayslipFields(data.fields as PayslipExtraction);
      setOfferFields(null);
    } else {
      setOfferFields(data.fields as OfferExtraction);
      setPayslipFields(null);
    }
    setError(null);
    setSessionId((id) => id + 1);
    setStep("confirm");
  };

  const pollParseJob = async (jobId: string): Promise<{ text: string; warnings: string[] }> => {
    for (let attempt = 0; attempt < 70; attempt++) {
      const response = await fetch(`/api/doc/result?jobId=${encodeURIComponent(jobId)}`);
      const data = await readJson(response);
      if (response.status === 202) {
        await sleep(1400);
        continue;
      }
      if (!response.ok) {
        throw {
          code: stringField(data, "code") ?? "PARSE_FAILED",
          message: stringField(data, "message") ?? "Sarvam Document AI could not read this document.",
        } satisfies AppError;
      }
      if (typeof data.text !== "string" || data.text.trim() === "") {
        throw { code: "NO_TEXT", message: "No readable text was found. Try another PDF or enter the fields manually." } satisfies AppError;
      }
      return {
        text: data.text,
        warnings: Array.isArray(data.warnings) ? data.warnings.filter((x): x is string => typeof x === "string") : [],
      };
    }
    throw {
      code: "PARSE_TIMEOUT",
      message: "Document AI took too long. Try a smaller PDF or enter the fields manually.",
    } satisfies AppError;
  };

  const analyzeFile = async (file: File, hint: DocType) => {
    setStep("reading");
    setError(null);
    setReadingStage(0);
    setFileName(file.name);
    setBusySample(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/doc/submit", { method: "POST", body: form });
      const data = await readJson(response);
      if (!response.ok) {
        throw {
          code: stringField(data, "code") ?? "UPLOAD_FAILED",
          message: stringField(data, "message") ?? "Pagar could not accept this file.",
        } satisfies AppError;
      }
      if (data.mode === "local") {
        if (typeof data.text !== "string") throw { code: "NO_TEXT", message: "No text was found in this PDF." } satisfies AppError;
        setReadingStage(2);
        await sleep(250);
        await interpret(
          data.text,
          "auto",
          "local-text",
          Array.isArray(data.warnings) ? data.warnings.filter((x): x is string => typeof x === "string") : [],
        );
        return;
      }
      if (typeof data.jobId !== "string") throw { code: "NO_JOB", message: "Sarvam did not return a document job." } satisfies AppError;
      setReadingStage(1);
      const parsed = await pollParseJob(data.jobId);
      setReadingStage(2);
      await interpret(parsed.text, "auto", "document-ai", parsed.warnings);
    } catch (err) {
      const appError =
        typeof err === "object" && err !== null && "message" in err
          ? (err as AppError)
          : { code: "UNKNOWN", message: "Something went wrong while reading the document." };
      setError(appError);
      setStep("landing");
      setTimeout(() => uploadRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  };

  const runSample = async (name: string, type: DocType) => {
    setBusySample(name);
    try {
      const response = await fetch(`/samples/${name}`);
      if (!response.ok) throw new Error("sample unavailable");
      const blob = await response.blob();
      const file = new File([blob], name, { type: "application/pdf" });
      await analyzeFile(file, type);
    } catch {
      setError({ code: "SAMPLE_FAILED", message: "The sample could not be loaded. Refresh and try again." });
      setStep("landing");
    } finally {
      setBusySample(null);
    }
  };

  const voiceFindings: Finding[] =
    payslipAudit?.findings ?? offerDecode?.findings ?? [];
  const voiceKind: DocType = payslipAudit ? "payslip" : "offer";
  const voiceMeta = payslipAudit
    ? { month: payslipAudit.month, stateName: payslipAudit.stateName, employerName: payslipAudit.employerName, netPaidPaise: payslipAudit.netPaidPaise }
    : offerDecode
      ? { month: "", stateName: offerDecode.stateName, employerName: offerDecode.employerName, netPaidPaise: undefined }
      : { month: "", stateName: "", employerName: undefined, netPaidPaise: undefined };

  const headerClear = step !== "landing" || payslipFields !== null || offerFields !== null;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/90 backdrop-blur-sm no-print">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            className="flex items-baseline gap-2 text-left"
            onClick={() => {
              if (step === "landing") window.scrollTo({ top: 0, behavior: "smooth" });
              else reset();
            }}
          >
            <span className="display text-2xl tracking-tight text-ink">पगार</span>
            <span className="text-sm font-bold tracking-[0.04em]">Pagar</span>
            <span className="hidden text-xs text-muted sm:inline">India-only salary truth</span>
          </button>
          <nav className="flex items-center gap-1 text-sm">
            <a className="btn btn-ghost hidden text-[0.8rem] sm:inline-flex" href="#how-it-works">
              How it works
            </a>
            <a className="btn btn-ghost hidden text-[0.8rem] sm:inline-flex" href="/privacy">
              Privacy
            </a>
            <a className="btn btn-ghost hidden text-[0.8rem] md:inline-flex" href="https://github.com/j4yop/pagar" target="_blank" rel="noreferrer">
              GitHub
            </a>
            {headerClear ? (
              <button type="button" className="btn btn-secondary text-[0.78rem]" onClick={reset}>
                Clear session
              </button>
            ) : null}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {step === "reading" ? (
          <section className="mx-auto flex min-h-[62vh] w-full max-w-2xl items-center px-4 py-12 sm:px-6">
            <div className="panel w-full p-6 sm:p-8">
              <Eyebrow>Reading document</Eyebrow>
              <h1 className="display mt-2 text-3xl">Hold on while Pagar reads.</h1>
              <p className="mt-2 truncate text-sm text-muted">{fileName}</p>
              <div className="mt-6 space-y-3">
                {["Reading the document", "Checking India-only scope", "Extracting fields and clauses", "Verifying quotes against the text"].map((label, index) => {
                  const done = readingStage > index;
                  const active = readingStage === index;
                  return (
                    <div key={label} className={`flex items-center gap-3 rounded-lg border px-3.5 py-3 text-sm ${active ? "border-accent/40 bg-accent-wash/60" : "border-line bg-white/40"}`}>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[0.7rem] font-bold ${done ? "border-good bg-good text-white" : active ? "border-accent text-accent" : "border-line text-muted"}`}>
                        {done ? "✓" : active ? <Spinner className="h-3 w-3" /> : index + 1}
                      </span>
                      <span className={done ? "text-muted" : "font-semibold text-ink"}>{label}</span>
                    </div>
                  );
                })}
              </div>
              <Callout tone="muted" className="mt-5 text-[0.8rem]">
                The file is sent over TLS to the Pagar server and, when configured, to Sarvam Document AI. It is not stored in a
                database, logged, or added to a training set by Pagar.
              </Callout>
            </div>
          </section>
        ) : null}

        {step === "confirm" && docType === "payslip" && payslipFields ? (
          <ConfirmPayslip
            key={`payslip-${sessionId}`}
            initial={payslipFields}
            source={SOURCE_LABEL[source]}
            warnings={warnings}
            onBack={reset}
            onSubmit={(audit) => {
              setPayslipAudit(audit);
              setOfferDecode(null);
              setStep("report");
            }}
          />
        ) : null}

        {step === "confirm" && docType === "offer" && offerFields ? (
          <ConfirmOffer
            key={`offer-${sessionId}`}
            initial={offerFields}
            clauseRecords={clauseRecords}
            clauseSource={clauseSource}
            text={documentText}
            source={SOURCE_LABEL[source]}
            warnings={warnings}
            onBack={reset}
            onSubmit={(decode) => {
              setOfferDecode(decode);
              setPayslipAudit(null);
              setStep("report");
            }}
          />
        ) : null}

        {step === "report" && payslipAudit ? (
          <ReportPayslip
            audit={payslipAudit}
            source={SOURCE_LABEL[source]}
            onBack={() => setStep("confirm")}
            onStartOver={reset}
            onVoice={() => setVoiceOpen(true)}
          />
        ) : null}

        {step === "report" && offerDecode ? (
          <ReportOffer
            offer={offerDecode}
            source={SOURCE_LABEL[source]}
            onBack={() => setStep("confirm")}
            onStartOver={reset}
            onVoice={() => setVoiceOpen(true)}
          />
        ) : null}

        {step === "landing" ? (
          <>
            <section className="mx-auto w-full max-w-6xl px-4 pb-10 pt-8 sm:px-6 sm:pt-12">
              <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12">
                <div>
                  <Eyebrow>Sarvam Year-End Hackathon · Save More Money</Eyebrow>
                  <h1 className="display mt-3 text-[2.6rem] leading-[1.02] text-ink sm:text-6xl">
                    Your payslip is hiding the <span className="text-accent">real number.</span>
                  </h1>
                  <p className="mt-4 max-w-xl text-[1.02rem] leading-7 text-muted">
                    Pagar reads an Indian payslip or offer letter, audits every statutory deduction in rupees, and writes
                    the HR email that asks the right question. No login. No database. No generic salary chatbot.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      className="btn btn-accent"
                      onClick={() => {
                        setDocType("payslip");
                        uploadRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    >
                      Check a payslip
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setDocType("offer");
                        uploadRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    >
                      Decode an offer
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => startManual("payslip")}>
                      Enter manually
                    </button>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-1.5">
                    <span className="chip chip-muted">PF · ESI · PT · TDS</span>
                    <span className="chip chip-muted">50% wage rule</span>
                    <span className="chip chip-muted">Clause traps</span>
                    <span className="chip chip-muted">11 languages</span>
                  </div>
                  <p className="mt-4 text-xs leading-5 text-muted">
                    India-only: Indian labour law, INR ₹, Indian states and UT only. Non-Indian payroll documents are refused.
                  </p>
                </div>

                <div className="relative">
                  <div className="absolute -left-3 -top-3 hidden h-20 w-20 rounded-full border border-accent/20 sm:block" aria-hidden />
                  <div className="panel relative overflow-hidden p-0">
                    <div className="border-b border-line bg-paper-deep/50 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="smallcaps text-[0.62rem] text-muted">What a Pagar report separates</span>
                        <span className="chip chip-accent">No guesswork</span>
                      </div>
                    </div>
                    <div className="divide-y divide-line/70">
                      <div className="flex items-start gap-3 px-4 py-3.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-danger-wash text-sm text-danger" aria-hidden>₹</span>
                        <div>
                          <p className="text-sm font-bold">Clear over-deduction</p>
                          <p className="mt-0.5 text-xs leading-5 text-muted">Only error-level mismatches, each with the line, the rule and the rupee range.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 px-4 py-3.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-wash text-sm text-amber" aria-hidden>%</span>
                        <div>
                          <p className="text-sm font-bold">Likely statutory gap</p>
                          <p className="mt-0.5 text-xs leading-5 text-muted">The 50% wage-rule impact on PF and gratuity, kept separate from money you can claim today.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 px-4 py-3.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-info-wash text-sm text-info" aria-hidden>?</span>
                        <div>
                          <p className="text-sm font-bold">Needs confirmation</p>
                          <p className="mt-0.5 text-xs leading-5 text-muted">Grey areas carry no rupee claim — Pagar says what it could not check.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 px-4 py-3.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-good-wash text-sm text-good" aria-hidden>✉</span>
                        <div>
                          <p className="text-sm font-bold">HR action pack</p>
                          <p className="mt-0.5 text-xs leading-5 text-muted">A copy-ready email, follow-up and evidence list built only from the findings you select.</p>
                        </div>
                      </div>
                    </div>
                    <div className="border-t border-line bg-paper-deep/30 px-4 py-3 text-[0.72rem] leading-5 text-muted">
                      Every finding carries a rule ID, effective date and source link. The LLM never does arithmetic.
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section ref={uploadRef} id="start" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 pb-12 sm:px-6">
              {error ? (
                <div role="alert" className="mb-4 rounded-lg border border-[#e6b8ad] bg-danger-wash p-4 text-sm leading-6 text-[#7d241a]">
                  <p className="font-bold">{error.code === "NON_INDIAN_DOCUMENT" ? "Pagar only supports Indian payroll documents" : "That document could not be read"}</p>
                  <p className="mt-1">{error.message}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-secondary border-[#e6b8ad] bg-white/60 text-[0.8rem] text-[#7d241a]" onClick={() => { setError(null); uploadRef.current?.scrollIntoView({ behavior: "smooth" }); }}>
                      Choose another file
                    </button>
                    <button type="button" className="btn btn-ghost text-[0.8rem] text-[#7d241a]" onClick={() => startManual(docType)}>
                      Enter fields manually
                    </button>
                  </div>
                  {error.code === "NON_INDIAN_DOCUMENT" ? (
                    <p className="mt-2 text-xs">
                      Pagar does not map foreign payroll rules onto India. Manual entry is still available for an Indian payslip.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
                  <div className="border-b border-line p-4 sm:p-6 lg:border-b-0 lg:border-r">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <SectionHeading />
                      <div className="flex rounded-lg border border-line bg-paper-deep/40 p-0.5 text-[0.78rem]">
                        <button type="button" className={`rounded-md px-2.5 py-1.5 font-semibold ${docType === "payslip" ? "bg-ink text-paper" : "text-muted"}`} onClick={() => setDocType("payslip")}>
                          Payslip
                        </button>
                        <button type="button" className={`rounded-md px-2.5 py-1.5 font-semibold ${docType === "offer" ? "bg-ink text-paper" : "text-muted"}`} onClick={() => setDocType("offer")}>
                          Offer letter
                        </button>
                      </div>
                    </div>
                    <label
                      htmlFor="file-upload"
                      className="mt-4 flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-paper-deep/25 px-5 py-8 text-center transition-colors hover:border-accent/60 hover:bg-accent-wash/30"
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const file = event.dataTransfer.files?.[0];
                        if (file) void analyzeFile(file, docType);
                      }}
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white/70 text-xl" aria-hidden>↑</span>
                      <span className="mt-3 text-sm font-bold text-ink">Drop a {docType === "payslip" ? "payslip" : "offer letter"} here</span>
                      <span className="mt-1 text-xs leading-5 text-muted">or click to choose · PDF, JPG, PNG or DOCX · max 10 MB</span>
                      <span className="mt-3 chip chip-muted">India · INR ₹ only</span>
                      <input
                        id="file-upload"
                        type="file"
                        className="sr-only"
                        accept=".pdf,.png,.jpg,.jpeg,.docx,application/pdf,image/png,image/jpeg"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void analyzeFile(file, docType);
                          event.target.value = "";
                        }}
                      />
                    </label>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <button type="button" className="btn btn-ghost text-[0.8rem]" onClick={() => startManual(docType)}>
                        No file? Enter fields manually →
                      </button>
                      <span className="text-[0.72rem] text-muted">Nothing is stored after you clear the session.</span>
                    </div>
                  </div>

                  <div className="bg-paper-deep/20 p-4 sm:p-6">
                    <p className="smallcaps text-[0.62rem] text-muted">Start with a synthetic sample</p>
                    <p className="mt-1 text-sm leading-6 text-muted">
                      The samples are posted through the same pipeline as your file. No sample branch, no precomputed report.
                    </p>
                    <div className="mt-3 space-y-2.5">
                      <SampleCard
                        title="Offer letter"
                        description="₹12,00,000 CTC · variable pay · bond · clawback · non-compete"
                        file="sample-offer.pdf"
                        busy={busySample === "sample-offer.pdf"}
                        onRun={() => void runSample("sample-offer.pdf", "offer")}
                      />
                      <SampleCard
                        title="Payslip A · Karnataka"
                        description="Low Basic · PF and PT · 50% wage-rule gap"
                        file="sample-payslip-a.pdf"
                        busy={busySample === "sample-payslip-a.pdf"}
                        onRun={() => void runSample("sample-payslip-a.pdf", "payslip")}
                      />
                      <SampleCard
                        title="Payslip B · Delhi"
                        description="PF on gross · ESI above ceiling · PT in Delhi"
                        file="sample-payslip-b.pdf"
                        busy={busySample === "sample-payslip-b.pdf"}
                        onRun={() => void runSample("sample-payslip-b.pdf", "payslip")}
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[0.7rem] text-muted">
                      <span className="chip chip-muted">Synthetic documents</span>
                      <span className="chip chip-muted">Not a real person or company</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section id="how-it-works" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 pb-12 sm:px-6">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { k: "01", t: "Read", d: "Sarvam Document AI parses the page, or Pagar reads the PDF text layer when no key is configured." },
                  { k: "02", t: "Confirm", d: "Every extracted value is editable, with confidence badges. Missing fields are flagged, not guessed." },
                  { k: "03", t: "Audit", d: "A deterministic engine applies dated Indian rules in integer paise. The LLM never does arithmetic." },
                  { k: "04", t: "Act", d: "Get the rupee range, the exact rule, the HR question, a copy-ready email and a grounded voice answer." },
                ].map((item) => (
                  <div key={item.k} className="panel p-4">
                    <span className="mono text-xs font-bold text-accent">{item.k}</span>
                    <h3 className="display mt-1 text-xl">{item.t}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted">{item.d}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="border-y border-line bg-paper-deep/40">
              <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div>
                  <Eyebrow>Why India-only is a feature</Eyebrow>
                  <h2 className="display mt-2 text-3xl">Built for the Indian payroll stack, not a US template.</h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                    Four Labour Codes, state professional tax, EPF ceilings, ESI and the 50% wage rule do not fit a generic
                    salary calculator. Pagar refuses foreign documents instead of pretending the rules are the same.
                  </p>
                </div>
                <div className="flex flex-wrap content-start gap-1.5">
                  {["Code on Wages 2019", "Code on Social Security 2020", "EPF ₹25,000 ceiling", "ESI ₹21,000 ceiling", "State professional tax", "50% wage rule", "Gratuity 15/26", "FY 2026-27 TDS sanity", "Indian Contract Act 1872", "28 states + 8 UTs", "INR integer paise", "No US fallback"].map((item) => (
                    <span key={item} className="chip chip-muted">{item}</span>
                  ))}
                </div>
              </div>
            </section>

            <section className="mx-auto grid w-full max-w-6xl gap-3 px-4 py-10 sm:grid-cols-3 sm:px-6">
              <div className="panel p-4">
                <h3 className="text-sm font-bold">No database. No document logs.</h3>
                <p className="mt-1 text-sm leading-6 text-muted">The app has no table for your payslip, no upload bucket and no final-result cache. Clear the session and the tab state is gone.</p>
              </div>
              <div className="panel p-4">
                <h3 className="text-sm font-bold">PII redacted before a text model.</h3>
                <p className="mt-1 text-sm leading-6 text-muted">PAN, Aadhaar, UAN, bank account, IFSC, phone, email, employee ID and names are replaced with tokens before clause extraction.</p>
              </div>
              <div className="panel p-4">
                <h3 className="text-sm font-bold">Grounded voice, not a salary chatbot.</h3>
                <p className="mt-1 text-sm leading-6 text-muted">Questions route to your finding IDs. Unsupported rupee amounts are rejected; out-of-scope questions are refused.</p>
              </div>
            </section>
          </>
        ) : null}
      </main>

      <footer className="border-t border-line bg-paper-deep/35 no-print">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs leading-5 text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="text-ink">Pagar</strong> · India-only salary truth agent · Built for the Sarvam Year-End
            Hackathon.
          </p>
          <div className="flex flex-wrap gap-3">
            <a className="link" href="/privacy">Privacy</a>
            <a className="link" href="https://github.com/j4yop/pagar" target="_blank" rel="noreferrer">Source</a>
            <a className="link" href="https://docs.sarvam.ai" target="_blank" rel="noreferrer">Sarvam docs</a>
            <span>Not legal or tax advice.</span>
          </div>
        </div>
      </footer>

      {voiceOpen && voiceFindings.length > 0 ? (
        <VoicePanel
          kind={voiceKind}
          findings={voiceFindings}
          meta={voiceMeta}
          onClose={() => setVoiceOpen(false)}
        />
      ) : null}
    </div>
  );
}

function SectionHeading() {
  return (
    <div>
      <p className="smallcaps text-[0.62rem] text-muted">Upload</p>
      <h2 className="display mt-1 text-2xl">Start with the document you have</h2>
    </div>
  );
}

function SampleCard({
  title,
  description,
  file,
  busy,
  onRun,
}: {
  title: string;
  description: string;
  file: string;
  busy: boolean;
  onRun: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white/50 px-3.5 py-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink">{title}</p>
        <p className="mt-0.5 text-[0.74rem] leading-5 text-muted">{description}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <button type="button" className="btn btn-secondary text-[0.76rem]" onClick={onRun} disabled={busy}>
          {busy ? <Spinner className="h-3 w-3" /> : "Run sample"}
        </button>
        <a className="text-[0.68rem] text-muted underline underline-offset-2 hover:text-ink" href={`/samples/${file}`} target="_blank" rel="noreferrer">
          View PDF
        </a>
      </div>
    </div>
  );
}
