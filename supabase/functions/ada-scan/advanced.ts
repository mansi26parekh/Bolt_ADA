// Advanced Accessibility module for Regional Compliance scans.
// Fully independent of the WAVE engine in analysis.ts: it never reads, alters or
// re-scores WAVE results. Outcomes are technical indicators, not legal determinations.
import { parseHTML } from "npm:linkedom@0.18.13";

export type Region = "usa" | "uk" | "eu" | "canada";
export type AdvancedStatus = "pass" | "finding" | "potential_risk" | "manual_review";
export type AdvancedCheck =
  | "duplicate_ids"
  | "heading_structure"
  | "landmarks"
  | "table_headers"
  | "positive_tabindex";

export interface AdvancedFinding {
  checkId: AdvancedCheck;
  status: AdvancedStatus;
  title: string;
  message: string;
  wcag: string;
  element: string | null;
  selector: string | null;
  region: Region;
  framework: string;
  reference: string;
}

export const REGIONAL_FRAMEWORKS: Record<Region, { label: string; framework: string; reference: string }> = {
  usa: {
    label: "United States",
    framework: "ADA (Title II & III) / Section 508",
    reference: "WCAG 2.1 Level AA (DOJ ADA Title II rule); Section 508 incorporates WCAG 2.0 Level AA",
  },
  uk: {
    label: "United Kingdom",
    framework: "Equality Act 2010 / Public Sector Bodies Accessibility Regulations 2018",
    reference: "WCAG 2.2 Level AA (GOV.UK guidance)",
  },
  eu: {
    label: "European Union",
    framework: "European Accessibility Act (Directive (EU) 2019/882) / Web Accessibility Directive",
    reference: "EN 301 549 (incorporates WCAG 2.1 Level AA)",
  },
  canada: {
    label: "Canada",
    framework: "Accessible Canada Act / AODA (Ontario)",
    reference: "CAN/ASC-EN 301 549 (WCAG 2.1 Level AA); AODA references WCAG 2.0 Level AA",
  },
};

export function isRegion(value: unknown): value is Region {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(REGIONAL_FRAMEWORKS, value);
}

const CHECKS: Record<AdvancedCheck, { title: string; wcag: string }> = {
  duplicate_ids: { title: "Duplicate IDs", wcag: "1.3.1 Info and Relationships; 4.1.2 Name, Role, Value (4.1.1 Parsing in WCAG 2.0/2.1)" },
  heading_structure: { title: "Heading Structure", wcag: "1.3.1 Info and Relationships; 2.4.6 Headings and Labels" },
  landmarks: { title: "Landmarks", wcag: "1.3.1 Info and Relationships; 2.4.1 Bypass Blocks" },
  table_headers: { title: "Table Headers", wcag: "1.3.1 Info and Relationships" },
  positive_tabindex: { title: "Positive tabindex / Focus Order", wcag: "2.4.3 Focus Order" },
};

const MAX_PER_CHECK = 20;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "HEAD", "TITLE", "META", "LINK", "SVG", "OPTION"]);

// deno-lint-ignore no-explicit-any
type El = any;

function styleOf(el: El): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = el.getAttribute?.("style");
  if (!raw) return out;
  for (const decl of raw.split(";")) {
    const i = decl.indexOf(":");
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim().toLowerCase();
    const value = decl.slice(i + 1).replace(/!important/i, "").trim().toLowerCase();
    if (prop) out[prop] = value;
  }
  return out;
}

function isHidden(el: El): boolean {
  for (let node = el; node && node.tagName; node = node.parentElement) {
    if (SKIP_TAGS.has(node.tagName.toUpperCase())) return true;
    if (node.hasAttribute("hidden")) return true;
    if (node.getAttribute("aria-hidden") === "true") return true;
    const s = styleOf(node);
    if (s.display === "none" || s.visibility === "hidden") return true;
  }
  return false;
}

function snippet(el: El): string {
  const html: string = el.outerHTML || "";
  return html.length > 300 ? html.slice(0, 300) + "…" : html;
}

function selectorFor(el: El): string {
  const parts: string[] = [];
  for (let node = el; node && node.tagName && parts.length < 5; node = node.parentElement) {
    const tag = node.tagName.toLowerCase();
    if (tag === "html" || tag === "body") break;
    const id = node.getAttribute("id");
    if (id && /^[A-Za-z][\w-]*$/.test(id)) { parts.unshift(`${tag}#${id}`); break; }
    const parent = node.parentElement;
    if (parent) {
      const same = Array.from(parent.children as El[]).filter((c: El) => c.tagName === node.tagName);
      parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(node) + 1})` : tag);
    } else {
      parts.unshift(tag);
    }
  }
  return parts.join(" > ");
}

type Emit = (checkId: AdvancedCheck, status: AdvancedStatus, message: string, el?: El, selector?: string) => void;

function checkDuplicateIds(doc: El, emit: Emit) {
  const byId = new Map<string, El[]>();
  for (const el of Array.from(doc.querySelectorAll("[id]")) as El[]) {
    if (el.closest("template")) continue;
    const id = (el.getAttribute("id") || "").trim();
    if (!id) continue;
    const list = byId.get(id);
    if (list) list.push(el); else byId.set(id, [el]);
  }

  const referenced = new Set<string>();
  for (const el of Array.from(doc.querySelectorAll("[for],[aria-labelledby],[aria-describedby],[aria-controls],[aria-owns],[aria-activedescendant],[aria-details],[aria-errormessage],[headers],[list]")) as El[]) {
    for (const attr of ["for", "aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "aria-activedescendant", "aria-details", "aria-errormessage", "headers", "list"]) {
      const v = el.getAttribute(attr);
      if (v) for (const token of v.split(/\s+/)) if (token) referenced.add(token);
    }
  }

  let count = 0;
  for (const [id, els] of byId) {
    if (els.length < 2) continue;
    count++;
    if (count > MAX_PER_CHECK) continue;
    if (referenced.has(id)) {
      emit("duplicate_ids", "finding", `The id "${id}" is used ${els.length} times and is referenced by a label or ARIA attribute, so assistive technology may announce the wrong element.`, els[0], `#${id}`);
    } else {
      emit("duplicate_ids", "potential_risk", `The id "${id}" is used ${els.length} times. It is not referenced by labels or ARIA, but duplicate ids can break in-page links and scripts.`, els[0], `#${id}`);
    }
  }
  if (count === 0) emit("duplicate_ids", "pass", "Every id on the page is unique.");
}

function headingLevel(el: El): number {
  const m = /^H([1-6])$/.exec(el.tagName.toUpperCase());
  if (m) return Number(m[1]);
  const level = parseInt(el.getAttribute("aria-level") || "", 10);
  return level >= 1 && level <= 9 ? level : 2;
}

function checkHeadings(doc: El, emit: Emit) {
  const headings = (Array.from(doc.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=heading]")) as El[])
    .filter((el) => !isHidden(el) && (el.textContent || "").trim().length > 0);

  if (headings.length === 0) {
    emit("heading_structure", "manual_review", "No headings were detected. Confirm whether the page content has sections that should be marked up as headings.");
    return;
  }

  let issues = 0;
  if (!headings.some((el) => headingLevel(el) === 1)) {
    issues++;
    emit("heading_structure", "potential_risk", "The page has headings but no level-1 heading (h1) describing the main content.", headings[0]);
  }

  let prev = 0;
  for (const el of headings) {
    const level = headingLevel(el);
    if (prev > 0 && level > prev + 1) {
      issues++;
      if (issues <= MAX_PER_CHECK) {
        emit("heading_structure", "potential_risk", `Heading level jumps from h${prev} to h${level}, skipping a level. This can make the page outline harder to follow.`, el);
      }
    }
    prev = level;
  }
  if (issues === 0) emit("heading_structure", "pass", `${headings.length} heading${headings.length === 1 ? "" : "s"} found with a logical, unskipped outline.`);
}

function checkLandmarks(doc: El, emit: Emit) {
  const mains = (Array.from(doc.querySelectorAll("main,[role=main]")) as El[]).filter((el) => !isHidden(el));
  if (mains.length === 0) {
    emit("landmarks", "potential_risk", "No main landmark (<main> or role=\"main\") was found, so screen reader users cannot jump directly to the main content.");
  } else if (mains.length > 1) {
    emit("landmarks", "finding", `${mains.length} visible main landmarks were found. A page should expose a single main landmark.`, mains[1]);
  } else {
    emit("landmarks", "pass", "Exactly one main landmark was found.");
  }
}

function checkTables(doc: El, emit: Emit) {
  let dataTables = 0;
  let issues = 0;
  for (const table of Array.from(doc.querySelectorAll("table")) as El[]) {
    const role = (table.getAttribute("role") || "").toLowerCase();
    if (role === "presentation" || role === "none" || isHidden(table)) continue;
    if (table.querySelector("table")) continue;
    const rows = (Array.from(table.querySelectorAll("tr")) as El[]).filter((tr) => tr.closest("table") === table);
    const maxCells = rows.reduce((m, tr) => Math.max(m, tr.querySelectorAll("td,th").length), 0);
    if (rows.length < 2 || maxCells < 2) continue;
    dataTables++;

    const headers = Array.from(table.querySelectorAll("th,[role=columnheader],[role=rowheader]")) as El[];
    if (headers.length === 0) {
      issues++;
      if (issues > MAX_PER_CHECK) continue;
      const clearlyData = Boolean(table.querySelector("caption,thead")) || table.hasAttribute("summary");
      emit(
        "table_headers",
        clearlyData ? "finding" : "potential_risk",
        clearlyData
          ? "This data table has no header cells (<th>), so the relationship between headers and data is not conveyed."
          : "This table looks like it contains data but has no header cells. If it is only used for layout, mark it role=\"presentation\".",
        table,
      );
      continue;
    }

    const headerRows = rows.filter((tr) => tr.querySelector("th")).length;
    const spans = headers.some((th) => Number(th.getAttribute("colspan") || 1) > 1 || Number(th.getAttribute("rowspan") || 1) > 1);
    const complex = headerRows > 1 && spans;
    const associated = headers.every((th) => th.hasAttribute("scope") || th.hasAttribute("id")) ||
      Boolean(table.querySelector("td[headers]"));
    if (complex && !associated) {
      issues++;
      if (issues <= MAX_PER_CHECK) {
        emit("table_headers", "manual_review", "This table has multiple header rows with merged cells. Verify that header-to-data relationships are explicit (scope or headers/id).", table);
      }
    }
  }
  if (issues === 0) {
    emit("table_headers", "pass", dataTables === 0 ? "No data tables were found on this page." : `${dataTables} data table${dataTables === 1 ? "" : "s"} found with header cells.`);
  }
}

function checkTabindex(doc: El, emit: Emit) {
  let count = 0;
  for (const el of Array.from(doc.querySelectorAll("[tabindex]")) as El[]) {
    const raw = (el.getAttribute("tabindex") || "").trim();
    if (!/^\+?\d+$/.test(raw) || parseInt(raw, 10) <= 0 || isHidden(el)) continue;
    count++;
    if (count <= MAX_PER_CHECK) {
      emit("positive_tabindex", "potential_risk", `tabindex="${raw}" forces this element ahead of the natural reading order, which can make keyboard focus order confusing.`, el);
    }
  }
  if (count === 0) emit("positive_tabindex", "pass", "No positive tabindex values were found; focus follows the page order.");
}

export function analyzeAdvanced(html: string, region: Region): AdvancedFinding[] {
  const { document } = parseHTML(html);
  const { framework, reference } = REGIONAL_FRAMEWORKS[region];
  const findings: AdvancedFinding[] = [];
  const emit: Emit = (checkId, status, message, el, selector) => {
    findings.push({
      checkId,
      status,
      title: CHECKS[checkId].title,
      message,
      wcag: CHECKS[checkId].wcag,
      element: el ? snippet(el) : null,
      selector: selector ?? (el ? selectorFor(el) : null),
      region,
      framework,
      reference,
    });
  };

  const runs: [AdvancedCheck, (doc: El, emit: Emit) => void][] = [
    ["duplicate_ids", checkDuplicateIds],
    ["heading_structure", checkHeadings],
    ["landmarks", checkLandmarks],
    ["table_headers", checkTables],
    ["positive_tabindex", checkTabindex],
  ];
  for (const [checkId, run] of runs) {
    try {
      run(document, emit);
    } catch (err) {
      console.error(`Advanced check ${checkId} failed:`, err);
      emit(checkId, "manual_review", "This check could not be completed automatically for this page. Review it manually.");
    }
  }
  return findings;
}
