import type { ScanData, ScanResult } from "./types";
import { BRAND_MARK_DATA_URL } from "./brandMark";
import { REGIONS } from "./regions";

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
       border-bottom:3px solid #10b981;color:#fff;display:flex;align-items:center;justify-content:flex-start;gap:20px;
       min-height:100px;padding:20px 36px;box-shadow:0 6px 24px rgba(8,21,26,.35);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.brand-left{display:flex;align-items:center;gap:18px;min-width:0}
.brand-mark{width:64px;height:64px;border-radius:14px;flex-shrink:0;border:1px solid rgba(16,185,129,.35);box-shadow:0 0 18px rgba(16,185,129,.35)}
.brand-name{font-size:28px;font-weight:700;letter-spacing:-.5px;line-height:1.2;color:#fff}
.brand-name span{color:#34d399}
.brand-title{font-size:16px;font-weight:600;color:#d1fae5;margin-top:3px}
.brand-sub{font-size:12px;color:#94a3b8;margin-top:2px;overflow-wrap:anywhere}
.brand-pill{margin-left:auto;background:rgba(16,185,129,.12);border:1px solid rgba(52,211,153,.4);border-radius:40px;padding:6px 18px;
            color:#d1fae5;font-size:13px;font-weight:600;display:flex;align-items:center;gap:8px;white-space:nowrap}
.brand-pill strong{font-size:22px;font-weight:700;color:#fff}
.brand-developer{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;justify-content:initial;min-height:120px;padding:24px 32px;gap:24px}
.brand-developer .brand-left{justify-self:start;gap:20px}
.brand-developer .brand-mark{width:72px;height:72px;border-radius:16px}
.brand-developer .brand-name{font-size:34px;letter-spacing:-.7px}
.brand-developer .brand-title{font-size:18px;margin-top:4px}
.brand-developer .brand-sub{font-size:13px;margin-top:3px}
.brand-developer .brand-pill{justify-self:end}
@media (max-width:640px){.brand{flex-direction:column;align-items:flex-start;padding:20px}.brand-developer{display:flex;align-items:flex-start;gap:16px}.brand-developer .brand-pill{margin-left:0}.brand-developer .brand-mark{width:60px;height:60px}.brand-developer .brand-name{font-size:28px}.brand-developer .brand-title{font-size:16px}.brand-developer .brand-sub{font-size:12px}}
`;

function brandHeader(title: string, subtitle: string, score?: number | null) {
  const pill = score === undefined ? "" : `<div class="brand-pill"><span>Score</span><strong>${score ?? "—"}</strong><span style="opacity:.7">/100</span></div>`;
  const headerClass = title === "Developer Report" ? "brand brand-developer" : "brand";
  return `<header class="${headerClass}">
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

const THEME_CSS = `
:root{
  --ink:#0f172a;--text:#1e293b;--muted:#64748b;--faint:#94a3b8;
  --bg:#f3f6f5;--surface:#ffffff;--surface2:#f6f8f8;--border:#e3e9e7;
  --brand:#059669;--brand-strong:#047857;--brand-soft:#ecfdf5;--brand-line:#a7f3d0;
  --critical:#dc2626;--serious:#ea580c;--moderate:#d97706;--minor:#2563eb;
}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);
     color:var(--text);font-size:13px;line-height:1.5;-webkit-font-smoothing:antialiased;
     -webkit-print-color-adjust:exact;print-color-adjust:exact}
a{color:var(--brand-strong);text-decoration:none}
.wrap{max-width:1120px;margin:0 auto;padding:32px 36px 56px}
.meta-row{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:32px}
.meta-chip{background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:6px 14px;
           font-size:12px;color:var(--muted);display:flex;align-items:center;gap:6px;max-width:100%;overflow-wrap:anywhere}
.meta-chip strong{color:var(--ink);font-weight:600}
.meta-chip::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--brand);flex-shrink:0}
.sec{margin-bottom:32px}
.sec-head{font-size:15px;font-weight:700;color:var(--ink);margin-bottom:16px;display:flex;align-items:center;gap:10px;letter-spacing:-.2px}
.sec-head::before{content:"";width:4px;height:18px;border-radius:4px;background:linear-gradient(180deg,#34d399,var(--brand-strong))}
.sec-head .hint{font-size:12px;font-weight:400;color:var(--faint);margin-left:auto}
.panel{background:var(--surface);border:1px solid var(--border);border-radius:16px;box-shadow:0 1px 2px rgba(15,23,42,.04),0 8px 24px -12px rgba(15,23,42,.08)}
.stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.stat{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px;position:relative;overflow:hidden;
      box-shadow:0 1px 2px rgba(15,23,42,.04);transition:transform .2s,box-shadow .2s;break-inside:avoid}
.stat:hover{transform:translateY(-2px);box-shadow:0 10px 24px -12px rgba(15,23,42,.18)}
.stat::before{content:"";position:absolute;inset:0 auto 0 0;width:3px;background:var(--c,var(--brand))}
.stat-lbl{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.stat-val{font-size:28px;font-weight:700;line-height:1.2;color:var(--c,var(--ink));margin-top:6px;letter-spacing:-.5px}
.stat-note{font-size:11px;color:var(--faint);margin-top:2px}
.bar{height:6px;border-radius:999px;background:var(--surface2);margin-top:12px;overflow:hidden}
.bar span{display:block;height:100%;border-radius:999px;background:var(--c,var(--brand))}
.badge{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap;
       color:var(--c);background:color-mix(in srgb,var(--c) 10%,#fff);border:1px solid color-mix(in srgb,var(--c) 28%,#fff)}
.badge::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--c)}
.badge-critical{--c:var(--critical)}.badge-serious{--c:var(--serious)}.badge-moderate{--c:var(--moderate)}.badge-minor{--c:var(--minor)}
.footer{margin-top:40px;padding-top:20px;border-top:1px solid var(--border);font-size:11px;color:var(--faint);
        display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.footer strong{color:var(--muted);font-weight:600}
.footer strong span{color:var(--brand)}
.regional-intro{padding:16px 18px;background:var(--brand-soft);border:1px solid var(--brand-line);border-radius:14px;margin-bottom:12px}
.regional-intro strong{display:block;color:#134e4a;font-size:14px;margin-bottom:3px}
.regional-intro p{color:#33635e;font-size:12px;line-height:1.6}
.regional-table{width:100%;border-collapse:collapse}
.regional-table th{padding:10px 14px;text-align:left;background:var(--surface2);color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid var(--border)}
.regional-table td{padding:11px 14px;color:#334155;font-size:12px;vertical-align:top;border-bottom:1px solid #eef2f1}
.regional-table tr:last-child td{border-bottom:none}
.regional-status{display:inline-flex;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap}
.regional-finding{color:#be123c;background:#fff1f2;border:1px solid #fecdd3}.regional-risk{color:#b45309;background:#fffbeb;border:1px solid #fde68a}.regional-pass{color:#047857;background:#ecfdf5;border:1px solid #a7f3d0}
.audit-summary{padding:18px 20px;border-radius:16px;border:1px solid var(--brand-line);background:linear-gradient(135deg,var(--brand-soft),#f0fdfa);margin-bottom:32px;break-inside:avoid}
.audit-summary.has-findings{border-color:#fde68a;background:linear-gradient(135deg,#fffbeb,#fff7ed)}
.audit-summary-title{font-size:15px;font-weight:700;color:#134e4a;margin-bottom:5px}
.audit-summary.has-findings .audit-summary-title{color:#92400e}
.audit-summary-copy{font-size:12px;color:#33635e;line-height:1.65;max-width:900px}
.audit-summary.has-findings .audit-summary-copy{color:#7c4a1d}
.audit-checks{display:flex;flex-wrap:wrap;gap:7px;margin-top:12px}
.audit-check{padding:5px 9px;border-radius:8px;background:rgba(16,185,129,.1);color:#047857;border:1px solid rgba(16,185,129,.2);font-size:11px;font-weight:600}
.audit-summary.has-findings .audit-check{background:rgba(217,119,6,.08);color:#92400e;border-color:rgba(217,119,6,.2)}
@media (max-width:640px){.wrap{padding:24px 16px 40px}}
@media print{body{background:#fff}.wrap{padding:24px 0 0}.stat,.panel{box-shadow:none}.stat:hover{transform:none}}
${BRAND_CSS}
`;

function footer(kind: string) {
  return `<div class="footer"><strong>Generated by Intell<span>ADA</span></strong><span>${esc(kind)} &middot; ${fmtDate(new Date().toISOString())}</span></div>`;
}

const pct = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

function severityStats(counts: Record<ImpactLevel, number>) {
  const total = counts.critical + counts.serious + counts.moderate + counts.minor;
  return (Object.keys(impactMeta) as ImpactLevel[]).map(lvl => {
    const m = impactMeta[lvl];
    return `<div class="stat" style="--c:${m.color}">
      <div class="stat-lbl">${m.label}</div>
      <div class="stat-val">${counts[lvl]}</div>
      <div class="stat-note">${pct(counts[lvl], total)}% of issues</div>
      <div class="bar"><span style="width:${pct(counts[lvl], total)}%"></span></div>
    </div>`;
  }).join("");
}

function auditSummary(scanData: ScanData, totalIssues: number): string {
  const regionalIssues = scanData.scan.scan_mode === "regional"
    ? (scanData.advanced ?? []).filter((finding) => finding.status === "finding" || finding.status === "potential_risk").length
    : 0;
  const clean = totalIssues === 0 && regionalIssues === 0;
  const regionalChecks = scanData.scan.scan_mode === "regional"
    ? '<span class="audit-check">Regional structure checks</span>'
    : "";
  const title = clean ? "No automated accessibility issues found" : "Automated accessibility issues identified";
  const copy = clean
    ? `IntellADA tested ${scanData.scan.pages_scanned} page${scanData.scan.pages_scanned !== 1 ? "s" : ""} for barriers aligned with ADA and WCAG Level A and AA success criteria. No automated issues were found in the tested pages. This report is an automated assessment, not a legal compliance certification.`
    : `IntellADA tested ${scanData.scan.pages_scanned} page${scanData.scan.pages_scanned !== 1 ? "s" : ""} for barriers aligned with ADA and WCAG Level A and AA success criteria. The findings in this report identify issues that should be reviewed and addressed.`;
  return `<div class="audit-summary${clean ? "" : " has-findings"}">
    <div class="audit-summary-title">${title}</div>
    <p class="audit-summary-copy">${copy}</p>
    <div class="audit-checks">
      <span class="audit-check">Images and alternative text</span>
      <span class="audit-check">Form labels</span>
      <span class="audit-check">Link and button names</span>
      <span class="audit-check">Page language and titles</span>
      <span class="audit-check">Headings and landmarks</span>
      <span class="audit-check">Tables and ARIA references</span>
      ${regionalChecks}
    </div>
  </div>`;
}

function regionalSection(scanData: ScanData): string {
  if (scanData.scan.scan_mode !== "regional" || !scanData.scan.region) return "";
  const region = REGIONS.find((item) => item.id === scanData.scan.region);
  if (!region) return "";
  const findings = (scanData.advanced ?? []).filter((finding) => finding.status !== "manual_review");
  const statusMeta: Record<string, { label: string; className: string }> = {
    finding: { label: "Finding", className: "regional-finding" },
    potential_risk: { label: "Potential Risk", className: "regional-risk" },
    pass: { label: "Pass", className: "regional-pass" },
  };
  const counts = findings.reduce<Record<string, number>>((acc, finding) => {
    acc[finding.status] = (acc[finding.status] ?? 0) + 1;
    return acc;
  }, {});
  const rows = findings.map((finding) => {
    const meta = statusMeta[finding.status] ?? statusMeta.potential_risk;
    return `<tr><td><strong>${esc(finding.title)}</strong><br><span style="color:var(--muted)">WCAG ${esc(finding.wcag)}</span></td><td><span class="regional-status ${meta.className}">${meta.label}</span></td><td>${esc(finding.message)}</td><td>${esc(finding.selector || finding.element || "—")}</td></tr>`;
  }).join("");
  return `<div class="sec">
    <div class="sec-head">Regional compliance <span class="hint">${esc(region.label)}</span></div>
    <div class="regional-intro"><strong>${esc(region.framework)}</strong><p>${esc(region.meaning)} Reference: ${esc(region.reference)}</p></div>
    <div class="stat-grid">
      <div class="stat" style="--c:var(--critical)"><div class="stat-lbl">Findings</div><div class="stat-val">${counts.finding ?? 0}</div><div class="stat-note">technical issues detected</div></div>
      <div class="stat" style="--c:var(--moderate)"><div class="stat-lbl">Potential risks</div><div class="stat-val">${counts.potential_risk ?? 0}</div><div class="stat-note">need human review</div></div>
      <div class="stat" style="--c:var(--brand)"><div class="stat-lbl">Checks passed</div><div class="stat-val">${counts.pass ?? 0}</div><div class="stat-note">regional indicators</div></div>
    </div>
    <div class="panel sev-wrap"><table class="regional-table"><thead><tr><th>Check</th><th>Status</th><th>Meaning</th><th>Target</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No regional findings were recorded.</td></tr>'}</tbody></table></div>
  </div>`;
}

function scoreRing(score: number | null) {
  const c = scoreColor(score);
  const r = 52, len = 2 * Math.PI * r;
  const filled = score === null ? 0 : (Math.max(0, Math.min(100, score)) / 100) * len;
  return `<div class="ring">
    <svg viewBox="0 0 128 128" width="148" height="148" aria-hidden="true">
      <circle cx="64" cy="64" r="${r}" fill="none" stroke="#e8eeec" stroke-width="12"/>
      <circle cx="64" cy="64" r="${r}" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"
        stroke-dasharray="${filled.toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 64 64)"/>
    </svg>
    <div class="ring-val"><strong style="color:${c}">${score ?? "--"}</strong><span>out of 100</span></div>
  </div>`;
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
        <td style="font-weight:600;color:var(--ink)">${esc(r.title)}</td>
        <td><span class="badge badge-${lvl}">${lbl}</span></td>
        <td><span class="el-code" title="${esc(r.el)}">${esc(elShort)}</span></td>
        <td style="color:#475569">${esc(r.fix)}</td>
        <td><span class="status-open">Open</span></td>
      </tr>`;
    }).join("");

    return `<div class="page-block panel">
      <div class="page-head">
        <div class="page-num">${idx}</div>
        <div class="page-info">
          <a class="page-title-link" href="${esc(page.url)}" target="_blank" rel="noopener">${esc(page.title)}</a>
          <a class="page-url-link" href="${esc(page.url)}" target="_blank" rel="noopener">${esc(page.url)}</a>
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
  }).join("") || `<div class="panel empty">No ADA accessibility issues were detected on any scanned page.</div>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Developer Report — ${esc(domain)}</title>
<style>
${THEME_CSS}
/* ── Page block ── */
.page-block{margin-bottom:16px;overflow:hidden;break-inside:avoid}
.page-head{padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.page-num{width:30px;height:30px;border-radius:10px;background:var(--brand-soft);color:var(--brand-strong);border:1px solid var(--brand-line);
          font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.page-info{flex:1;min-width:0}
.page-title-link{font-size:14px;font-weight:600;color:var(--ink);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:color .15s}
.page-title-link:hover{color:var(--brand-strong)}
.page-url-link{font-size:11px;color:var(--muted);font-family:"SF Mono",Menlo,Monaco,monospace;display:block;margin-top:2px;
               white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:color .15s}
.page-url-link:hover{color:var(--brand-strong);text-decoration:underline}
.page-badges{display:flex;align-items:center;gap:8px;margin-left:auto;flex-shrink:0}
.issues-count{font-size:11px;font-weight:600;color:var(--ink);background:var(--surface2);border:1px solid var(--border);padding:3px 10px;border-radius:999px}
.score-badge{font-size:11px;font-weight:600;padding:3px 10px;border-radius:999px;border:1px solid}

/* ── Issues table ── */
.issues-wrap{overflow-x:auto}
.issues-table{width:100%;border-collapse:collapse;min-width:700px}
.issues-table thead th{padding:10px 18px;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);
                        background:var(--surface2);text-align:left;border-bottom:1px solid var(--border);white-space:nowrap}
.issues-table tbody td{padding:12px 18px;font-size:12px;color:#334155;border-bottom:1px solid #eef2f1;vertical-align:top;transition:background .12s}
.issues-table tbody tr:hover td{background:var(--brand-soft)}
.issues-table tbody tr:last-child td{border-bottom:none}
.el-code{font-family:"SF Mono",Menlo,Monaco,Consolas,monospace;font-size:10px;color:#334155;background:var(--surface2);
         padding:4px 8px;border-radius:6px;display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:1px solid var(--border)}
.status-open{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;color:#92400e;background:#fffbeb;border:1px solid #fde68a}
.empty{padding:32px;text-align:center;color:var(--muted)}

/* ── Pagination ── */
.pagination{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 20px;margin-top:20px}
.page-info-text{font-size:12px;color:var(--muted)}
.page-info-text strong{color:var(--ink)}
.pag-btns{display:flex;gap:8px;align-items:center}
.pag-btn{padding:7px 16px;border-radius:10px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid var(--border);
         background:var(--surface);color:var(--text);transition:all .15s}
.pag-btn:hover:not(:disabled){border-color:var(--brand);color:var(--brand-strong)}
.pag-btn:disabled{opacity:.4;cursor:not-allowed}
.pag-btn.primary{background:var(--brand);color:#fff;border-color:var(--brand)}
.pag-btn.primary:hover:not(:disabled){background:var(--brand-strong);color:#fff}
.pag-dots{display:flex;gap:6px;align-items:center}
.dot{width:8px;height:8px;border-radius:999px;background:var(--border);cursor:pointer;transition:all .2s}
.dot.active{background:var(--brand);width:20px}
@media print{.pagination{display:none}.page-block{display:block!important}}
</style>
</head>
<body>

${brandHeader("Developer Report", "Technical accessibility audit report", scan.score)}

<div class="wrap">
  <div class="meta-row">
    <div class="meta-chip"><strong>Website</strong> ${esc(domain)}</div>
    <div class="meta-chip"><strong>Generated</strong> ${fmtDate(new Date().toISOString())}</div>
    <div class="meta-chip"><strong>Pages scanned</strong> ${totalPagesScanned}</div>
    <div class="meta-chip"><strong>Pages with issues</strong> ${totalPages}</div>
  </div>

  <div class="sec">
    <div class="sec-head">Summary</div>
    <div class="stat-grid">
      <div class="stat" style="--c:var(--brand)"><div class="stat-lbl">Pages</div><div class="stat-val">${totalPagesScanned}</div><div class="stat-note">${totalPages} with issues</div></div>
      <div class="stat" style="--c:var(--ink)"><div class="stat-lbl">Total issues</div><div class="stat-val">${totalIssues}</div><div class="stat-note">across all pages</div></div>
      ${severityStats(counts)}
    </div>
  </div>

  ${auditSummary(scanData, totalIssues)}

  ${regionalSection(scanData)}

  <div class="sec-head">Page-wise issues<span class="hint">${totalPages} page${totalPages !== 1 ? "s" : ""}</span></div>
  <div class="pages-section" id="pages-container">${pagesHtml}</div>

  ${totalPages > 4 ? `<div class="pagination panel" id="pagination">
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

  ${footer("Developer Report")}
</div>

</body>
</html>`;

  const slug = domain.replace(/[^a-z0-9]/gi,"-").slice(0,40);
  downloadHtml(html, `developer-report-${slug}.html`);
}

export function generateClientReport(scanData: ScanData) {
  const { scan, results } = scanData;
  const counts: Record<ImpactLevel, number> = { critical:0, serious:0, moderate:0, minor:0 };
  results.forEach(r => { const k = r.impact as ImpactLevel; if (k in counts) counts[k]++; });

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

  const severityDesc: Record<ImpactLevel, string> = {
    critical: "Prevents access to core functionality",
    serious: "Major barriers for assistive technology users",
    moderate: "Partial barriers affecting usability",
    minor: "Minor inconveniences for some users",
  };
  const recTone = ["var(--critical)", "var(--serious)", "var(--moderate)", "var(--brand)"];
  const recColors = recs.map(r =>
    r.title.startsWith("Address Critical") ? recTone[0] : r.title.startsWith("Fix Serious") ? recTone[1] : r.title.startsWith("Improve") ? recTone[2] : recTone[3]);

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Client Report — ${esc(scan.url)}</title>
    <style>${THEME_CSS}
.overview{display:grid;grid-template-columns:minmax(260px,1fr) 2fr;gap:16px}
.score-card{padding:24px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px}
.ring{position:relative;width:148px;height:148px}
.ring-val{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.ring-val strong{font-size:38px;font-weight:700;line-height:1.1;letter-spacing:-1px}
.ring-val span{font-size:11px;color:var(--faint)}
.score-tag{font-size:12px;font-weight:600;padding:4px 12px;border-radius:999px;color:var(--c);background:color-mix(in srgb,var(--c) 10%,#fff);border:1px solid color-mix(in srgb,var(--c) 28%,#fff)}
.score-copy{font-size:12px;color:var(--muted);max-width:280px}
.overview .stat-grid{grid-template-columns:repeat(2,1fr);align-content:start}
.sev-table{width:100%;border-collapse:collapse}
.sev-table th{padding:10px 18px;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);background:var(--surface2);text-align:left;border-bottom:1px solid var(--border)}
.sev-table td{padding:12px 18px;font-size:12px;color:#334155;border-bottom:1px solid #eef2f1}
.sev-table tr:last-child td{border-bottom:none}
.sev-table td.num{font-weight:700;color:var(--ink);font-size:14px}
.sev-wrap{overflow:hidden;margin-top:12px}
.recs{display:grid;gap:10px}
.rec{display:flex;gap:14px;align-items:flex-start;padding:16px 18px;break-inside:avoid}
.rec-n{width:30px;height:30px;border-radius:10px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;
       color:var(--c);background:color-mix(in srgb,var(--c) 10%,#fff);border:1px solid color-mix(in srgb,var(--c) 28%,#fff)}
.rec-t{font-size:13px;font-weight:600;color:var(--ink);margin-bottom:2px}
.rec-d{font-size:12px;color:var(--muted)}
.concl{padding:20px 22px;border-radius:16px;background:linear-gradient(135deg,var(--brand-soft),#f0fdfa);border:1px solid var(--brand-line);
       font-size:13px;color:#134e4a;line-height:1.7;position:relative;padding-left:26px;break-inside:avoid}
.concl::before{content:"";position:absolute;left:0;top:16px;bottom:16px;width:4px;border-radius:0 4px 4px 0;background:var(--brand)}
@media (max-width:760px){.overview{grid-template-columns:1fr}}
    </style></head><body>
    ${brandHeader("Executive Summary", `Prepared for ${scan.url}`)}
    <div class="wrap">
      <div class="meta-row">
        <div class="meta-chip"><strong>Website</strong> ${esc(scan.url)}</div>
        <div class="meta-chip"><strong>Scanned</strong> ${fmtDate(scan.created_at)}</div>
        <div class="meta-chip"><strong>Pages</strong> ${scan.pages_scanned}</div>
        <div class="meta-chip"><strong>Issues</strong> ${scan.total_violations}</div>
      </div>

      <div class="sec">
        <div class="sec-head">Accessibility overview</div>
        <div class="overview">
          <div class="panel score-card">
            ${scoreRing(scan.score)}
            <span class="score-tag" style="--c:${scoreColor(scan.score)}">${scoreLabel(scan.score)}</span>
            <p class="score-copy">This score reflects how well the website conforms to WCAG (Web Content Accessibility Guidelines) standards.</p>
          </div>
          <div class="stat-grid">
            <div class="stat" style="--c:var(--brand)"><div class="stat-lbl">Compliance rate</div><div class="stat-val">${compliancePct}%</div><div class="stat-note">of checks passed</div><div class="bar"><span style="width:${compliancePct}%"></span></div></div>
            <div class="stat" style="--c:var(--critical)"><div class="stat-lbl">Total issues</div><div class="stat-val">${scan.total_violations}</div><div class="stat-note">need attention</div></div>
            <div class="stat" style="--c:var(--brand-strong)"><div class="stat-lbl">Checks passed</div><div class="stat-val">${scan.total_passes}</div><div class="stat-note">out of ${totalChecks}</div></div>
            <div class="stat" style="--c:var(--ink)"><div class="stat-lbl">Pages tested</div><div class="stat-val">${scan.pages_scanned}</div><div class="stat-note">across the site</div></div>
          </div>
        </div>
      </div>

      ${auditSummary(scanData, counts.critical + counts.serious + counts.moderate + counts.minor)}

      ${regionalSection(scanData)}

      <div class="sec">
        <div class="sec-head">Severity breakdown</div>
        <div class="stat-grid">${severityStats(counts)}</div>
        <div class="panel sev-wrap"><table class="sev-table"><thead><tr><th>Severity</th><th>Count</th><th>What it means</th></tr></thead><tbody>
          ${(Object.keys(impactMeta) as ImpactLevel[]).map(lvl => `<tr><td><span class="badge badge-${lvl}">${impactMeta[lvl].label}</span></td><td class="num">${counts[lvl]}</td><td>${severityDesc[lvl]}</td></tr>`).join("")}
        </tbody></table></div>
      </div>

      <div class="sec">
        <div class="sec-head">Recommendations</div>
        <div class="recs">
          ${recs.map((r, i) => `<div class="panel rec"><div class="rec-n" style="--c:${recColors[i]}">${i + 1}</div><div><div class="rec-t">${esc(r.title)}</div><div class="rec-d">${esc(r.desc)}</div></div></div>`).join("")}
        </div>
      </div>

      <div class="sec">
        <div class="sec-head">Conclusion</div>
        <div class="concl">${esc(conclusion)}</div>
      </div>
      ${footer("Executive Summary")}
    </div>
  </body></html>`;

  const slug = scan.url.replace(/https?:\/\//,"").replace(/[^a-z0-9]/gi,"-").slice(0,40);
  downloadHtml(html, `client-report-${slug}.html`);
}
