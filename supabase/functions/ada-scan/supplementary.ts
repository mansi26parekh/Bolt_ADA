// Supplementary detectors for the Standard Scan.
// Fully independent: it never reads, alters or re-scores the WAVE results in
// analysis.ts, and it never mixes with the Regional Compliance module in
// advanced.ts. Outcomes are technical indicators, not legal determinations.
import { parseHTML } from "npm:linkedom@0.18.13";

export type SupplementaryCheck = "missing_alt_text" | "broken_aria_reference";
export type SupplementaryStatus = "pass" | "finding";

export interface SupplementaryFinding {
  checkId: SupplementaryCheck;
  status: SupplementaryStatus;
  title: string;
  message: string;
  wcag: string;
  element: string | null;
  selector: string | null;
}

const CHECKS: Record<SupplementaryCheck, { title: string; wcag: string }> = {
  missing_alt_text: { title: "Missing Alt Text", wcag: "1.1.1 Non-text Content" },
  broken_aria_reference: { title: "Broken ARIA References", wcag: "1.3.1 Info and Relationships; 4.1.2 Name, Role, Value" },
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

type Emit = (checkId: SupplementaryCheck, status: SupplementaryStatus, message: string, el?: El, selector?: string) => void;

// ── Missing alt text ──
// Flags <img> elements without an alt attribute. An empty alt (alt="") is an
// intentional decorative-image declaration and is never flagged.

function checkMissingAltText(doc: El, emit: Emit) {
  let images = 0;
  let missing = 0;
  for (const img of Array.from(doc.querySelectorAll("img")) as El[]) {
    if (img.closest("template") || isHidden(img)) continue;
    images++;
    if (!img.hasAttribute("alt")) {
      missing++;
      if (missing <= MAX_PER_CHECK) {
        const src = (img.getAttribute("src") || "").trim();
        emit(
          "missing_alt_text",
          "finding",
          src
            ? `This image has no alt attribute, so screen reader users may hear only its file name or nothing at all. Describe the image, or use alt="" if it is decorative.`
            : `This image has no alt attribute. Describe the image, or use alt="" if it is decorative.`,
          img,
        );
      }
    }
  }
  if (missing === 0) {
    emit("missing_alt_text", "pass", images === 0 ? "No images were found on this page." : `${images} image${images === 1 ? "" : "s"} found and every one has an alt attribute.`);
  }
}

// ── Broken ARIA references ──
// Validates only aria-labelledby and aria-describedby against the ids in the
// fully rendered DOM.

const ARIA_REF_ATTRS = ["aria-labelledby", "aria-describedby"] as const;

function checkBrokenAriaReferences(doc: El, emit: Emit) {
  const ids = new Set<string>();
  for (const el of Array.from(doc.querySelectorAll("[id]")) as El[]) {
    if (el.closest("template")) continue;
    const id = (el.getAttribute("id") || "").trim();
    if (id) ids.add(id);
  }

  let refs = 0;
  let broken = 0;
  for (const el of Array.from(doc.querySelectorAll("[aria-labelledby],[aria-describedby]")) as El[]) {
    if (el.closest("template") || isHidden(el)) continue;
    for (const attr of ARIA_REF_ATTRS) {
      const value = el.getAttribute(attr);
      if (!value || !value.trim()) continue;
      for (const token of value.trim().split(/\s+/)) {
        refs++;
        if (!ids.has(token)) {
          broken++;
          if (broken <= MAX_PER_CHECK) {
            emit(
              "broken_aria_reference",
              "finding",
              `This element's ${attr} points to id "${token}", which does not exist in the rendered page, so the reference is announced as empty or ignored.`,
              el,
            );
          }
        }
      }
    }
  }
  if (broken === 0) {
    emit("broken_aria_reference", "pass", refs === 0 ? "No aria-labelledby or aria-describedby references were found on this page." : `${refs} ARIA reference${refs === 1 ? "" : "s"} checked and every id exists in the rendered page.`);
  }
}

export function analyzeSupplementary(html: string): SupplementaryFinding[] {
  const { document } = parseHTML(html);
  const findings: SupplementaryFinding[] = [];
  const emit: Emit = (checkId, status, message, el, selector) => {
    findings.push({
      checkId,
      status,
      title: CHECKS[checkId].title,
      message,
      wcag: CHECKS[checkId].wcag,
      element: el ? snippet(el) : null,
      selector: selector ?? (el ? selectorFor(el) : null),
    });
  };

  const runs: [SupplementaryCheck, (doc: El, emit: Emit) => void][] = [
    ["missing_alt_text", checkMissingAltText],
    ["broken_aria_reference", checkBrokenAriaReferences],
  ];
  for (const [checkId, run] of runs) {
    try {
      run(document, emit);
    } catch (err) {
      console.error(`Supplementary check ${checkId} failed:`, err);
      // A failed check must not block the scan or alter standard results.
    }
  }
  return findings;
}
