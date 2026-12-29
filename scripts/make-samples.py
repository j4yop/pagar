#!/usr/bin/env python3
"""Generate Pagar's three synthetic sample PDFs.

Every page is clearly labelled SAMPLE — SYNTHETIC DOCUMENT, NOT A REAL PERSON OR COMPANY.
No real person, employer, PAN, UAN or bank account is represented. The PDFs are born-digital so
both Sarvam Document AI (digital_text) and the keyless local fallback can read them.

Usage: python3 scripts/make-samples.py
Requires a Chromium/Chrome binary. Set CHROME_BIN to override the default path.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "samples"

CHROME_CANDIDATES = [
    os.environ.get("CHROME_BIN", ""),
    "/Users/jaygopal/Library/Caches/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-mac-arm64/chrome-headless-shell",
    shutil.which("chromium") or "",
    shutil.which("google-chrome") or "",
    shutil.which("chromium-browser") or "",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
]

BASE_CSS = """
@page { size: A4; margin: 13mm 14mm 13mm 14mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: -apple-system, "Helvetica Neue", Arial, "DejaVu Sans", sans-serif;
  color: #1f1a15; font-size: 10.2pt; line-height: 1.45; -webkit-font-smoothing: antialiased;
}
.page { page-break-after: always; position: relative; padding-bottom: 12mm; }
.page:last-child { page-break-after: auto; }
.sample-banner {
  background: #7c2d12; color: #fff7ed; font-weight: 700; font-size: 8.4pt;
  letter-spacing: 0.09em; text-align: center; padding: 5px 8px; border-radius: 3px;
  text-transform: uppercase; margin-bottom: 12px;
}
.sample-foot {
  position: absolute; bottom: 0; left: 0; right: 0; border-top: 1px solid #d6cbbd;
  padding-top: 5px; font-size: 7.6pt; color: #6b5d4f; display: flex; justify-content: space-between;
}
.brand { display: flex; justify-content: space-between; align-items: flex-start; gap: 18px; }
.brand h1 { margin: 0; font-size: 19pt; letter-spacing: -0.02em; }
.brand .sub { margin-top: 2px; color: #7c2d12; font-weight: 700; font-size: 9pt; letter-spacing: 0.08em; text-transform: uppercase; }
.brand .addr { text-align: right; font-size: 8.6pt; color: #5b5046; line-height: 1.45; }
.rule { height: 2px; background: #1f1a15; margin: 10px 0 12px; }
h2 { font-size: 11.4pt; margin: 13px 0 5px; letter-spacing: -0.01em; }
h3 { font-size: 10pt; margin: 10px 0 4px; }
p { margin: 0 0 6px; }
.meta { width: 100%; border-collapse: collapse; margin: 8px 0 6px; font-size: 9pt; }
.meta td { padding: 3px 6px 3px 0; vertical-align: top; }
.meta td.k { color: #6b5d4f; width: 19%; }
.meta td.v { font-weight: 600; width: 31%; }
table.money { width: 100%; border-collapse: collapse; margin: 6px 0 8px; font-size: 9.6pt; }
table.money th { background: #f1e9dc; text-align: left; padding: 6px 8px; font-size: 8.2pt; text-transform: uppercase; letter-spacing: 0.06em; color: #5b5046; border-bottom: 1.5px solid #1f1a15; }
table.money td { padding: 5px 8px; border-bottom: 1px solid #e4dbce; }
table.money td.num, table.money th.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
table.money tr.total td { font-weight: 700; border-top: 1.5px solid #1f1a15; border-bottom: 1.5px solid #1f1a15; background: #fbf7ef; }
table.money tr.net td { font-weight: 800; font-size: 11pt; background: #fff3e6; border-top: 2px solid #7c2d12; border-bottom: 2px solid #7c2d12; }
.two { display: flex; gap: 14px; }
.two > div { flex: 1; }
.callout { border: 1px solid #d6cbbd; background: #fbf7ef; border-radius: 5px; padding: 8px 10px; margin: 8px 0; font-size: 9pt; }
.callout strong { color: #7c2d12; }
.note { color: #6b5d4f; font-size: 8.4pt; }
ul { margin: 3px 0 7px 16px; padding: 0; }
li { margin-bottom: 3px; }
.ctc-table td:first-child { width: 46%; }
.offer-title { margin: 4px 0 8px; }
.offer-title .role { font-size: 14.5pt; font-weight: 800; letter-spacing: -0.01em; }
.sign { margin-top: 18px; display: flex; justify-content: space-between; gap: 24px; font-size: 9pt; }
.sign .box { flex: 1; border-top: 1px solid #1f1a15; padding-top: 4px; }
"""


def chrome() -> str:
    for candidate in CHROME_CANDIDATES:
        if candidate and Path(candidate).exists():
            return candidate
    raise SystemExit("No Chromium/Chrome binary found. Set CHROME_BIN.")


def banner() -> str:
    return '<div class="sample-banner">Sample — synthetic document, not a real person or company</div>'


def foot(label: str, page: str) -> str:
    return (
        '<div class="sample-foot">'
        f"<span>{label} · Generated for Pagar's live document pipeline</span><span>{page}</span>"
        "</div>"
    )


PAYSLIP_CSS = """
.hero { background: #1f1a15; color: #fff7ed; padding: 12px 14px; border-radius: 5px; display: flex; justify-content: space-between; align-items: flex-end; }
.hero h1 { margin: 0; font-size: 17pt; letter-spacing: -0.02em; }
.hero .period { text-align: right; }
.hero .period .m { font-size: 11.5pt; font-weight: 800; }
.hero .period .s { font-size: 7.8pt; letter-spacing: 0.08em; text-transform: uppercase; color: #f5c9a9; }
.identity { display: flex; justify-content: space-between; gap: 14px; margin: 10px 0 8px; font-size: 9pt; }
.identity .col { flex: 1; }
.identity .row { display: flex; gap: 6px; margin-bottom: 2px; }
.identity .k { color: #6b5d4f; min-width: 72px; }
.identity .v { font-weight: 600; }
.panel { border: 1px solid #d6cbbd; border-radius: 5px; padding: 8px 10px; margin-top: 8px; font-size: 8.9pt; background: #fbf7ef; }
.panel h3 { margin: 0 0 4px; font-size: 9.4pt; }
"""


def payslip_a() -> str:
    return f"""<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><style>{BASE_CSS}{PAYSLIP_CSS}</style></head><body>
<div class="page">
  {banner()}
  <div class="hero">
    <div><h1>Sample Employer A Pvt. Ltd.</h1><div style="font-size:8.6pt;color:#f5c9a9">Synthetic Bengaluru employer · Karnataka</div></div>
    <div class="period"><div class="s">Payslip for the month of</div><div class="m">November 2026</div></div>
  </div>
  <div class="identity">
    <div class="col">
      <div class="row"><span class="k">Employee</span><span class="v">Sample Employee A</span></div>
      <div class="row"><span class="k">Employee ID</span><span class="v">SAMPLE-A-001</span></div>
      <div class="row"><span class="k">Designation</span><span class="v">Associate (Synthetic)</span></div>
    </div>
    <div class="col">
      <div class="row"><span class="k">Location</span><span class="v">Bengaluru, Karnataka</span></div>
      <div class="row"><span class="k">UAN</span><span class="v">100000000001 (synthetic)</span></div>
      <div class="row"><span class="k">PAN</span><span class="v">AAAPA0000A (synthetic)</span></div>
    </div>
  </div>
  <div class="two">
    <div>
      <table class="money">
        <thead><tr><th>Earnings</th><th class="num">Amount (INR)</th></tr></thead>
        <tbody>
          <tr><td>Basic Salary</td><td class="num">₹18,000</td></tr>
          <tr><td>House Rent Allowance</td><td class="num">₹9,000</td></tr>
          <tr><td>Special Allowance</td><td class="num">₹23,000</td></tr>
          <tr class="total"><td>Gross Earnings</td><td class="num">₹50,000</td></tr>
        </tbody>
      </table>
    </div>
    <div>
      <table class="money">
        <thead><tr><th>Deductions</th><th class="num">Amount (INR)</th></tr></thead>
        <tbody>
          <tr><td>Provident Fund (Employee)</td><td class="num">₹2,160</td></tr>
          <tr><td>Professional Tax</td><td class="num">₹200</td></tr>
          <tr><td>Income Tax (TDS)</td><td class="num">₹0</td></tr>
          <tr class="total"><td>Total Deductions</td><td class="num">₹2,360</td></tr>
        </tbody>
      </table>
    </div>
  </div>
  <table class="money">
    <tbody>
      <tr class="net"><td>Net Pay (bank credit)</td><td class="num">₹47,640</td></tr>
    </tbody>
  </table>
  <div class="two">
    <div class="panel">
      <h3>Employer contributions — not deducted from your salary</h3>
      <div>Employer PF contribution: ₹2,160</div>
      <div>Gratuity annual accrual: ₹4,038 (employer cost, not paid monthly)</div>
    </div>
    <div class="panel">
      <h3>Pay period</h3>
      <div>Month: November 2026 (2026-11)</div>
      <div>Location state: Karnataka</div>
      <div>Paid days: 30 · PF ceiling basis: Basic only</div>
    </div>
  </div>
  <p class="note" style="margin-top:10px">This is a synthetic payslip created to test Pagar. The Basic salary is deliberately set at 36% of gross earnings. No real person, employer or statutory filing is represented.</p>
  {foot("Payslip A · Karnataka · Nov 2026", "Page 1 of 1")}
</div>
</body></html>"""


def payslip_b() -> str:
    return f"""<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><style>{BASE_CSS}{PAYSLIP_CSS}</style></head><body>
<div class="page">
  {banner()}
  <div class="hero">
    <div><h1>Sample Employer B Pvt. Ltd.</h1><div style="font-size:8.6pt;color:#f5c9a9">Synthetic New Delhi employer · Delhi</div></div>
    <div class="period"><div class="s">Payslip for the month of</div><div class="m">November 2026</div></div>
  </div>
  <div class="identity">
    <div class="col">
      <div class="row"><span class="k">Employee</span><span class="v">Sample Employee B</span></div>
      <div class="row"><span class="k">Employee ID</span><span class="v">SAMPLE-B-002</span></div>
      <div class="row"><span class="k">Designation</span><span class="v">Senior Associate (Synthetic)</span></div>
    </div>
    <div class="col">
      <div class="row"><span class="k">Location</span><span class="v">New Delhi, Delhi</span></div>
      <div class="row"><span class="k">UAN</span><span class="v">100000000002 (synthetic)</span></div>
      <div class="row"><span class="k">PAN</span><span class="v">BBBPB0000B (synthetic)</span></div>
    </div>
  </div>
  <div class="two">
    <div>
      <table class="money">
        <thead><tr><th>Earnings</th><th class="num">Amount (INR)</th></tr></thead>
        <tbody>
          <tr><td>Basic Salary</td><td class="num">₹30,000</td></tr>
          <tr><td>House Rent Allowance</td><td class="num">₹15,000</td></tr>
          <tr><td>Conveyance Allowance</td><td class="num">₹15,000</td></tr>
          <tr class="total"><td>Gross Earnings</td><td class="num">₹60,000</td></tr>
        </tbody>
      </table>
    </div>
    <div>
      <table class="money">
        <thead><tr><th>Deductions</th><th class="num">Amount (INR)</th></tr></thead>
        <tbody>
          <tr><td>Provident Fund (Employee)</td><td class="num">₹7,200</td></tr>
          <tr><td>Employee State Insurance (ESI)</td><td class="num">₹450</td></tr>
          <tr><td>Professional Tax</td><td class="num">₹200</td></tr>
          <tr><td>Income Tax (TDS)</td><td class="num">₹0</td></tr>
          <tr class="total"><td>Total Deductions</td><td class="num">₹7,850</td></tr>
        </tbody>
      </table>
    </div>
  </div>
  <table class="money">
    <tbody>
      <tr class="net"><td>Net Pay (bank credit)</td><td class="num">₹52,150</td></tr>
    </tbody>
  </table>
  <div class="two">
    <div class="panel">
      <h3>Employer contributions — not deducted from your salary</h3>
      <div>Employer PF contribution: ₹7,200</div>
      <div>Employer ESI contribution: ₹1,950</div>
    </div>
    <div class="panel">
      <h3>Pay period</h3>
      <div>Month: November 2026 (2026-11)</div>
      <div>Location state: Delhi</div>
      <div>Paid days: 30 · PF and ESI shown as deducted on gross</div>
    </div>
  </div>
  <p class="note" style="margin-top:10px">This is a synthetic payslip created to test Pagar. PF is deliberately computed on gross instead of Basic, ESI is deducted above the statutory ceiling, and professional tax is deducted in Delhi. No real person, employer or statutory filing is represented.</p>
  {foot("Payslip B · Delhi · Nov 2026", "Page 1 of 1")}
</div>
</body></html>"""


def offer() -> str:
    return f"""<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="page">
  {banner()}
  <div class="brand">
    <div><h1>Northstar Analytics Pvt. Ltd.</h1><div class="sub">Offer of employment · Synthetic sample</div></div>
    <div class="addr">Synthetic Registered Office<br>Bengaluru, Karnataka 560001<br>Date: 1 December 2026</div>
  </div>
  <div class="rule"></div>
  <div class="offer-title">
    <div class="role">Associate Software Engineer</div>
    <div class="note">Candidate: Sample Candidate · Work location: Bengaluru, Karnataka</div>
  </div>
  <p>Dear Sample Candidate,</p>
  <p>We are pleased to offer you employment with Northstar Analytics Pvt. Ltd. (the "Company") as an Associate Software Engineer at our Bengaluru office. This letter sets out your compensation, benefits and the terms that apply. This is a synthetic sample offer created to test Pagar; it is not a real offer of employment.</p>

  <h2>1. Annual compensation</h2>
  <p>Your total annual cost to company (CTC) is <strong>₹12,00,000</strong> (Rupees Twelve Lakh only), structured as follows:</p>
  <table class="money ctc-table">
    <thead><tr><th>Component</th><th class="num">Annual amount (INR)</th><th>Notes</th></tr></thead>
    <tbody>
      <tr><td>Annual fixed gross</td><td class="num">₹9,00,000</td><td>Paid monthly</td></tr>
      <tr><td>Performance-linked variable pay</td><td class="num">₹1,96,692</td><td>16.4% of CTC</td></tr>
      <tr><td>Joining bonus (one-time)</td><td class="num">₹50,000</td><td>Clawback applies</td></tr>
      <tr><td>Employer PF contribution</td><td class="num">₹36,000</td><td>Employer cost inside CTC</td></tr>
      <tr><td>Gratuity accrual</td><td class="num">₹17,308</td><td>Employer cost inside CTC</td></tr>
      <tr class="total"><td>Total annual CTC</td><td class="num">₹12,00,000</td><td>Fixed + variable + bonus + employer PF + gratuity</td></tr>
    </tbody>
  </table>

  <h3>1.1 Monthly fixed pay</h3>
  <p>Your annual fixed gross of ₹9,00,000 is paid as ₹75,000 per month:</p>
  <table class="money">
    <thead><tr><th>Monthly fixed component</th><th class="num">Amount (INR)</th></tr></thead>
    <tbody>
      <tr><td>Basic salary</td><td class="num">₹30,000</td></tr>
      <tr><td>House Rent Allowance (HRA)</td><td class="num">₹15,000</td></tr>
      <tr><td>Special Allowance</td><td class="num">₹30,000</td></tr>
      <tr class="total"><td>Total monthly fixed gross</td><td class="num">₹75,000</td></tr>
    </tbody>
  </table>

  <h3>1.2 Variable pay</h3>
  <p>Your performance-linked variable pay of ₹1,96,692 per year (16.4% of CTC) is fully discretionary and is determined by the Company based on overall Company performance and individual performance. No minimum variable payout is guaranteed, and variable pay is not earned on a pro-rata basis during notice periods.</p>

  <h3>1.3 Joining bonus and clawback</h3>
  <p>You will receive a one-time joining bonus of ₹50,000 with your first month's salary. If you resign or your employment is terminated for cause within 12 months of joining, the joining bonus of ₹50,000 shall be repaid by you in full on an all-or-nothing basis. No pro-rata reduction applies.</p>

  <h3>1.4 Employer PF and gratuity</h3>
  <p>The Company will contribute 12% of your Basic salary (capped at the statutory PF wage ceiling) towards Provident Fund, and gratuity will accrue as per applicable law. Employer PF of ₹36,000 and gratuity of ₹17,308 per year form part of your CTC and are not paid to you monthly in cash.</p>

  {foot("Offer letter · Northstar Analytics (synthetic) · Page 1 of 2", "Page 1 of 2")}
</div>

<div class="page">
  {banner()}
  <h2>2. Notice period and probation</h2>
  <p><strong>2.1 Probation.</strong> You will be on probation for 6 months from your date of joining. The Company may extend your probation once at its discretion. Confirmation after probation is subject to satisfactory performance and conduct.</p>
  <p><strong>2.2 Notice period.</strong> After confirmation, either party may terminate this employment by giving 90 days' written notice. During probation, the notice period is 30 days on either side. The Company may require you to pay salary in lieu of notice, calculated on your gross monthly salary, where notice is not served.</p>

  <h2>3. Training bond</h2>
  <p>As a condition of your employment, you shall serve a bond of <strong>₹1,50,000</strong> for a period of 24 months from your date of joining. If you resign before completing the bond period, you shall pay the full bond amount to the Company. No training cost is stated or separately documented in this offer letter.</p>

  <h2>4. Restrictive covenant</h2>
  <p>For a period of 12 months following the termination of your employment, you shall not join, be employed by, or provide services to any competitor engaged in analytics, data or software services in India. You acknowledge that this restriction is reasonable to protect the Company's Confidential Information.</p>

  <h2>5. Background verification</h2>
  <p>This offer is subject to satisfactory background verification. The Employee will complete a background verification before joining. The Company may withdraw this offer if the verification is not satisfactory.</p>

  <h2>6. Other terms</h2>
  <ul>
    <li>Your employment is governed by the Company's policies in force from time to time.</li>
    <li>This letter is a synthetic sample document created for demonstrating Pagar's offer decoder. It is not legal advice and creates no rights or obligations.</li>
    <li>Any dispute is subject to the exclusive jurisdiction of the courts at Bengaluru, Karnataka.</li>
  </ul>

  <div class="callout"><strong>How to read this sample:</strong> CTC ₹12,00,000 includes variable pay, a clawback-bound joining bonus and employer PF/gratuity. Basic is ₹30,000 of ₹75,000 fixed pay (40%). The offer has 90-day post-confirmation notice, a 6-month probation extendable once, a ₹1,50,000 / 24-month bond with no stated training cost, and a 12-month post-employment non-compete.</div>

  <div class="sign">
    <div class="box">For Northstar Analytics Pvt. Ltd. (synthetic)<br><span class="note">Authorised Signatory · Sample</span></div>
    <div class="box">Accepted by Sample Candidate (synthetic)<br><span class="note">This is not a real acceptance</span></div>
  </div>
  {foot("Offer letter · Northstar Analytics (synthetic) · Page 2 of 2", "Page 2 of 2")}
</div>
</body></html>"""


def render(html: str, out_pdf: Path, tmpdir: Path) -> None:
    html_path = tmpdir / (out_pdf.stem + ".html")
    html_path.write_text(html, encoding="utf-8")
    cmd = [
        chrome(),
        "--headless",
        "--disable-gpu",
        "--no-sandbox",
        "--no-pdf-header-footer",
        "--print-to-pdf-no-header",
        f"--print-to-pdf={out_pdf}",
        html_path.as_uri(),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if not out_pdf.exists() or out_pdf.stat().st_size < 10_000:
        raise SystemExit(f"PDF generation failed for {out_pdf}")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    samples = [
        ("sample-offer.pdf", offer()),
        ("sample-payslip-a.pdf", payslip_a()),
        ("sample-payslip-b.pdf", payslip_b()),
    ]
    with tempfile.TemporaryDirectory(prefix="pagar-samples-") as tmp:
        tmpdir = Path(tmp)
        for name, html in samples:
            out_pdf = OUT / name
            render(html, out_pdf, tmpdir)
            print(f"wrote {out_pdf.relative_to(ROOT)} ({out_pdf.stat().st_size:,} bytes)")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        print(f"Chromium failed: {exc}", file=sys.stderr)
        raise
