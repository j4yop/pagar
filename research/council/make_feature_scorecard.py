import json, datetime
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.colors import LinearSegmentedColormap
import numpy as np

D = json.load(open("feature_scores.json"))
W = D["weights"]
for x in D["features"]:
    x["overall"] = round(sum(x[k] * W[k] for k in W), 2)

SHORT = {
    "F1": "Offer Truth decode", "F2": "Payslip Truth audit", "F3": "50% wage-rule check",
    "F4": "Clause risk decoder", "F5": "Offer ↔ payslip match", "F6": "Multi-payslip drift",
    "F7": "Two-offer compare", "F8": "Negotiation simulator", "F9": "Grounded voice Q&A",
    "F10": "HR action pack", "F11": "Line-by-line explainer", "F12": "Privacy-by-default",
    "F17": "Exit-cost card",
}

BG = "#0a1020"; PANEL = "#111a2e"; GRID = "#26344f"; TXT = "#e7edf7"; MUT = "#93a4c3"
GOLD = "#f6c453"; TEAL = "#2dd4bf"; BLUE = "#60a5fa"; RED = "#f87171"; GREY = "#7c8aa5"
TIER_COLOR = {"P0": GOLD, "P1": TEAL, "P2": BLUE, "Reject": RED}
cmap = LinearSegmentedColormap.from_list("feat", ["#17233d", "#1e4d6b", TEAL, GOLD])

build = sorted([x for x in D["features"] if x["tier"] != "Reject"], key=lambda x: -x["overall"])
reject = sorted([x for x in D["features"] if x["tier"] == "Reject"], key=lambda x: -x["overall"])
dims = [("utility", "Utility"), ("live", "Live"), ("truth", "Truth"), ("diff", "Fresh"), ("feasible", "Feasible")]

now_ist = datetime.datetime.now(datetime.UTC) + datetime.timedelta(hours=5, minutes=30)
stamp_ist = now_ist.strftime("%d %b %Y, %H:%M IST")

fig = plt.figure(figsize=(22, 12.6), facecolor=BG)
gs = fig.add_gridspec(2, 2, wspace=0.47, hspace=0.30, left=0.135, right=0.975, top=0.885, bottom=0.085)
fig.text(0.045, 0.955, "Pagar — Feature Priority Scorecard", color=TXT, fontsize=26, fontweight="bold", ha="left")
fig.text(0.045, 0.925, f"Upgraded live spec · utility-weighted ranking · generated {stamp_ist} · deadline 30 Dec 00:00 IST", color=MUT, fontsize=11.5, ha="left")
fig.text(0.975, 0.955, "Decision stands: Save More Money → Pagar", color=GOLD, fontsize=14.5, fontweight="bold", ha="right")

# ---------- Panel A: build candidates ----------
ax = fig.add_subplot(gs[0, 0]); ax.set_facecolor(PANEL)
labels = [f"{x['tier']}  {x['id']} {SHORT.get(x['id'], x['name'])}" for x in build]
vals = [x["overall"] for x in build]
colors = [TIER_COLOR[x["tier"]] for x in build]
y = np.arange(len(build))[::-1]
bars = ax.barh(y, vals, color=colors, alpha=0.92, height=0.62)
for b, v in zip(bars, vals):
    ax.text(v + 0.08, b.get_y() + b.get_height() / 2, f"{v:.2f}", va="center", color=TXT, fontsize=9.8, fontweight="bold")
ax.set_yticks(y, labels, color=TXT, fontsize=9.6)
ax.set_xlim(0, 10); ax.set_xlabel("Weighted score / 10", color=MUT, fontsize=9.6)
ax.tick_params(axis="x", colors=MUT, labelsize=8.8); ax.tick_params(axis="y", length=0)
for s in ax.spines.values(): s.set_color(GRID)
ax.grid(axis="x", color=GRID, linewidth=0.7, alpha=0.6); ax.set_axisbelow(True)
ax.set_title("A · What to build, in score order", color=TXT, fontsize=13.5, loc="left", pad=10, fontweight="bold")
ax.text(0.995, 0.015, "P0 gold · P1 teal · P2 blue", transform=ax.transAxes, color=MUT, fontsize=8.6, ha="right")

# ---------- Panel B: heatmap ----------
ax = fig.add_subplot(gs[0, 1]); ax.set_facecolor(PANEL)
mat = np.array([[x[k] for k, _ in dims] for x in build])
ax.imshow(mat, cmap=cmap, vmin=1, vmax=10, aspect="auto")
ax.set_xticks(range(len(dims)), [n for _, n in dims], color=MUT, fontsize=9.8)
ax.set_yticks(range(len(build)), labels, color=TXT, fontsize=9.6)
for i in range(mat.shape[0]):
    for j in range(mat.shape[1]):
        v = mat[i, j]
        ax.text(j, i, f"{v}", ha="center", va="center", fontsize=9.4, color="#08111f" if v >= 6.8 else TXT, fontweight="bold")
ax.set_title("B · Why it ranks (raw 0–10 scores)", color=TXT, fontsize=13.5, loc="left", pad=10, fontweight="bold")
for s in ax.spines.values(): s.set_color(GRID)
ax.tick_params(length=0)
for i, x in enumerate(build):
    if x["tier"] == "P0":
        ax.plot([-0.63], [i], marker="s", markersize=6, color=GOLD, clip_on=False)

# ---------- Panel C: rejects ----------
ax = fig.add_subplot(gs[1, 0]); ax.set_facecolor(PANEL)
short_reason = {
    "F18": "LLM arithmetic, uncited",
    "F15": "gamified habit, no truth",
    "F19": "credential risk, already covered",
    "F20": "entertainment + PII risk",
    "F13": "Pramaan Vaani's job, tax scope",
    "F16": "regulated, unverifiable live",
    "F14": "cost, latency, no new truth",
    "F21": "no user problem, wallet friction",
}
rlab = [f"{x['id']}  {x['name']}\n{short_reason[x['id']]}" for x in reject]
rvals = [x["overall"] for x in reject]
ry = np.arange(len(reject))[::-1]
rb = ax.barh(ry, rvals, color="#b4535f", alpha=0.9, height=0.6)
for b, v in zip(rb, rvals):
    ax.text(v + 0.1, b.get_y() + b.get_height() / 2, f"{v:.2f}", va="center", color=TXT, fontsize=9.2, fontweight="bold")
ax.set_yticks(ry, rlab, color=TXT, fontsize=8.7)
ax.set_xlim(0, 10); ax.set_xlabel("Weighted score / 10", color=MUT, fontsize=9.6)
ax.tick_params(axis="x", colors=MUT, labelsize=8.8); ax.tick_params(axis="y", length=0)
for s in ax.spines.values(): s.set_color(GRID)
ax.grid(axis="x", color=GRID, linewidth=0.7, alpha=0.6); ax.set_axisbelow(True)
ax.set_title("C · Rejected: gimmicks, risks and someone else's job", color=RED, fontsize=13.5, loc="left", pad=10, fontweight="bold")
ax.text(0.995, 0.015, "Would cost hours and add no defensible truth", transform=ax.transAxes, color=MUT, fontsize=8.6, ha="right")

# ---------- Panel D: timeline ----------
ax = fig.add_subplot(gs[1, 1]); ax.set_facecolor(PANEL)
tasks = [
    ("Repo, live skeleton, rule pack", "15:00", "15:30", "ship", "30m"),
    ("Document AI pipeline + confirm UI", "15:30", "16:40", "build", "70m"),
    ("Rules engine + 30 tests", "16:40", "17:55", "build", "75m"),
    ("Report UI: offer + payslip", "17:55", "18:50", "build", "55m"),
    ("HR action pack + privacy", "18:50", "19:30", "build", "40m"),
    ("Grounded voice Q&A", "19:30", "20:20", "build", "50m"),
    ("P0 freeze + smoke · P1 gate", "20:20", "21:15", "test", "15m / 40m"),
    ("README + 2:30 demo video", "21:15", "22:00", "ship", "45m"),
    ("Deploy, mobile E2E, submit", "22:00", "22:50", "ship", "25m / 25m"),
    ("Buffer · freeze code 23:00", "22:50", "23:45", "buffer", "55m"),
]
kind_color = {"build": TEAL, "test": BLUE, "ship": GOLD, "buffer": GREY}
def hhmm(s):
    h, m = map(int, s.split(":")); return h + m / 60.0
ty = np.arange(len(tasks))[::-1]
for yy, (name, s, e, kind, dur) in zip(ty, tasks):
    a, b = hhmm(s), hhmm(e)
    ax.barh(yy, b - a, left=a, color=kind_color[kind], alpha=0.9, height=0.62)
    ax.text((a + b) / 2, yy, dur, ha="center", va="center", color="#08111f" if kind != "buffer" else TXT, fontsize=7.8, fontweight="bold")
ax.set_yticks(ty, [t[0] for t in tasks], color=TXT, fontsize=8.9)
ax.set_xlim(15, 24); ax.set_xticks(range(15, 25), [f"{h}:00" if h < 24 else "00:00" for h in range(15, 25)], color=MUT, fontsize=8.5)
ax.tick_params(axis="y", length=0)
for s in ax.spines.values(): s.set_color(GRID)
ax.grid(axis="x", color=GRID, linewidth=0.7, alpha=0.6); ax.set_axisbelow(True)
ax.axvline(23.0, color=RED, linestyle=(0, (4, 3)), linewidth=1.4)
ax.text(22.45, len(tasks) - 0.30, "freeze 23:00", color=RED, fontsize=8.2, ha="right", fontweight="bold")
ax.axvline(24.0, color=GOLD, linestyle=(0, (4, 3)), linewidth=1.4)
ax.text(23.90, len(tasks) - 0.30, "deadline 00:00", color=GOLD, fontsize=8.2, ha="right", fontweight="bold")
ax.set_title("D · Remaining hours (IST, 29 Dec) — P0 first, P1 only through the gate", color=TXT, fontsize=13.5, loc="left", pad=10, fontweight="bold")
handles = [patches.Patch(color=kind_color[k], label=l) for k, l in [("build", "Build"), ("test", "Test"), ("ship", "Ship"), ("buffer", "Buffer")]]
ax.legend(handles=handles, loc="upper right", bbox_to_anchor=(0.995, 0.86), frameon=True, facecolor=PANEL, edgecolor=GRID, labelcolor=MUT, fontsize=8.4, ncol=2, handlelength=1.1, columnspacing=1.0)

fig.text(0.045, 0.015, "Weights: utility 30 · live 20 · feasible 20 · truth 15 · freshness 15.  Tier is not pure score: P0 is the smallest rubric-protecting set; voice Q&A (F9) is P0 for Sarvam depth. Feature scores are planning judgments, not a re-run of the idea council (Pagar 8.55/10).", color=MUT, fontsize=8.8, ha="left")

ts = datetime.datetime.now(datetime.UTC).strftime("%Y%m%d-%H%M%S")
out = f"feature-scorecard-{ts}.png"
plt.savefig(out, dpi=110, facecolor=BG)
print("written", out)
