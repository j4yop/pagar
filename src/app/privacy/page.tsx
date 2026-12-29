import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy — Pagar",
  description: "How Pagar handles payslips and offer letters: no database, no document logs, PII redaction and a clear session.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-paper/90">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="display text-2xl text-ink">पगार</span>
            <span className="text-sm font-bold">Pagar</span>
          </Link>
          <Link className="btn btn-secondary text-[0.8rem]" href="/">
            ← Back to the checker
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <p className="smallcaps text-accent-deep">F12 · Privacy by default</p>
        <h1 className="display mt-2 text-4xl sm:text-5xl">Your payslip is not our data.</h1>
        <p className="mt-3 text-[1.02rem] leading-7 text-muted">
          Pagar is built so a salary document can be checked without creating a copy somewhere else. There is no account, no
          database and no document log. This page states exactly what happens to a file, what leaves the server, and what does
          not.
        </p>

        <section className="mt-7 panel p-5 sm:p-6">
          <h2 className="display text-2xl">What Pagar stores</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#b9cfbc] bg-good-wash p-3.5 text-sm leading-6">
              <p className="font-bold">No database</p>
              <p className="mt-1 text-muted">There is no table, bucket or cache for uploaded documents or final reports.</p>
            </div>
            <div className="rounded-lg border border-[#b9cfbc] bg-good-wash p-3.5 text-sm leading-6">
              <p className="font-bold">No document logs</p>
              <p className="mt-1 text-muted">Pagar does not log file names, document text, extracted fields or report values.</p>
            </div>
            <div className="rounded-lg border border-[#b9cfbc] bg-good-wash p-3.5 text-sm leading-6">
              <p className="font-bold">No final-answer cache</p>
              <p className="mt-1 text-muted">Every report is computed live by the deterministic engine from confirmed inputs.</p>
            </div>
            <div className="rounded-lg border border-[#b9cfbc] bg-good-wash p-3.5 text-sm leading-6">
              <p className="font-bold">Clear session</p>
              <p className="mt-1 text-muted">The button wipes the browser tab state. Refreshing the page also clears it.</p>
            </div>
          </div>
        </section>

        <section className="mt-5 panel p-5 sm:p-6">
          <h2 className="display text-2xl">What leaves the browser</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted">
            <li>
              The file is sent over TLS to the Pagar server. When Sarvam Document AI is configured, it is sent to Sarvam for
              parsing (Parse at ₹0.50/page; Sarvam Document AI retention is 8 days per its documentation). When it is not
              configured, a born-digital PDF is read in memory by the Pagar server and no document leaves the deployment.
            </li>
            <li>
              Parsed text is checked against an India-only jurisdiction gate. A document carrying a non-INR currency or
              non-Indian statutory markers is refused; its text is not mapped onto Indian rules.
            </li>
            <li>
              Clause extraction may use Sarvam 105B. Before any text reaches that model, Pagar redacts PAN, Aadhaar, UAN, ESI
              number, PF number, bank account, IFSC, phone, email, employee ID and names. The model returns candidate quotes
              only; each quote is verified against the parsed text and dropped if it does not match.
            </li>
            <li>
              Voice questions send audio to Sarvam Saaras for transcription and the grounded answer to Bulbul for speech.
              Only compact finding facts and your question are sent — never the document text, PAN, Aadhaar, UAN or bank
              details.
            </li>
            <li>
              The deterministic audit runs on your confirmed inputs. The language model never performs arithmetic; a numeric
              guard rejects any answer that introduces a rupee amount not present in the audit.
            </li>
          </ol>
        </section>

        <section className="mt-5 panel p-5 sm:p-6">
          <h2 className="display text-2xl">What Pagar never does</h2>
          <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted sm:grid-cols-2">
            {[
              "No EPFO login, passbook sync or government-portal access.",
              "No bank connection or account aggregation.",
              "No email is sent to your employer — the action pack is copied by you.",
              "No tax filing, investment advice or legal opinion.",
              "No sale of salary data, advertising profiles or streaks.",
              "No US/California payroll rules, USD or US-state fallback.",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden className="text-accent">×</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-5 panel p-5 sm:p-6">
          <h2 className="display text-2xl">Your controls</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Use <strong>Clear session</strong> at any time. It removes the parsed text, extracted fields, report and voice
            answer from the tab. Close the tab for the same result. Because there is no database, Pagar cannot recover a
            cleared document — and cannot hand it to anyone else either.
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">
            The source code is public at{" "}
            <a className="link" href="https://github.com/j4yop/pagar" target="_blank" rel="noreferrer">
              github.com/j4yop/pagar
            </a>
            . Pagar is a hackathon project, not a law firm, payroll bureau or tax adviser. For a legal dispute, consult an
            Indian employment lawyer.
          </p>
        </section>

        <div className="mt-6 rounded-lg border border-[#e2c894] bg-amber-wash p-4 text-sm leading-6 text-[#5f410d]">
          Synthetic sample documents are clearly labelled and represent no real person, employer, PAN, UAN or bank account.
          The sample PDFs are generated from HTML by this repository&apos;s own script.
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          <Link className="link" href="/">Return to Pagar</Link> · India-only · INR ₹ · Not legal or tax advice.
        </p>
      </main>
    </div>
  );
}
