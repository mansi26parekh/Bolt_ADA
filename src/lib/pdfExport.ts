import type { ScanData, ScanResult } from "./types";
import { BRAND_MARK_DATA_URL } from "./brandMark";

type ImpactLevel = "critical" | "serious" | "moderate" | "minor";

const impactMeta: Record<ImpactLevel, { label: string; color: string }> = {
  critical: { label: "Critical", color: "#dc2626" },
  serious:  { label: "Serious",  color: "#ea580c" },
  moderate: { label: "Moderate", color: "#d97706" },
  minor:    { label: "Minor",    color: "#2563eb" },
};

function esc(s: string): string {
  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function fmtDate(iso: string): string {
  try { return new Date(iso).toLocaleString("en-US", { year:"numeric", month:"long", day:"numeric", hour:"2-digit", minute:"2-digit" }); }
  catch { return iso; }
}

function scoreLabel(s: number | null) {
  if (s === null) return "N/A";
  if (s >= 90) return "Excellent"; if (s >= 80) return "Good";
  if (s >= 60) return "Needs Work"; if (s >= 40) return "Poor";
  return "Critical";
}

function scoreColor(s: number | null) {
  if (s === null) return "#64748b";
  if (s >= 80) return "#059669"; if (s >= 50) return "#d97706";
  return "#dc2626";
}

function downloadHtml(html: string, filename: string) {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const BRAND_CSS = `
.brand{background:radial-gradient(120% 140% at 0% 0%,#123a36 0%,#0c1f25 45%,#08151a 100%);
       border-bottom:3px solid #10b981;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:20px;
       padding:22px 36px;box-shadow:0 6px 24px rgba(8,21,26,.35);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.brand-left{display:flex;align-items:center;gap:16px;min-width:0}
.brand-mark{width:52px;height:52px;border-radius:12px;flex-shrink:0;border:1px solid rgba(16,185,129,.35);box-shadow:0 0 18px rgba(16,185,129,.35)}
.brand-name{font-size:22px;font-weight:700;letter-spacing:-.4px;line-height:1.2;color:#fff}
.brand-name span{color:#34d399}
.brand-title{font-size:13px;font-weight:600;color:#d1fae5;margin-top:2px}
.brand-sub{font-size:11px;color:#94a3b8;margin-top:1px;overflow-wrap:anywhere}
.brand-pill{background:rgba(16,185,129,.12);border:1px solid rgba(52,211,153,.4);border-radius:40px;padding:6px 18px;
            color:#d1fae5;font-size:13px;font-weight:600;display:flex;align-items:center;gap:8px;white-space:nowrap}
.brand-pill strong{font-size:22px;font-weight:700;color:#fff}
@media (max-width:640px){.brand{flex-direction:column;align-items:flex-start;padding:20px}}
`;

function brandHeader(title: string, subtitle: string, score?: number | null) {
  const pill = score === undefined ? "" : `<div class="brand-pill"><span>Score</span><strong>${score ?? "—"}</strong><span style="opacity:.7">/100</span></div>`;
  return `<header class="brand">
  <div class="brand-left">
    <img class="brand-mark" src="${BRAND_MARK_DATA_URL}" alt="IntellADA logo">
    <div>
      <div class="brand-name">Intell<span>ADA</span></div>
      <div class="brand-title">${esc(title)}</div>
      <div class="brand-sub">${esc(subtitle)}</div>
    </div>
  </div>
  ${pill}
</header>`;
}

const BASE_CSS = `
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1e293b;background:#f8fafc;line-height:1.6;padding:40px}
.brand{margin:-40px -40px 28px}
.meta{display:flex;gap:20px;flex-wrap:wrap;padding:14px 18px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:28px;font-size:12px;color:#64748b}
.meta strong{color:#1e293b}
.sec{margin-bottom:28px}
.sec h2{font-size:15px;font-weight:700;color:#0f172a;margin-bottom:14px;padding-bottom:8px;border-bottom:2px solid #e2e8f0}
.score-box{display:inline-flex;flex-direction:column;align-items:center;padding:20px 32px;border-radius:14px;border:2px solid;margin-bottom:18px}
.score-val{font-size:40px;font-weight:800;line-height:1}
.score-lbl{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#64748b;margin-top:4px}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px}
.card{padding:14px;border-radius:10px;border:1px solid #e2e8f0;background:#fff}
.card-val{font-size:26px;font-weight:700}
.card-lbl{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.04em;margin-top:2px}
table{width:100%;border-collapse:collapse}
th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#64748b;padding:8px 10px;border-bottom:2px solid #e2e8f0}
td{padding:9px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;vertical-align:top}
.badge{display:inline-block;padding:2px 8px;border-radius:5px;font-size:10px;font-weight:600;color:#fff;white-space:nowrap}
.pg-sec{margin-bottom:22px;break-inside:avoid}
.pg-sec h3{font-size:13px;font-weight:600;color:#1e293b;margin-bottom:10px}
.pg-url{font-size:11px;color:#64748b;font-weight:400}
.vrow{padding:10px 14px;border-radius:8px;border:1px solid #e2e8f0;border-left:4px solid;background:#fff;margin-bottom:7px}
.vtitle{font-size:13px;font-weight:600;color:#1e293b}
.vdesc{font-size:12px;color:#475569;margin:4px 0}
.vcode{font-family:"SF Mono",Monaco,Consolas,monospace;font-size:10px;color:#64748b;background:#f1f5f9;padding:5px 8px;border-radius:5px;display:block;margin-bottom:5px;word-break:break-all;max-height:56px;overflow:hidden}
.inspect{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:600;color:#2563eb;text-decoration:none;padding:2px 9px;border-radius:5px;border:1px solid #bfdbfe;background:#eff6ff}
.rec{padding:11px 15px;border-radius:8px;background:#eff6ff;border:1px solid #bfdbfe;margin-bottom:8px}
.rec-t{font-size:13px;font-weight:600;color:#1e40af;margin-bottom:3px}
.rec-d{font-size:12px;color:#475569}
.concl{padding:18px 22px;border-radius:10px;background:#fff;border:1px solid #e2e8f0;font-size:13px;color:#475569;line-height:1.7}
.footer{margin-top:36px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;text-align:center}
@media print{body{padding:20px}.brand{margin:-20px -20px 24px}.pg-sec{break-inside:avoid}}
${BRAND_CSS}
`;

function metaBar(scan: ScanData["scan"]) {
  return `<div class="meta">
    <span><strong>URL:</strong> ${esc(scan.url)}</span>
    <span><strong>Date:</strong> ${fmtDate(scan.created_at)}</span>
    <span><strong>Pages:</strong> ${scan.pages_scanned}</span>
    <span><strong>Violations:</strong> ${scan.total_violations}</span>
  </div>`;
}

function scoreBox(score: number | null) {
  const c = scoreColor(score);
  return `<div class="score-box" style="border-color:${c}">
    <span class="score-val" style="color:${c}">${score ?? "--"}</span>
    <span class="score-lbl">${scoreLabel(score)}</span>
  </div>`;
}

function severityGrid(counts: Record<ImpactLevel, number>) {
  return `<div class="grid4">${(Object.keys(impactMeta) as ImpactLevel[]).map(lvl => {
    const m = impactMeta[lvl];
    return `<div class="card" style="border-left:4px solid ${m.color}">
      <div class="card-val" style="color:${m.color}">${counts[lvl]}</div>
      <div class="card-lbl">${m.label}</div>
    </div>`;
  }).join("")}</div>`;
}

// Map common axe rule IDs to actionable developer fix suggestions
const RULE_FIXES: Record<string, string> = {
  "image-alt": "Add descriptive alt attribute to <img> element",
  "label": "Associate a <label> with the form control using for/id or aria-label",
  "color-contrast": "Increase text-to-background color contrast ratio to ≥ 4.5:1",
  "link-name": "Add descriptive text or aria-label to the anchor element",
  "button-name": "Add visible text or aria-label to the button element",
  "html-has-lang": "Add lang attribute to <html> element (e.g. lang=\"en\")",
  "document-title": "Add a descriptive <title> element inside <head>",
  "frame-title": "Add a title attribute to all <iframe> and <frame> elements",
  "duplicate-id": "Ensure all id attribute values are unique within the document",
  "aria-roles": "Use a valid WAI-ARIA role value on the element",
  "aria-required-attr": "Add all required ARIA attributes for this role",
  "aria-valid-attr-value": "Fix the ARIA attribute value to match the expected type",
  "landmark-one-main": "Add a <main> landmark to the page structure",
  "region": "Wrap content in landmark regions (main, nav, header, footer)",
  "skip-link": "Add a skip-navigation link as the first focusable element",
  "tabindex": "Remove tabindex > 0; use tabindex=\"0\" or \"-1\" only",
  "heading-order": "Use heading levels in sequential order (h1→h2→h3…)",
  "list": "Ensure list children are only <li>, <script>, or <template> elements",
  "listitem": "Place <li> elements only inside <ul> or <ol>",
  "td-headers-attr": "Ensure all td headers attributes reference existing th ids",
  "th-has-data-cells": "Ensure each <th> has associated data cells",
  "select-name": "Add aria-label or <label> to <select> element",
  "select-missing-label": "Add aria-label or <label> to <select> element",
  "label-title": "Replace title-only label with a proper <label>, aria-label, or aria-labelledby",
  "input-image-alt": "Add alt attribute to <input type=\"image\">",
  "object-alt": "Add body text or title attribute to <object> element",
  "video-caption": "Add captions track to <video> element",
  "audio-caption": "Add captions or transcript to <audio> element",
  "meta-refresh": "Do not use <meta http-equiv=\"refresh\"> for automatic redirects",
  "meta-viewport": "Remove user-scalable=no from viewport meta tag",
  "focus-order-semantics": "Ensure interactive elements receive focus in a logical order",
  "scrollable-region-focusable": "Make scrollable region focusable with tabindex=\"0\"",
};

function suggestedFix(result: ScanResult): string {
  if (RULE_FIXES[result.rule_id]) return RULE_FIXES[result.rule_id];
  // Fallback: strip the axe description prefix and return it
  const d = result.description || "";
  return d.length > 90 ? d.slice(0, 87) + "…" : d || "Review and remediate per WCAG guidelines";
}

export function generateDeveloperReport(scanData: ScanData) {
  const { scan, pages, results } = scanData;

  const counts: Record<ImpactLevel, number> = { critical:0, serious:0, moderate:0, minor:0 };
  results.forEach(r => {
    const k = r.impact as ImpactLevel;
    if (k in counts) counts[k]++;
  });
  const totalIssues = counts.critical + counts.serious + counts.moderate + counts.minor;
  const totalPagesScanned = pages.length || scan.pages_scanned;

  // Derive pages from actual results (robust against stale violation_count)
  const pageMap = new Map<string, {
    url: string;
    title: string;
    score: number | null;
    count: number;
    rows: Array<{ title: string; impact: ImpactLevel; el: string; selector: string; desc: string; fix: string; pageUrl: string }>;
  }>();
  const pageById = new Map(pages.map(p => [p.id, p]));
  results.forEach(r => {
    let entry = pageMap.get(r.page_id);
    if (!entry) {
      const pg = pageById.get(r.page_id);
      entry = {
        url:   pg?.url || "",
        title: pg?.title || pg?.url || r.page_id,
        score: pg?.score ?? null,
        count: 0,
        rows: [],
      };
      pageMap.set(r.page_id, entry);
    }
    const lvl = (r.impact as ImpactLevel) || "moderate";
    const el = r.element ? r.element.replace(/\s+/g," ").trim() : r.selector || "";
    entry.rows.push({
      title:    r.title,
      impact:   lvl,
      el,
      selector: r.selector || "",
      desc:     r.description || "",
      fix:      suggestedFix(r),
      pageUrl:  entry.url,
    });
    entry.count++;
  });
  const pagesWithIssues = Array.from(pageMap.values()).filter(p => p.url);
  const domain = scan.url.replace(/https?:\/\//,"").replace(/\/.*$/,"");
  const totalPages = pagesWithIssues.length;

  // Pre-render all page blocks as static HTML (visible without JavaScript)
  const scoreColorTs = (s: number | null): string => {
    if (s === null || s === undefined) return "#64748b";
    if (s >= 80) return "#059669"; if (s >= 50) return "#d97706"; return "#dc2626";
  };

  const pagesHtml = pagesWithIssues.map((page, pi) => {
    const idx = pi + 1;
    const sc = page.score;
    const scColor = scoreColorTs(sc);
    const scTxt = sc !== null && sc !== undefined ? `${sc}/100` : "N/A";

    const rowsHtml = page.rows.map((r) => {
      const lvl = r.impact;
      const lbl = impactMeta[lvl]?.label || lvl;
      const elShort = r.el ? (r.el.length > 80 ? r.el.slice(0, 80) + "\u2026" : r.el) : "\u2014";
      return `<tr>
        <td style="font-weight:600;color:#1e293b">${esc(r.title)}</td>
        <td><span class="badge badge-${lvl}">${lbl}</span></td>
        <td><span class="el-code" title="${esc(r.el)}">${esc(elShort)}</span></td>
        <td style="color:#475569">${esc(r.fix)}</td>
        <td><span class="status-open">Open</span></td>
      </tr>`;
    }).join("");

    return `<div class="page-block">
      <div class="page-head">
        <div class="page-num">${idx}</div>
        <div class="page-info">
          <a class="page-url-link" href="${esc(page.url)}" target="_blank">${esc(page.url)}</a>
          <a class="page-title-link" href="${esc(page.url)}" target="_blank">${esc(page.title)}</a>
        </div>
        <div class="page-badges">
          <span class="issues-count">${page.count} issue${page.count !== 1 ? "s" : ""}</span>
          <span class="score-badge" style="color:${scColor};border-color:${scColor};background:${scColor}18">${scTxt}</span>
        </div>
      </div>
      <div class="issues-wrap">
        <table class="issues-table"><thead><tr>
          <th style="width:25%">Issue</th>
          <th style="width:12%">Severity</th>
          <th style="width:25%">Affected Element</th>
          <th style="width:28%">Suggested Fix</th>
          <th style="width:10%">Status</th>
        </tr></thead><tbody>${rowsHtml}</tbody></table>
      </div>
    </div>`;
  }).join("") || "<p style='color:#64748b;padding:12px'>No violations detected.</p>";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Developer Report — ${esc(domain)}</title>
<style>
:root{
  --bg:#edf2f9;--surface:#ffffff;--surface2:#f1f6fc;--border:#d0dcea;
  --blue:#1d4ed8;--blue-light:#dbeafe;--blue-mid:#bfdbfe;
  --text:#1e293b;--muted:#64748b;--faint:#94a3b8;
  --critical:#dc2626;--serious:#ea580c;--moderate:#d97706;--minor:#2563eb;
}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
     background:var(--bg);color:var(--text);font-size:13px;line-height:1.6;min-height:100vh}
a{color:var(--blue);text-decoration:none}

${BRAND_CSS}
/* ── Wrapper ── */
.wrap{max-width:1200px;margin:0 auto;padding:28px 36px 48px}

/* ── Meta row ── */
.meta-row{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:24px}
.meta-chip{background:var(--surface);border:1px solid var(--border);border-radius:8px;
           padding:8px 16px;font-size:12px;color:var(--muted);display:flex;align-items:center;gap:6px}
.meta-chip strong{color:var(--text);font-weight:600}

/* ── Section heading ── */
.sec-head{font-size:16px;font-weight:700;color:var(--blue);
          margin-bottom:14px;display:flex;align-items:center;gap:8px}
.sec-head::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,var(--blue-mid),transparent)}

/* ── Summary cards ── */
.summary-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-bottom:30px}
.s-card{background:var(--surface);border:1px solid var(--border);border-radius:10px;
        padding:14px 12px;text-align:center;position:relative;overflow:hidden;
        transition:transform .15s,box-shadow .15s}
.s-card:hover{transform:translateY(-2px);box-shadow:0 6px 20px rgba(0,0,0,.08)}
.s-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px}
.s-card.c-pages::before{background:var(--blue)}
.s-card.c-issues::before{background:#7c3aed}
.s-card.c-critical::before{background:var(--critical)}
.s-card.c-serious::before{background:var(--serious)}
.s-card.c-moderate::before{background:var(--moderate)}
.s-card.c-minor::before{background:var(--minor)}
.s-val{font-size:28px;font-weight:800;line-height:1;margin-bottom:4px}
.s-lbl{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:var(--muted)}

/* ── Pages section ── */
.pages-section{margin-bottom:0}

/* ── Pagination ── */
.pagination{padding:20px 0;display:flex;flex-direction:column;align-items:center;gap:12px}
.page-info-text{font-size:13px;color:var(--muted)}
.pag-btns{display:flex;align-items:center;gap:12px}
.pag-btn{padding:8px 18px;border-radius:8px;border:1px solid var(--border);background:var(--surface);
         font-size:13px;font-weight:600;color:var(--text);cursor:pointer;transition:all .15s}
.pag-btn:hover:not(:disabled){background:var(--blue);color:#fff;border-color:var(--blue)}
.pag-btn:disabled{opacity:.4;cursor:default}
.pag-btn.primary{background:var(--blue);color:#fff;border-color:var(--blue)}
.pag-btn.primary:hover:not(:disabled){opacity:.85}
.pag-dots{display:flex;gap:6px;align-items:center}
.dot{width:8px;height:8px;border-radius:50%;background:var(--border);cursor:pointer;transition:all .15s}
.dot.active{background:var(--blue);transform:scale(1.25)}
.dot:hover{background:var(--blue);opacity:.6}

/* ── Page block ── */
.page-block{background:var(--surface);border:1px solid var(--border);border-radius:12px;
            margin-bottom:16px;overflow:hidden;
            box-shadow:0 2px 8px rgba(0,0,0,.04);transition:box-shadow .2s}
.page-block:hover{box-shadow:0 4px 16px rgba(0,0,0,.09)}

.page-head{padding:13px 18px;background:linear-gradient(90deg,#f0f6ff 0%,#f8fbff 100%);
           border-bottom:1px solid var(--border);display:flex;align-items:center;gap:0;flex-wrap:wrap}
.page-num{width:26px;height:26px;border-radius:50%;background:var(--blue);color:#fff;
          font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;
          flex-shrink:0;margin-right:12px}
.page-info{flex:1;min-width:0}
.page-url-link{font-size:12px;color:var(--muted);font-family:"SF Mono",Menlo,Monaco,monospace;
               display:block;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
               transition:color .15s}
.page-url-link:hover{color:var(--blue);text-decoration:underline}
.page-title-link{font-size:13px;font-weight:700;color:var(--blue);display:block;
                 white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .15s}
.page-title-link:hover{opacity:.75;text-decoration:underline}
.page-badges{display:flex;align-items:center;gap:8px;margin-left:auto;flex-shrink:0;padding-left:12px}
.issues-count{font-size:12px;font-weight:700;color:#fff;background:var(--critical);
              padding:3px 10px;border-radius:20px}
.score-badge{font-size:12px;font-weight:600;padding:3px 10px;border-radius:20px;border:1px solid}

/* ── Issues table ── */
.issues-wrap{overflow-x:auto}
.issues-table{width:100%;border-collapse:collapse;min-width:700px}
.issues-table thead th{padding:9px 14px;font-size:10px;font-weight:700;text-transform:uppercase;
                        letter-spacing:.07em;color:var(--muted);background:var(--surface2);
                        text-align:left;border-bottom:1px solid var(--border);white-space:nowrap}
.issues-table tbody tr{transition:background .12s}
.issues-table tbody tr:hover td{background:#f0f6ff}
.issues-table tbody td{padding:10px 14px;font-size:12px;color:#334155;
                        border-bottom:1px solid #f1f5f9;vertical-align:top}
.issues-table tbody tr:last-child td{border-bottom:none}
.issues-table tbody tr:nth-child(even) td{background:#fafcff}

/* ── Badges ── */
.badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:10px;font-weight:700;
       color:#fff;white-space:nowrap;letter-spacing:.03em}
.badge-critical{background:var(--critical)}
.badge-serious{background:var(--serious)}
.badge-moderate{background:var(--moderate)}
.badge-minor{background:var(--minor)}

/* ── Element code ── */
.el-code{font-family:"SF Mono",Menlo,Monaco,Consolas,monospace;font-size:10px;color:#475569;
         background:#e8f0fb;padding:3px 7px;border-radius:5px;display:block;
         max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
         border:1px solid #ccdaf5;cursor:default}

/* ── Status ── */
.status-open{display:inline-block;padding:3px 10px;border-radius:20px;font-size:10px;
             font-weight:600;color:#92400e;background:#fef3c7;border:1px solid #fde68a}

/* ── Pagination ── */
.pagination{display:flex;align-items:center;justify-content:space-between;
            background:var(--surface);border:1px solid var(--border);border-radius:12px;
            padding:14px 20px;margin-top:20px}
.page-info-text{font-size:13px;color:var(--muted)}
.page-info-text strong{color:var(--text)}
.pag-btns{display:flex;gap:8px;align-items:center}
.pag-btn{padding:7px 18px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;
         border:1px solid var(--border);background:var(--surface);color:var(--text);
         transition:all .15s;display:flex;align-items:center;gap:5px}
.pag-btn:hover:not(:disabled){background:var(--blue);color:#fff;border-color:var(--blue)}
.pag-btn:disabled{opacity:.4;cursor:not-allowed}
.pag-btn.primary{background:var(--blue);color:#fff;border-color:var(--blue)}
.pag-btn.primary:hover:not(:disabled){background:#1e40af}
.pag-dots{display:flex;gap:6px;align-items:center}
.dot{width:8px;height:8px;border-radius:50%;background:var(--border);cursor:pointer;transition:background .15s}
.dot.active{background:var(--blue)}

/* ── Footer ── */
.footer{margin-top:36px;padding-top:16px;border-top:1px solid var(--border);
        font-size:11px;color:var(--faint);text-align:center}
</style>
</head>
<body>

${brandHeader("Developer Report", "Technical accessibility audit report", scan.score)}

<div class="wrap">
  <div class="meta-row">
    <div class="meta-chip"><strong>Website:</strong> ${esc(domain)}</div>
    <div class="meta-chip"><strong>Generated:</strong> ${fmtDate(new Date().toISOString())}</div>
    <div class="meta-chip"><strong>Pages Scanned:</strong> ${totalPagesScanned}</div>
    <div class="meta-chip"><strong>Pages with Issues:</strong> ${totalPages}</div>
  </div>

  <div class="sec-head">Summary</div>
  <div class="summary-grid">
    <div class="s-card c-pages"><div class="s-val" style="color:var(--blue)">${totalPagesScanned}</div><div class="s-lbl">Pages</div></div>
    <div class="s-card c-issues"><div class="s-val" style="color:#7c3aed">${totalIssues}</div><div class="s-lbl">Issues</div></div>
    <div class="s-card c-critical"><div class="s-val" style="color:var(--critical)">${counts.critical}</div><div class="s-lbl">Critical</div></div>
    <div class="s-card c-serious"><div class="s-val" style="color:var(--serious)">${counts.serious}</div><div class="s-lbl">Serious</div></div>
    <div class="s-card c-moderate"><div class="s-val" style="color:var(--moderate)">${counts.moderate}</div><div class="s-lbl">Moderate</div></div>
    <div class="s-card c-minor"><div class="s-val" style="color:var(--minor)">${counts.minor}</div><div class="s-lbl">Minor</div></div>
  </div>

  <div class="sec-head">Page-wise Issues</div>
  <div class="pages-section" id="pages-container">${pagesHtml}</div>

  ${totalPages > 4 ? `<div class="pagination" id="pagination">
    <div class="page-info-text">Showing pages <strong id="pag-from">1</strong>-<strong id="pag-to">${Math.min(4, totalPages)}</strong> of <strong>${totalPages}</strong></div>
    <div class="pag-btns">
      <button class="pag-btn" id="pag-prev" disabled>&larr; Previous</button>
      <div class="pag-dots" id="pag-dots"></div>
      <button class="pag-btn primary" id="pag-next">Next &rarr;</button>
    </div>
  </div>
  <script>
  (function(){
    var PER=4,cur=0;
    var blocks=document.querySelectorAll('#pages-container .page-block');
    var total=blocks.length;
    var pages=Math.ceil(total/PER);
    var prev=document.getElementById('pag-prev');
    var next=document.getElementById('pag-next');
    var dots=document.getElementById('pag-dots');
    var from=document.getElementById('pag-from');
    var to=document.getElementById('pag-to');
    function render(){
      var s=cur*PER,e=Math.min(s+PER,total);
      for(var i=0;i<total;i++) blocks[i].style.display=(i>=s&&i<e)?'':'none';
      from.textContent=s+1;to.textContent=e;
      prev.disabled=cur===0;next.disabled=cur>=pages-1;
      var ds=dots.querySelectorAll('.dot');
      for(var j=0;j<ds.length;j++) ds[j].className=j===cur?'dot active':'dot';
    }
    for(var p=0;p<pages;p++){
      var d=document.createElement('span');d.className=p===0?'dot active':'dot';
      d.setAttribute('data-p',p);
      d.onclick=function(){cur=parseInt(this.getAttribute('data-p'));render();};
      dots.appendChild(d);
    }
    prev.onclick=function(){if(cur>0){cur--;render();}};
    next.onclick=function(){if(cur<pages-1){cur++;render();}};
    render();
  })();
  </script>` : ''}

  <div class="footer">
    Generated by IntellADA &mdash; Developer Report &mdash; ${fmtDate(new Date().toISOString())}
  </div>
</div>

</body>
</html>`;

  const slug = domain.replace(/[^a-z0-9]/gi,"-").slice(0,40);
  downloadHtml(html, `developer-report-${slug}.html`);
}

export function generateClientReport(scanData: ScanData) {
  const { scan, results } = scanData;
  const counts: Record<ImpactLevel, number> = { critical:0, serious:0, moderate:0, minor:0 };
  results.forEach(r => { counts[r.impact as ImpactLevel]++; });

  const totalChecks = scan.total_violations + scan.total_passes;
  const compliancePct = totalChecks > 0 ? Math.round((scan.total_passes / totalChecks) * 100) : 0;

  const recs: {title:string;desc:string}[] = [];
  if (counts.critical > 0) recs.push({ title:"Address Critical Accessibility Barriers", desc:`${counts.critical} critical issue${counts.critical!==1?"s":""} prevent users with disabilities from accessing key functionality. These must be resolved immediately.` });
  if (counts.serious > 0) recs.push({ title:"Fix Serious Accessibility Issues", desc:`${counts.serious} serious issue${counts.serious!==1?"s":""} significantly impact users relying on assistive technologies. Prioritize these next.` });
  if (counts.moderate + counts.minor > 0) recs.push({ title:"Improve Moderate and Minor Issues", desc:`${counts.moderate+counts.minor} moderate/minor issue${counts.moderate+counts.minor!==1?"s":""} affect usability and should be addressed in ongoing accessibility maintenance.` });
  recs.push({ title:"Implement Regular Accessibility Audits", desc:"Schedule periodic scans to catch new issues as content and features evolve." });

  const s = scan.score ?? 0;
  const conclusion = s>=90
    ? "Your website demonstrates excellent accessibility practices and is largely compliant with WCAG standards. Minor refinements will help maintain this high standard."
    : s>=80 ? "Your website shows good accessibility with some areas for improvement. Addressing the identified issues will bring the site closer to full compliance."
    : s>=60 ? "Your website has moderate accessibility but requires meaningful work to meet compliance standards. We recommend prioritizing critical and serious issues."
    : s>=40 ? "Your website has significant accessibility barriers. Immediate action is needed to ensure equal access for all users."
    : "Your website has critical accessibility deficiencies requiring urgent remediation. Users with disabilities may be unable to access key functionality.";

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
    <title>Client Report — ${esc(scan.url)}</title>
    <style>${BASE_CSS}</style></head><body>
    ${brandHeader("Executive Summary", `Prepared for ${scan.url}`)}
    ${metaBar(scan)}
    <div class="sec"><h2>Accessibility Score</h2>
      ${scoreBox(scan.score)}
      <p style="font-size:13px;color:#475569">The overall accessibility score is <strong>${scoreLabel(scan.score)}</strong>. This reflects how well the website conforms to WCAG (Web Content Accessibility Guidelines) standards.</p>
    </div>
    <div class="sec"><h2>Compliance Summary</h2>
      <div class="grid4">
        <div class="card" style="border-left:4px solid #2563eb"><div class="card-val" style="color:#2563eb">${compliancePct}%</div><div class="card-lbl">Compliance Rate</div></div>
        <div class="card" style="border-left:4px solid #dc2626"><div class="card-val" style="color:#dc2626">${scan.total_violations}</div><div class="card-lbl">Total Issues</div></div>
        <div class="card" style="border-left:4px solid #059669"><div class="card-val" style="color:#059669">${scan.total_passes}</div><div class="card-lbl">Checks Passed</div></div>
        <div class="card" style="border-left:4px solid #64748b"><div class="card-val" style="color:#64748b">${scan.pages_scanned}</div><div class="card-lbl">Pages Tested</div></div>
      </div>
    </div>
    <div class="sec"><h2>Severity Overview</h2>
      ${severityGrid(counts)}
      <table><thead><tr><th>Severity</th><th>Count</th><th>Description</th></tr></thead><tbody>
        <tr><td><span class="badge" style="background:#dc2626">Critical</span></td><td>${counts.critical}</td><td>Prevents access to core functionality</td></tr>
        <tr><td><span class="badge" style="background:#ea580c">Serious</span></td><td>${counts.serious}</td><td>Major barriers for assistive technology users</td></tr>
        <tr><td><span class="badge" style="background:#d97706">Moderate</span></td><td>${counts.moderate}</td><td>Partial barriers affecting usability</td></tr>
        <tr><td><span class="badge" style="background:#2563eb">Minor</span></td><td>${counts.minor}</td><td>Minor inconveniences for some users</td></tr>
      </tbody></table>
    </div>
    <div class="sec"><h2>Recommendations</h2>
      ${recs.map(r=>`<div class="rec"><div class="rec-t">${esc(r.title)}</div><div class="rec-d">${esc(r.desc)}</div></div>`).join("")}
    </div>
    <div class="sec"><h2>Conclusion</h2><div class="concl">${esc(conclusion)}</div></div>
    <div class="footer">Generated by IntellADA — Executive Summary — ${fmtDate(new Date().toISOString())}</div>
  </body></html>`;

  const slug = scan.url.replace(/https?:\/\//,"").replace(/[^a-z0-9]/gi,"-").slice(0,40);
  downloadHtml(html, `client-report-${slug}.html`);
}
