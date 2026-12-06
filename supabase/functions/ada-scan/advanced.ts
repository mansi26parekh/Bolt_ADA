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
  | "positive_tabindex"
  | "color_contrast";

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
  color_contrast: { title: "Color Contrast", wcag: "1.4.3 Contrast (Minimum)" },
};

const MAX_PER_CHECK = 20;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "HEAD", "TITLE", "META", "LINK", "SVG", "OPTION"]);

// deno-lint-ignore no-explicit-any
type El = any;

export interface RenderedStyle {
  color: string;
  backgroundColor: string;
  backgroundImage: string;
  fontSize: string;
  fontWeight: string;
  opacity: string;
  display: string;
  visibility: string;
}

const RENDERED_PROPERTIES = [
  "color",
  "background-color",
  "background-image",
  "background",
  "font-size",
  "font-weight",
  "opacity",
  "display",
  "visibility",
] as const;

type CssDeclaration = Record<string, string>;

type CssValue = { value: string; specificity: number; order: number };

function parseDeclarations(raw: string): CssDeclaration {
  const declarations: CssDeclaration = {};
  for (const declaration of raw.split(";")) {
    const separator = declaration.indexOf(":");
    if (separator < 0) continue;
    const property = declaration.slice(0, separator).trim().toLowerCase();
    const value = declaration.slice(separator + 1).replace(/!important/gi, "").trim();
    if (property && value) declarations[property] = value;
  }
  return declarations;
}

function cssSpecificity(selector: string): number {
  const ids = (selector.match(/#[\w-]+/g) || []).length;
  const classes = (selector.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) || []).length;
  const withoutAttributes = selector.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:{1,2}[\w-]+(?:\([^)]*\))?/g, " ");
  const elements = (withoutAttributes.match(/(?:^|[ >+~])([a-zA-Z][\w-]*)/g) || []).length;
  return ids * 10000 + classes * 100 + elements;
}

function parseStylesheet(css: string): Array<{ selector: string; declarations: CssDeclaration; specificity: number; order: number }> {
  const rules: Array<{ selector: string; declarations: CssDeclaration; specificity: number; order: number }> = [];
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rulePattern = /([^{}]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  let order = 0;
  while ((match = rulePattern.exec(source)) !== null) {
    const prelude = match[1].trim();
    if (!prelude || prelude.startsWith("@")) continue;
    const declarations = parseDeclarations(match[2]);
    for (const selector of prelude.split(",")) {
      const cleanSelector = selector.trim();
      if (!cleanSelector || /:(?:hover|focus|active|visited|before|after|first-letter|first-line)\b/i.test(cleanSelector)) continue;
      rules.push({ selector: cleanSelector, declarations, specificity: cssSpecificity(cleanSelector), order: order++ });
    }
  }
  return rules;
}

function defaultDisplay(tagName: string): string {
  return new Set(["ADDRESS", "ARTICLE", "ASIDE", "BLOCKQUOTE", "DIV", "DL", "FIELDSET", "FIGCAPTION", "FIGURE", "FOOTER", "FORM", "H1", "H2", "H3", "H4", "H5", "H6", "HEADER", "HR", "LI", "MAIN", "NAV", "OL", "P", "PRE", "SECTION", "TABLE", "UL"]).has(tagName) ? "block" : "inline";
}

function normalizeCssDeclarations(declarations: CssDeclaration): CssDeclaration {
  const normalized = { ...declarations };
  const background = normalized.background;
  if (background) {
    if (!normalized["background-image"] && /(?:gradient|url\s*\()/i.test(background)) normalized["background-image"] = background.match(/(?:linear|radial|conic)-gradient\([^)]*\)|url\s*\([^)]*\)/i)?.[0] || "none";
    if (!normalized["background-color"]) {
      const colorToken = background.split(/\s+/).find((token) => parseColor(token));
      if (colorToken) normalized["background-color"] = colorToken;
    }
  }
  return normalized;
}

export function inferRenderedStyles(html: string, stylesheets: string[] = []): RenderedStyle[] {
  const { document } = parseHTML(html);
  const elements = Array.from(document.querySelectorAll("body, body *")) as El[];
  const cascades = new Map<El, Map<string, CssValue>>();
  const apply = (el: El, declarations: CssDeclaration, specificity: number, order: number) => {
    const cascade = cascades.get(el) || new Map<string, CssValue>();
    for (const [property, value] of Object.entries(normalizeCssDeclarations(declarations))) {
      if (!property.startsWith("--") && !RENDERED_PROPERTIES.includes(property as typeof RENDERED_PROPERTIES[number])) continue;
      const current = cascade.get(property);
      if (!current || specificity > current.specificity || (specificity === current.specificity && order >= current.order)) {
        cascade.set(property, { value, specificity, order });
      }
    }
    cascades.set(el, cascade);
  };

  const cssSources = [
    ...Array.from(document.querySelectorAll("style"))
      .map((style: El) => style.textContent || "")
      .filter(Boolean),
    ...stylesheets,
  ];
  let order = 0;
  for (const css of cssSources) {
    for (const rule of parseStylesheet(css)) {
      try {
        for (const el of Array.from(document.querySelectorAll(rule.selector)) as El[]) {
          apply(el, rule.declarations, rule.specificity, order + rule.order);
        }
      } catch {
        // Ignore selectors unsupported by the static DOM parser.
      }
    }
    order += 100000;
  }

  const resolveValue = (el: El, value: string, seen = new Set<string>()): string => value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]+))?\s*\)/g, (_match, name: string, fallback?: string) => {
    if (seen.has(name)) return fallback?.trim() || "";
    let node: El | null = el;
    while (node) {
      const variable = cascades.get(node)?.get(name)?.value;
      if (variable) return resolveValue(el, variable, new Set([...seen, name]));
      node = node.parentElement;
    }
    return fallback?.trim() || "";
  });

  const output: RenderedStyle[] = [];
  for (const el of elements) {
    const cascade = cascades.get(el) || new Map<string, CssValue>();
    const inline = normalizeCssDeclarations(styleOf(el));
    for (const [property, value] of Object.entries(inline)) apply(el, { [property]: value }, 1000000, order++);
    const current = cascades.get(el) || cascade;
    const valueOf = (property: string): string | undefined => {
      const value = current.get(property)?.value;
      return value ? resolveValue(el, value) : undefined;
    };
    const inherited = (property: string, fallback: string): string => {
      const own = valueOf(property);
      if (own) return own;
      let parent = el.parentElement;
      while (parent) {
        const parentValue = cascades.get(parent)?.get(property)?.value;
        if (parentValue) return resolveValue(parent, parentValue);
        parent = parent.parentElement;
      }
      return fallback;
    };
    const background = valueOf("background");
    const expandedBackground = background ? normalizeCssDeclarations({ background }) : {};
    output.push({
      color: inherited("color", "rgb(0, 0, 0)"),
      backgroundColor: valueOf("background-color") || expandedBackground["background-color"] || "rgba(0, 0, 0, 0)",
      backgroundImage: valueOf("background-image") || expandedBackground["background-image"] || "none",
      fontSize: inherited("font-size", "16px"),
      fontWeight: inherited("font-weight", "400"),
      opacity: valueOf("opacity") || "1",
      display: valueOf("display") || defaultDisplay(el.tagName.toUpperCase()),
      visibility: inherited("visibility", "visible"),
    });
  }
  return output;
}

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

// ── Color contrast ──
// Prefer computed browser styles; static HTML falls back to conservative inline analysis.

const NAMED: Record<string, [number, number, number]> = {
  black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255],
  gray: [128, 128, 128], grey: [128, 128, 128], silver: [192, 192, 192], yellow: [255, 255, 0],
  orange: [255, 165, 0], navy: [0, 0, 128], maroon: [128, 0, 0], teal: [0, 128, 128], lime: [0, 255, 0],
  aqua: [0, 255, 255], olive: [128, 128, 0], lightgray: [211, 211, 211], lightgrey: [211, 211, 211],
  darkgray: [169, 169, 169], darkgrey: [169, 169, 169],
};

type Color = { rgb: [number, number, number]; alpha: number };

export function parseColor(value: string | undefined): Color | null | "transparent" {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  if (v === "transparent") return "transparent";
  if (NAMED[v]) return { rgb: NAMED[v], alpha: 1 };
  let m = /^#([0-9a-f]{3,8})$/.exec(v);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return { rgb: [n(0), n(2), n(4)], alpha: h.length === 8 ? n(6) / 255 : 1 };
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(v);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], alpha: a };
  }
  return null;
}

function luminance([r, g, b]: [number, number, number]): number {
  const ch = (c: number) => {
    const s = Math.min(255, Math.max(0, c)) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function renderedStyleMap(doc: El, styles: RenderedStyle[]): Map<El, RenderedStyle> {
  const elements = Array.from(doc.querySelectorAll("body, body *")) as El[];
  return new Map(elements.map((el, index) => [el, styles[index]]).filter((entry): entry is [El, RenderedStyle] => Boolean(entry[1])));
}

function blendColor(color: Color, background: [number, number, number]): [number, number, number] {
  if (color.alpha >= 1) return color.rgb;
  return [0, 1, 2].map((channel) => color.rgb[channel] * color.alpha + background[channel] * (1 - color.alpha)) as [number, number, number];
}

function renderedBackground(el: El, styles: Map<El, RenderedStyle>): [number, number, number] | null {
  const layers: Color[] = [];
  for (let node = el; node && node.tagName; node = node.parentElement) {
    const style = styles.get(node);
    if (!style) continue;
    if (style.backgroundImage && style.backgroundImage !== "none") return null;
    const color = parseColor(style.backgroundColor);
    if (color && color !== "transparent" && color.alpha > 0) layers.push(color);
  }

  let background: [number, number, number] = [255, 255, 255];
  for (let index = layers.length - 1; index >= 0; index--) {
    background = blendColor(layers[index], background);
  }
  return background;
}

function renderedForeground(el: El, styles: Map<El, RenderedStyle>, background: [number, number, number]): [number, number, number] | null {
  const style = styles.get(el);
  if (!style) return null;
  const color = parseColor(style.color);
  if (!color || color === "transparent" || color.alpha <= 0) return null;
  let opacity = 1;
  for (let node = el; node && node.tagName; node = node.parentElement) {
    const value = Number.parseFloat(styles.get(node)?.opacity || "1");
    if (!Number.isFinite(value) || value <= 0) return null;
    opacity *= Math.min(value, 1);
  }
  return blendColor({ rgb: color.rgb, alpha: color.alpha * Math.min(opacity, 1) }, background);
}

function renderedTextSize(el: El, styles: Map<El, RenderedStyle>): boolean | null {
  const style = styles.get(el);
  if (!style) return null;
  const px = Number.parseFloat(style.fontSize);
  if (!Number.isFinite(px)) return null;
  const weight = Number.parseInt(style.fontWeight, 10);
  const bold = style.fontWeight === "bold" || weight >= 700 || /^(B|STRONG)$/.test(el.tagName.toUpperCase());
  return px >= 24 || (bold && px >= 18.66);
}

function isRenderedHidden(el: El, styles: Map<El, RenderedStyle>): boolean {
  for (let node = el; node && node.tagName; node = node.parentElement) {
    const style = styles.get(node);
    if (!style) continue;
    if (style.display === "none" || style.visibility === "hidden" || Number.parseFloat(style.opacity) === 0) return true;
  }
  return false;
}

// Returns a known opaque color, or null when it cannot be determined from inline styles.
function inlineColor(el: El, kind: "fg" | "bg"): [number, number, number] | null {
  for (let node = el; node && node.tagName; node = node.parentElement) {
    const s = styleOf(node);
    if (kind === "bg") {
      if ((s["background-image"] && s["background-image"] !== "none") || /gradient|url\(/.test(s.background || "")) return null;
      const raw = s["background-color"] ?? (s.background ? s.background.split(/\s+/).find((t) => parseColor(t)) : undefined);
      const c = parseColor(raw);
      if (c === "transparent" || (c === null && raw === undefined)) continue;
      if (c === null || c.alpha < 1) return null;
      return c.rgb;
    }
    if (s.color !== undefined) {
      const c = parseColor(s.color);
      if (!c || c === "transparent" || c.alpha < 1) return null;
      return c.rgb;
    }
  }
  return null;
}

// true = large, false = normal, null = unknown
function textSize(el: El): boolean | null {
  for (let node = el; node && node.tagName; node = node.parentElement) {
    const s = styleOf(node);
    if (s["font-size"]) {
      const m = /^([\d.]+)(px|pt)$/.exec(s["font-size"]);
      if (!m) return null;
      const px = m[2] === "pt" ? parseFloat(m[1]) * (4 / 3) : parseFloat(m[1]);
      const weight = styleOf(el)["font-weight"];
      const bold = weight === "bold" || Number(weight) >= 700 || /^(B|STRONG)$/.test(el.tagName.toUpperCase());
      return px >= 24 || (bold && px >= 18.66);
    }
    if (/^H[12]$/.test(node.tagName.toUpperCase())) return true;
  }
  return null;
}

function hasOwnText(el: El): boolean {
  for (const n of Array.from(el.childNodes) as El[]) {
    if (n.nodeType === 3 && (n.textContent || "").trim().length > 0) return true;
  }
  return false;
}

function checkContrast(doc: El, emit: Emit, renderedStyles?: RenderedStyle[]) {
  const styles = renderedStyles && renderedStyles.length > 0 ? renderedStyleMap(doc, renderedStyles) : null;
  let textElements = 0;
  let measured = 0;
  let issues = 0;
  for (const el of Array.from(doc.querySelectorAll("body *")) as El[]) {
    if (!hasOwnText(el) || (styles ? isRenderedHidden(el, styles) : isHidden(el))) continue;
    if (el.hasAttribute("disabled") || el.closest("[aria-disabled=true]")) continue;
    textElements++;
    const bg = styles ? renderedBackground(el, styles) : inlineColor(el, "bg");
    const fg = bg ? (styles ? renderedForeground(el, styles, bg) : inlineColor(el, "fg")) : null;
    if (!fg || !bg) continue;
    measured++;
    const ratio = contrastRatio(fg, bg);
    const large = styles ? renderedTextSize(el, styles) : textSize(el);
    const shown = ratio.toFixed(2);
    if (ratio < 3) {
      issues++;
      if (issues <= MAX_PER_CHECK) emit("color_contrast", "finding", `Text contrast is ${shown}:1, below the 3:1 minimum even for large text (4.5:1 for normal text).`, el);
    } else if (ratio < 4.5 && large !== true) {
      issues++;
      if (issues <= MAX_PER_CHECK) {
        emit(
          "color_contrast",
          large === false ? "finding" : "potential_risk",
          large === false
            ? `Text contrast is ${shown}:1, below the 4.5:1 minimum for normal-size text.`
            : `Text contrast is ${shown}:1. This meets 3:1 for large text but not 4.5:1 for normal text; the text size could not be confirmed.`,
          el,
        );
      }
    }
  }

  if (textElements > measured) {
    const n = textElements - measured;
    emit("color_contrast", "manual_review", `${n} text element${n === 1 ? " uses" : "s use"} colors from stylesheets, images or gradients that cannot be measured reliably from the page code. Verify these with a contrast checker.`);
  }
  if (issues === 0 && textElements === measured) {
    emit("color_contrast", "pass", measured === 0 ? "No visible text was found to evaluate." : `${measured} text element${measured === 1 ? "" : "s"} meet the contrast minimum.`);
  }
}

export function analyzeAdvanced(html: string, region: Region, renderedStyles?: RenderedStyle[]): AdvancedFinding[] {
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
    ["color_contrast", (doc, emit) => checkContrast(doc, emit, renderedStyles)],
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
