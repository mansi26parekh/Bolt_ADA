// Tests for the Advanced Accessibility module (Regional Compliance only).
// Independent of the WAVE engine; analysis.ts is not imported here.
//
// Run:  node --experimental-strip-types --import ./scripts/test-resolver-register.js \
//         supabase/functions/ada-scan/tests/test-advanced.test.mjs

import { analyzeAdvanced, inferRenderedStyles, isRegion, REGIONAL_FRAMEWORKS } from "../advanced.ts";
import { contrastRatio, parseColor } from "../colors.ts";

let total = 0;
let passed = 0;

function page(body) {
  return `<!doctype html><html lang="en"><head><title>t</title></head><body>${body}</body></html>`;
}

function check(name, findings, checkId, expected) {
  total++;
  const statuses = findings.filter((f) => f.checkId === checkId).map((f) => f.status).sort();
  const want = [...expected].sort();
  const ok = JSON.stringify(statuses) === JSON.stringify(want);
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  (got ${JSON.stringify(statuses)}, want ${JSON.stringify(want)})`}`);
}

function assert(name, condition) {
  total++;
  if (condition) passed++;
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}`);
}

const run = (body, region = "usa") => analyzeAdvanced(page(body), region);
const good = '<header><nav><a href="/">Home</a></nav></header><main><h1>Title</h1><h2>Part</h2><p>Text</p></main>';

// ── Regions and metadata ──
console.log("\n── Regions ──");
assert("Exactly four regions", Object.keys(REGIONAL_FRAMEWORKS).join(",") === "usa,uk,eu,canada");
assert("isRegion rejects unknown values", !isRegion("asia") && !isRegion("") && !isRegion(undefined) && !isRegion("__proto__"));
for (const region of ["usa", "uk", "eu", "canada"]) {
  const f = run(good, region);
  assert(`${region}: framework/reference attached to every finding`, f.length > 0 && f.every((x) => x.region === region && x.framework === REGIONAL_FRAMEWORKS[region].framework && x.reference === REGIONAL_FRAMEWORKS[region].reference));
}
{
  const f = run(good);
  const ids = new Set(f.map((x) => x.checkId));
  assert("All six checks report on every page", ["duplicate_ids", "heading_structure", "landmarks", "table_headers", "positive_tabindex", "color_contrast"].every((c) => ids.has(c)) && ids.size === 6);
  assert("Only the four allowed statuses are used", f.every((x) => ["pass", "finding", "potential_risk", "manual_review"].includes(x.status)));
  assert("No finding is worded as a legal violation", f.every((x) => !/violat|illegal|non-?complian|lawsuit/i.test(x.message + x.title)));
}

// ── Duplicate IDs ──
console.log("\n── Duplicate IDs ──");
check("Unique ids pass", run('<main><h1 id="a">A</h1><p id="b">B</p></main>'), "duplicate_ids", ["pass"]);
check("Unreferenced duplicate is a potential risk", run('<main><div id="x">1</div><div id="x">2</div></main>'), "duplicate_ids", ["potential_risk"]);
check("Duplicate referenced by label is a finding", run('<main><label for="e">Email</label><input id="e"><input id="e"></main>'), "duplicate_ids", ["finding"]);
check("Duplicate referenced by aria-labelledby is a finding", run('<main><span id="l">Name</span><span id="l">Other</span><input aria-labelledby="l"></main>'), "duplicate_ids", ["finding"]);
check("Empty id attributes are ignored", run('<main><div id="">1</div><div id="">2</div></main>'), "duplicate_ids", ["pass"]);
{
  const f = run('<main><div id="x">1</div><div id="x">2</div><div id="x">3</div></main>').find((x) => x.checkId === "duplicate_ids");
  assert("Duplicate reports count and selector", f.message.includes("3 times") && f.selector === "#x");
}

// ── Heading structure ──
console.log("\n── Heading Structure ──");
check("h1 > h2 > h3 passes", run("<main><h1>A</h1><h2>B</h2><h3>C</h3><h2>D</h2></main>"), "heading_structure", ["pass"]);
check("Going back up levels is fine", run("<main><h1>A</h1><h2>B</h2><h3>C</h3><h4>D</h4><h2>E</h2></main>"), "heading_structure", ["pass"]);
check("Skipped level h1 > h3 is a potential risk", run("<main><h1>A</h1><h3>B</h3></main>"), "heading_structure", ["potential_risk"]);
check("Missing h1 is a potential risk", run("<main><h2>A</h2><h3>B</h3></main>"), "heading_structure", ["potential_risk"]);
check("No headings requires manual review", run("<main><p>Only text</p></main>"), "heading_structure", ["manual_review"]);
check("Hidden and empty headings are ignored", run('<main><h1>A</h1><h4 hidden>x</h4><h5 style="display:none">y</h5><h6></h6><h2>B</h2></main>'), "heading_structure", ["pass"]);
check("Multiple h1s are not flagged", run("<main><h1>A</h1><h1>B</h1></main>"), "heading_structure", ["pass"]);
check("role=heading with aria-level is honoured", run('<main><h1>A</h1><div role="heading" aria-level="2">B</div></main>'), "heading_structure", ["pass"]);

// ── Landmarks ──
console.log("\n── Landmarks ──");
check("One main passes", run(good), "landmarks", ["pass"]);
check("role=main counts", run('<div role="main"><h1>A</h1></div>'), "landmarks", ["pass"]);
check("No main is a potential risk", run("<div><h1>A</h1></div>"), "landmarks", ["potential_risk"]);
check("Two visible mains is a finding", run("<main>a</main><main>b</main>"), "landmarks", ["finding"]);
check("A hidden second main is ignored", run("<main>a</main><main hidden>b</main>"), "landmarks", ["pass"]);

// ── Table headers ──
console.log("\n── Table Headers ──");
check("No tables passes", run(good), "table_headers", ["pass"]);
check("Table with th passes", run("<table><tr><th>Name</th><th>Age</th></tr><tr><td>A</td><td>1</td></tr></table>"), "table_headers", ["pass"]);
check("Data table with caption and no th is a finding", run("<table><caption>Prices</caption><tr><td>A</td><td>1</td></tr><tr><td>B</td><td>2</td></tr></table>"), "table_headers", ["finding"]);
check("Grid without th or caption is a potential risk", run("<table><tr><td>A</td><td>1</td></tr><tr><td>B</td><td>2</td></tr></table>"), "table_headers", ["potential_risk"]);
check("role=presentation layout table is skipped", run('<table role="presentation"><tr><td>A</td><td>1</td></tr><tr><td>B</td><td>2</td></tr></table>'), "table_headers", ["pass"]);
check("Single-row table is skipped", run("<table><tr><td>A</td><td>B</td></tr></table>"), "table_headers", ["pass"]);
check("Layout table containing a nested table is skipped", run("<table><tr><td><table><tr><th>x</th></tr><tr><td>1</td></tr></table></td><td>b</td></tr><tr><td>c</td><td>d</td></tr></table>"), "table_headers", ["pass"]);
check("Complex headers without scope need manual review", run('<table><tr><th colspan="2">Group</th></tr><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>'), "table_headers", ["manual_review"]);
check("Complex headers with scope pass", run('<table><tr><th colspan="2" scope="colgroup">Group</th></tr><tr><th scope="col">A</th><th scope="col">B</th></tr><tr><td>1</td><td>2</td></tr></table>'), "table_headers", ["pass"]);

// ── Positive tabindex ──
console.log("\n── Positive tabindex ──");
check("tabindex 0 and -1 pass", run('<main><div tabindex="0">a</div><div tabindex="-1">b</div></main>'), "positive_tabindex", ["pass"]);
check("Each positive tabindex is a potential risk", run('<main><a href="/" tabindex="1">a</a><button tabindex="3">b</button></main>'), "positive_tabindex", ["potential_risk", "potential_risk"]);
check("Hidden positive tabindex is ignored", run('<main><div hidden><a href="/" tabindex="2">a</a></div></main>'), "positive_tabindex", ["pass"]);
check("Non-numeric tabindex is ignored", run('<main><a href="/" tabindex="abc">a</a></main>'), "positive_tabindex", ["pass"]);

// ── Color contrast ──
console.log("\n── Color Contrast ──");
assert("Black on white is 21:1", Math.abs(contrastRatio([0, 0, 0], [255, 255, 255]) - 21) < 0.01);
assert("#777 on white is about 4.48:1", Math.abs(contrastRatio([119, 119, 119], [255, 255, 255]) - 4.48) < 0.01);
check("Stylesheet-only colors need manual review (never a finding)", run("<main><p>Hello</p></main>"), "color_contrast", ["manual_review"]);
check("Inline dark on light passes", run('<main style="background:#ffffff"><p style="color:#222">Hello</p></main>'), "color_contrast", ["pass"]);
check("Inline very low contrast is a finding", run('<main style="background-color:#fff"><p style="color:#ddd">Hello</p></main>'), "color_contrast", ["finding"]);
check("3-4.5:1 with known small size is a finding", run('<main style="background:#fff"><p style="color:#888;font-size:14px">Hello</p></main>'), "color_contrast", ["finding"]);
check("3-4.5:1 with unknown size is a potential risk", run('<main style="background:#fff"><p style="color:#888">Hello</p></main>'), "color_contrast", ["potential_risk"]);
check("3-4.5:1 on large text passes", run('<main style="background:#fff"><p style="color:#888;font-size:24px">Hello</p></main>'), "color_contrast", ["pass"]);
check("Gradient backgrounds are not guessed", run('<main style="background:linear-gradient(#fff,#000)"><p style="color:#ddd">Hello</p></main>'), "color_contrast", ["manual_review"]);
check("Semi-transparent text is composited over the known background", run('<main style="background:#fff"><p style="color:rgba(0,0,0,0.2)">Hello</p></main>'), "color_contrast", ["finding"]);
check("Semi-transparent dark text that is still readable passes", run('<main style="background:#fff"><p style="color:rgba(0,0,0,0.9)">Hello</p></main>'), "color_contrast", ["pass"]);
check("Unreadable inline background is manual review, not guessed as white", run('<main style="background:color-mix(in srgb, red, blue)"><p style="color:#fff">Hello</p></main>'), "color_contrast", ["manual_review"]);
check("Inline HSL colors are measured", run('<main style="background:hsl(0, 0%, 100%)"><p style="color:hsl(0 0% 87%)">Hello</p></main>'), "color_contrast", ["finding"]);
check("Disabled controls are exempt", run('<main style="background:#fff"><button disabled style="color:#eee">Off</button></main>'), "color_contrast", ["pass"]);
check("Hidden text is ignored", run('<main style="background:#fff"><p style="color:#eee;display:none">Hidden</p><p style="color:#000">Shown</p></main>'), "color_contrast", ["pass"]);
check("Transparent background falls through to ancestor", run('<main style="background:#000"><div style="background:transparent"><p style="color:#111">Dark</p></div></main>'), "color_contrast", ["finding"]);

// ── Color formats ──
console.log("\n── Color formats ──");
const near = (value, rgb, tolerance = 1.5) => value && value !== "transparent" && value.rgb.every((c, i) => Math.abs(c - rgb[i]) <= tolerance);
assert("hex shorthand", near(parseColor("#0f8"), [0, 255, 136]));
assert("rgb space syntax with alpha", near(parseColor("rgb(255 0 0 / 50%)"), [255, 0, 0]) && parseColor("rgb(255 0 0 / 50%)").alpha === 0.5);
assert("rgb percentages", near(parseColor("rgb(100%, 50%, 0%)"), [255, 127.5, 0]));
assert("hsl legacy", near(parseColor("hsl(120, 100%, 25%)"), [0, 127.5, 0]));
assert("hsla with alpha", near(parseColor("hsla(240, 100%, 50%, 0.3)"), [0, 0, 255]) && Math.abs(parseColor("hsla(240, 100%, 50%, 0.3)").alpha - 0.3) < 1e-9);
assert("hsl with turn unit", near(parseColor("hsl(0.5turn 100% 50%)"), [0, 255, 255]));
assert("hwb", near(parseColor("hwb(0 0% 0%)"), [255, 0, 0]));
assert("oklch white", near(parseColor("oklch(1 0 0)"), [255, 255, 255]));
assert("oklch red", near(parseColor("oklch(0.627955 0.257683 29.2339)"), [255, 0, 0], 2));
assert("oklch percentage lightness", near(parseColor("oklch(0% 0 0)"), [0, 0, 0]));
assert("oklab", near(parseColor("oklab(0.627955 0.224863 0.125846)"), [255, 0, 0], 2));
assert("lab white", near(parseColor("lab(100 0 0)"), [255, 255, 255], 2));
assert("lab red", near(parseColor("lab(54.29 80.8 69.89)"), [255, 0, 0], 3));
assert("lch red", near(parseColor("lch(54.29 106.84 40.85)"), [255, 0, 0], 3));
assert("color(srgb)", near(parseColor("color(srgb 0.5 0.5 0.5)"), [127.5, 127.5, 127.5]));
assert("color(display-p3) white", near(parseColor("color(display-p3 1 1 1)"), [255, 255, 255], 2));
assert("color(srgb-linear)", near(parseColor("color(srgb-linear 1 1 1 / 0.5)"), [255, 255, 255]));
assert("extended named color", near(parseColor("rebeccapurple"), [102, 51, 153]));
assert("zero alpha is transparent", parseColor("hsl(0 0% 0% / 0)") === "transparent");
assert("unsupported values return null", parseColor("color-mix(in srgb, red, blue)") === null && parseColor("var(--x)") === null && parseColor("rgb(1 2)") === null);
assert("WCAG ratio for #767676 on white is 4.54:1", Math.abs(contrastRatio(parseColor("#767676").rgb, [255, 255, 255]) - 4.54) < 0.01);

function renderedStyle(overrides = {}) {
  return {
    color: "rgb(0, 0, 0)",
    backgroundColor: "rgba(0, 0, 0, 0)",
    backgroundImage: "none",
    fontSize: "16px",
    fontWeight: "400",
    opacity: "1",
    display: "block",
    visibility: "visible",
    ...overrides,
  };
}

const computedStyles = (mainStyle, textStyle) => [
  renderedStyle(),
  renderedStyle(mainStyle),
  renderedStyle(textStyle),
];

check(
  "Computed stylesheet colors pass without manual review",
  analyzeAdvanced(page("<main><p>Styled text</p></main>"), "usa", computedStyles({ backgroundColor: "rgb(255, 255, 255)" }, { color: "rgb(0, 0, 0)" })),
  "color_contrast",
  ["pass"],
);
check(
  "Static stylesheet colors are measured when browser rendering is unavailable",
  analyzeAdvanced(
    page("<style>.surface { background: #fff; } .muted { color: #777; font-size: 14px; }</style><main class=\"surface\"><p class=\"muted\">Muted text</p></main>"),
    "usa",
    inferRenderedStyles(page("<style>.surface { background: #fff; } .muted { color: #777; font-size: 14px; }</style><main class=\"surface\"><p class=\"muted\">Muted text</p></main>")),
  ),
  "color_contrast",
  ["finding"],
);
check(
  "Static stylesheet custom properties are resolved",
  analyzeAdvanced(
    page("<style>:root { --surface: #fff; --muted: #777; } .surface { background: var(--surface); } .muted { color: var(--muted); font-size: 14px; }</style><main class=\"surface\"><p class=\"muted\">Muted text</p></main>"),
    "usa",
    inferRenderedStyles(page("<style>:root { --surface: #fff; --muted: #777; } .surface { background: var(--surface); } .muted { color: var(--muted); font-size: 14px; }</style><main class=\"surface\"><p class=\"muted\">Muted text</p></main>")),
  ),
  "color_contrast",
  ["finding"],
);
check(
  "Computed stylesheet colors report confirmed low contrast",
  analyzeAdvanced(page("<main><p>Muted text</p></main>"), "usa", computedStyles({ backgroundColor: "rgb(255, 255, 255)" }, { color: "rgb(119, 119, 119)", fontSize: "14px" })),
  "color_contrast",
  ["finding"],
);
check(
  "Computed inherited background is measured",
  analyzeAdvanced(page("<main><p>Inherited background</p></main>"), "usa", computedStyles({ backgroundColor: "rgb(255, 255, 255)" }, { color: "rgb(0, 0, 0)" })),
  "color_contrast",
  ["pass"],
);
check(
  "Computed gradient remains manual review",
  analyzeAdvanced(page("<main><p>Gradient text</p></main>"), "usa", computedStyles({ backgroundImage: "linear-gradient(rgb(255, 255, 255), rgb(0, 0, 0))" }, { color: "rgb(0, 0, 0)" })),
  "color_contrast",
  ["manual_review"],
);
check(
  "Computed oklch colors are measured instead of treated as white",
  analyzeAdvanced(page("<main><p>Dark theme</p></main>"), "usa", computedStyles({ backgroundColor: "oklch(0.2 0.02 250)" }, { color: "oklch(0.98 0 0)" })),
  "color_contrast",
  ["pass"],
);
check(
  "Unreadable computed background is manual review, never a 1:1 failure",
  analyzeAdvanced(page("<main><p>White text</p></main>"), "usa", computedStyles({ backgroundColor: "color(prophoto-rgb 0 0 0)" }, { color: "rgb(255, 255, 255)" })),
  "color_contrast",
  ["manual_review"],
);
check(
  "Translucent background is composited over its ancestor",
  analyzeAdvanced(page("<main><p>Overlay text</p></main>"), "usa", [renderedStyle({ backgroundColor: "rgb(0, 0, 0)" }), renderedStyle({ backgroundColor: "rgba(255, 255, 255, 0.1)" }), renderedStyle({ color: "rgb(255, 255, 255)" })]),
  "color_contrast",
  ["pass"],
);
check(
  "Opaque card over a page background image is still measured",
  analyzeAdvanced(page("<main><p>Card text</p></main>"), "usa", [renderedStyle({ backgroundImage: "url(bg.jpg)" }), renderedStyle({ backgroundColor: "rgb(255, 255, 255)" }), renderedStyle({ color: "rgb(0, 0, 0)" })]),
  "color_contrast",
  ["pass"],
);
check(
  "Dark page canvas is used when no element sets a background",
  analyzeAdvanced(page("<main><p>Light text</p></main>"), "usa", [renderedStyle({ canvasBackground: "rgb(17, 17, 17)" }), renderedStyle(), renderedStyle({ color: "rgb(240, 240, 240)" })]),
  "color_contrast",
  ["pass"],
);
check(
  "White text over a positioned hero image is manual review, not 1.00:1",
  analyzeAdvanced(
    page('<section><img src="hero.jpg" alt=""><h1>Welcome</h1></section>'),
    "usa",
    [renderedStyle(), renderedStyle({ position: "relative" }), renderedStyle({ position: "absolute", display: "block" }), renderedStyle({ color: "rgb(255, 255, 255)", fontSize: "40px" })],
  ),
  "color_contrast",
  ["manual_review", "manual_review"],
);
check(
  "Pseudo-element overlay makes failing text manual review",
  analyzeAdvanced(page("<section><p>Banner</p></section>"), "usa", [renderedStyle(), renderedStyle({ overlay: true, backgroundColor: "rgb(255, 255, 255)" }), renderedStyle({ color: "rgb(200, 200, 200)" })]),
  "color_contrast",
  ["manual_review", "manual_review"],
);
check(
  "Images in normal flow do not hide real failures",
  analyzeAdvanced(
    page('<section><img src="photo.jpg" alt="Team"><p>Caption</p></section>'),
    "usa",
    [renderedStyle(), renderedStyle({ backgroundColor: "rgb(255, 255, 255)" }), renderedStyle(), renderedStyle({ color: "rgb(200, 200, 200)", fontSize: "14px" })],
  ),
  "color_contrast",
  ["finding"],
);
check(
  "Static stylesheet HSL and html background are resolved",
  analyzeAdvanced(
    page("<style>html { background: hsl(220 20% 10%); } .t { color: hsl(0 0% 96%); }</style><main><p class=\"t\">Night mode</p></main>"),
    "usa",
    inferRenderedStyles(page("<style>html { background: hsl(220 20% 10%); } .t { color: hsl(0 0% 96%); }</style><main><p class=\"t\">Night mode</p></main>")),
  ),
  "color_contrast",
  ["pass"],
);

// ── Robustness ──
console.log("\n── Robustness ──");
{
  const many = Array.from({ length: 40 }, (_, i) => `<a href="/" tabindex="${i + 1}">l</a>`).join("");
  const f = run(`<main>${many}</main>`).filter((x) => x.checkId === "positive_tabindex");
  assert("Findings per check are capped at 20", f.length === 20);
}
assert("Empty document reports all six checks", new Set(run("").map((x) => x.checkId)).size === 6);
{
  const f = run('<main><div id="x">' + "y".repeat(1000) + '</div><div id="x">z</div></main>');
  assert("Element snippets are truncated", f.some((x) => x.element) && f.every((x) => !x.element || x.element.length <= 301));
}

console.log(`\n══ Summary: ${passed}/${total} passed ══\n`);
if (passed === total) {
  console.log("All tests passed!\n");
  process.exit(0);
} else {
  console.log(`${total - passed} test(s) FAILED.\n`);
  process.exit(1);
}
