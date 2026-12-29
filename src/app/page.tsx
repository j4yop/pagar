export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#f6f1e7] px-6 py-20 text-[#1c1917]">
      <div className="max-w-2xl">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#9a3412]">
          Sarvam Year-End Hackathon · Save More Money
        </p>
        <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">
          Pagar <span className="text-[#9a3412]">पगार</span>
        </h1>
        <p className="mt-5 text-xl leading-8 text-[#57534e]">
          The India-only salary-truth agent. Offer letter or payslip in; real
          in-hand, a cited statutory audit under Indian labour law, clause traps
          and a copy-ready HR action pack out.
        </p>
        <div className="mt-8 rounded-2xl border border-[#e7dfd1] bg-white/70 p-5 text-sm leading-6 text-[#57534e]">
          <strong className="text-[#1c1917]">Build in progress.</strong> The
          stage-wise plan and live status board are in{" "}
          <a
            className="font-semibold text-[#9a3412] underline underline-offset-4"
            href="https://github.com/j4yop/pagar/blob/main/WORKFLOW.md"
          >
            WORKFLOW.md
          </a>
          . India only · INR ₹ · Indian states and languages.
        </div>
      </div>
    </main>
  );
}
