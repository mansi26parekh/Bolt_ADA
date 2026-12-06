// Tests for the Advanced Accessibility module (Regional Compliance only).
// Independent of the WAVE engine; analysis.ts is not imported here.
//
// Run:  node --experimental-strip-types --import ./scripts/test-resolver-register.js \
//         supabase/functions/ada-scan/tests/test-advanced.test.mjs

import { analyzeAdvanced, isRegion, REGIONAL_FRAMEWORKS } from "../advanced.ts";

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
  assert("All five checks report on every page", ["duplicate_ids", "heading_structure", "landmarks", "table_headers", "positive_tabindex"].every((c) => ids.has(c)) && ids.size === 5);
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

// ── Robustness ──
console.log("\n── Robustness ──");
{
  const many = Array.from({ length: 40 }, (_, i) => `<a href="/" tabindex="${i + 1}">l</a>`).join("");
  const f = run(`<main>${many}</main>`).filter((x) => x.checkId === "positive_tabindex");
  assert("Findings per check are capped at 20", f.length === 20);
}
assert("Empty document reports all five checks", new Set(run("").map((x) => x.checkId)).size === 5);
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
