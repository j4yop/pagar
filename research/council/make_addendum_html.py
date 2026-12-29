from pathlib import Path
import base64, re, markdown

ROOT = Path(__file__).resolve().parent.parent
md_src = (ROOT / "feature-addendum-20261229.md").read_text()
chart_path = ROOT / "council/feature-scorecard-20261229-085141.png"

# Reuse the visual language of the council report without regenerating it
html_script = (ROOT / "council/make_report_html.py").read_text()
m = re.search(r"CSS = r'''(.*?)'''", html_script, re.S)
CSS = m.group(1)

md = md_src[md_src.index("## 0. Bottom line"):]
md_html = markdown.markdown(md, extensions=["tables", "fenced_code", "sane_lists", "toc", "nl2br"])
md_html = re.sub(r'<div class="toc">.*?</div>', "", md_html, flags=re.S)

def linkify_html(fragment):
    parts = re.split(r"(<[^>]+>)", fragment)
    out = []
    for part in parts:
        if part.startswith("<"):
            out.append(part)
            continue
        def repl(mo):
            raw = mo.group(0)
            trail = ""
            while raw and raw[-1] in ".,;:)]}":
                trail = raw[-1] + trail
                raw = raw[:-1]
            return f'<a href="{raw}">{raw}</a>{trail}'
        out.append(re.sub(r"https?://[^\s<]+", repl, part))
    return "".join(out)

md_html = linkify_html(md_html)
for anchor, prefix in [("india-only", "01-india-only"), ("rule-pack", "6-rule-pack"), ("demo", "8-demo-script"), ("plan", "9-remaining-hours"), ("sources", "11-sources")]:
    md_html = md_html.replace(f'<h2 id="{prefix}', f'<span id="{anchor}" class="anchor"></span>\n<h2 id="{prefix}', 1)
md_html = re.sub(r"<table>(.*?)</table>", r'<div class="tablewrap"><table>\1</table></div>', md_html, flags=re.S)
img_b64 = base64.b64encode(chart_path.read_bytes()).decode()
EXTRA_CSS = """
.anchor{display:block;position:relative;top:-70px;visibility:hidden}
.tablewrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:16px 0 22px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.tablewrap table{display:table;width:100%;min-width:920px;margin:0;border:0;border-collapse:collapse;font-size:13.5px}
.tablewrap th,.tablewrap td{border-left:0;border-right:0}
.tablewrap th:first-child,.tablewrap td:first-child{min-width:132px}
.tablewrap th{border-top:0;white-space:nowrap}
.tablewrap tr:last-child td{border-bottom:0}
.tablewrap td:first-child code{white-space:nowrap}
@media (max-width:620px){.tablewrap table{min-width:900px}}
"""

html_doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pagar — Upgraded Utility &amp; Live Spec (29 Dec 2026)</title>
<style>{CSS}{EXTRA_CSS}</style>
</head>
<body>
<header class="hero">
  <div class="wrap">
    <div class="eyebrow"><span class="dot"></span> Pagar · upgraded live spec · 29 Dec 2026 · Sarvam Year-End Hackathon</div>
    <h1>Same decision.<br>Sharper product.</h1>
    <p class="lede">Seven P0 features, one live pipeline, a dated rule pack, and eight explicit rejects — built for the hours before 30 Dec 00:00 IST. <strong style="color:#fff">India only:</strong> Indian labour law, INR ₹, Indian states and languages. No hardcoded results, no LLM arithmetic, no gimmicks.</p>
    <div class="badges">
      <span class="badge"><strong>Jurisdiction:</strong> India only · INR ₹</span>
      <span class="badge"><strong>Track:</strong> Save More Money</span>
      <span class="badge"><strong>Project:</strong> Pagar</span>
      <span class="badge"><strong>Council:</strong> 8.55 / 10 (unchanged)</span>
      <span class="badge"><strong>Deadline:</strong> 30 Dec 2026, 00:00 IST</span>
      <span class="badge"><strong>Status:</strong> spec upgrade, not a new idea council</span>
    </div>
    <div class="verdict">
      <div class="vcard"><div class="k">P0 scope</div><div class="v">7 features</div><div class="s">Live and tested before 21:15 IST</div></div>
      <div class="vcard"><div class="k">First P1 through the gate</div><div class="v">Offer ↔ payslip</div><div class="s">Promised vs paid · 8.70</div></div>
      <div class="vcard"><div class="k">New statutory wedge</div><div class="v">50% wage floor</div><div class="s">+ PF ₹25k · ESI Code · Feb PT</div></div>
      <div class="vcard"><div class="k">Rejected</div><div class="v">8 ideas</div><div class="s">Chatbot maths, streaks, EPFO login, tax filing, telephony, roast, blockchain, Form 16</div></div>
    </div>
  </div>
</header>

<nav class="toc"><div class="wrap">
  <a href="#scorecard">Feature scorecard</a>
  <a href="#report">Upgraded spec</a>
  <a href="#bottom-line">Bottom line</a>
  <a href="#india-only">India-only scope</a>
  <a href="#rule-pack">Rule pack</a>
  <a href="#demo">Demo script</a>
  <a href="#plan">Build plan</a>
  <a href="#sources">Sources</a>
</div></nav>

<main class="wrap">
  <section id="scorecard">
    <div class="kicker">Feature priority scorecard</div>
    <h2>What to build, why it ranks, what is rejected, and when to ship it</h2>
    <figure>
      <img src="data:image/png;base64,{img_b64}" alt="Pagar feature priority scorecard: P0/P1 features ranked by weighted score, rejected ideas, and the remaining-hours timeline.">
      <figcaption>Planning scores, not official results. Weights: utility 30 · live 20 · feasible 20 · truth 15 · freshness 15. Data: <code>council/feature_scores.json</code>.</figcaption>
    </figure>
    <div class="lead-grid">
      <div class="card pad">
        <div class="kicker">What changed</div>
        <h3 style="margin-top:8px">From a broad salary assistant to a live, cited audit with a next step.</h3>
        <p>The 2025–26 statutory shift is the opening: 50% wage floor, PF ceiling ₹25,000 from 17 Sep 2026, ESI under the Code from 21 Nov 2026, and February PT top-ups. Pagar encodes those rules as dated data, shows the math, and turns findings into an HR email.</p>
        <div class="callout"><strong>Anti-hardcode contract:</strong> samples are real synthetic PDFs posted through the same live upload path; no cache; deterministic engine in integer paise; LLM only explains and extracts with verified quotes; manual entry runs the same engine when Sarvam fails.</div>
      </div>
      <div class="card pad">
        <div class="kicker">Time check</div>
        <div class="score">7<small>h left at 17:00 IST</small></div>
        <p class="small">Compressed plan in §9: P0 freeze at <strong>21:15 IST</strong>; P1 gate 21:30–22:00; demo video by 22:15; submit by <strong>23:00 IST</strong>; no risky changes after 23:15; hard stop 23:45.</p>
        <p class="small"><strong>India only:</strong> Indian labour law, INR ₹ in Indian digit grouping, Indian states and languages; US/California law, USD and US states are refused at the jurisdiction gate. <strong>Fresh competition:</strong> Jama Hua / First Salary (PF passbook) and Counterpitch (voice negotiation) are live, but neither does a statutory payslip/offer audit or HR action pack.</p>
      </div>
    </div>
  </section>

  <section id="report">
    <div id="bottom-line"></div>
    {md_html}
  </section>
</main>

<footer class="footer"><div class="wrap">
  <p><strong>Artifacts:</strong> <code>feature-addendum-20261229.md</code> · <code>pagar-upgrade-20261229.html</code> · <code>council/feature-scorecard-20261229-085141.png</code> · <code>council/feature_scores.json</code> · <code>council/make_feature_scorecard.py</code></p>
  <p>Product and engineering plan, not legal, tax or payroll advice. Every rule in the shipped product must show its source and effective date; uncertain interpretations are labelled verify. Verify statutory sources before submission.</p>
</div></footer>
</body>
</html>'''

out = ROOT / "pagar-upgrade-20261229.html"
out.write_text(html_doc)
print("written", out, len(html_doc), "bytes")
