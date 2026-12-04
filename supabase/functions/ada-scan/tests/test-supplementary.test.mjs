// Regression tests for the supplementary detectors: missing_alt_text and
// broken_aria_reference. Independent of the WAVE engine; analysis.ts is not imported.
//
// Run:  node --experimental-strip-types --import ./scripts/test-resolver-register.js \
//         supabase/functions/ada-scan/tests/test-supplementary.test.mjs

import { analyzeSupplementary } from "../supplementary.ts";

let total = 0;
let passed = 0;

function page(body, attrs = 'lang="en"') {
  return `<!doctype html><html ${attrs}><head><title>t</title></head><body>${body}</body></html>`;
}

function assert(name, condition, detail = "") {
  total++;
  if (condition) passed++;
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${condition || !detail ? "" : `  (${detail})`}`);
}

function check(name, findings, checkId, expected) {
  total++;
  const statuses = findings.filter((f) => f.checkId === checkId).map((f) => f.status).sort();
  const want = [...expected].sort();
  const ok = JSON.stringify(statuses) === JSON.stringify(want);
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  (got ${JSON.stringify(statuses)}, want ${JSON.stringify(want)})`}`);
}

const run = (body) => analyzeSupplementary(page(body));

// ── Missing Alt Text ──
console.log("\n── Missing Alt Text ──");
check("No images passes", run("<main><h1>A</h1><p>Text</p></main>"), "missing_alt_text", ["pass"]);
check("Image with descriptive alt passes", run('<main><img src="/team.jpg" alt="Our team at the offsite"></main>'), "missing_alt_text", ["pass"]);
check("Intentional decorative alt=\"\" is preserved, not flagged", run('<main><img src="divider.png" alt=""></main>'), "missing_alt_text", ["pass"]);
check("Missing alt attribute is a finding", run('<main><img src="chart.png"></main>'), "missing_alt_text", ["finding"]);
check("Empty src with missing alt is still a finding", run("<main><img></main>"), "missing_alt_text", ["finding"]);
{
  const f = run('<main><img src="chart.png"></main>').find((x) => x.checkId === "missing_alt_text");
  assert("Finding names the image and alt=\"\" escape hatch", f.message.includes("no alt attribute") && f.message.includes('alt=""'));
  assert("Finding includes element snippet and selector", Boolean(f.element) && f.element.includes("<img") && Boolean(f.selector));
}
{
  const f = run('<main><img src="divider.png" alt=""></main>').find((x) => x.checkId === "missing_alt_text");
  assert("Pass message counts all images", f.message.includes("1 image"));
}
check("Hidden image without alt is ignored", run('<main><div hidden><img src="x.png"></div><img src="y.png" alt="ok"></main>'), "missing_alt_text", ["pass"]);
check("Image inside template is ignored", run('<main><template><img src="t.png"></template></main>'), "missing_alt_text", ["pass"]);
{
  const imgs = Array.from({ length: 30 }, () => "<img src=\"x.png\">").join("");
  const f = run(`<main>${imgs}</main>`).filter((x) => x.checkId === "missing_alt_text");
  assert("Findings per check are capped at 20", f.length === 20);
}

// ── Broken ARIA References ──
console.log("\n── Broken ARIA References ──");
check("No ARIA references passes", run("<main><h1>A</h1></main>"), "broken_aria_reference", ["pass"]);
check("Valid aria-labelledby passes", run('<main><span id="label">Name</span><input aria-labelledby="label"></main>'), "broken_aria_reference", ["pass"]);
check("Valid aria-describedby passes", run('<main><p id="hint">Use your work email</p><input aria-describedby="hint"></main>'), "broken_aria_reference", ["pass"]);
check("Multiple valid tokens pass", run('<main><span id="a">A</span><span id="b">B</span><input aria-labelledby="a b"></main>'), "broken_aria_reference", ["pass"]);
check("Broken aria-labelledby is a finding", run('<main><input aria-labelledby="missing-id"></main>'), "broken_aria_reference", ["finding"]);
check("Broken aria-describedby is a finding", run('<main><input aria-describedby="nope"></main>'), "broken_aria_reference", ["finding"]);
check("One bad token in a list is a finding", run('<main><span id="real">A</span><input aria-labelledby="real ghost"></main>'), "broken_aria_reference", ["finding"]);
{
  const f = run('<main><input aria-labelledby="missing-id"></main>').find((x) => x.checkId === "broken_aria_reference");
  assert("Finding names the attribute and missing id", f.message.includes("aria-labelledby") && f.message.includes("missing-id"));
  assert("Finding includes element snippet", Boolean(f.element) && f.element.includes("aria-labelledby"));
}
check("Duplicate ids still satisfy a reference (own check covers duplicates)", run('<main><div id="d">1</div><div id="d">2</div><input aria-labelledby="d"></main>'), "broken_aria_reference", ["pass"]);
check("Hidden element with broken reference is ignored", run('<main><div hidden><input aria-describedby="gone"></div></main>'), "broken_aria_reference", ["pass"]);
check("Reference inside template is ignored", run('<main><template><input aria-labelledby="phantom"></template></main>'), "broken_aria_reference", ["pass"]);
check("Only labelledby/describedby are validated, other ARIA refs ignored", run('<main><input aria-controls="nope" aria-owns="also-nope"></main>'), "broken_aria_reference", ["pass"]);
{
  const els = Array.from({ length: 30 }, (_, i) => `<input aria-labelledby="missing-${i}">`).join("");
  const f = run(`<main>${els}</main>`).filter((x) => x.checkId === "broken_aria_reference");
  assert("Findings per check are capped at 20", f.length === 20);
}

// ── Dotlogics-style example pages across page types ──
console.log("\n── Dotlogics-style example pages ──");

const HOME = `
<div class="site-header"><img class="logo" src="/logo.png" alt="Dotlogics home"><nav><a href="/">Home</a><a href="/services">Services</a></nav></div>
<main>
  <section class="hero"><img src="/hero-banner.jpg" alt="Designers reviewing prototypes in the studio"><h1>Digital experiences that convert</h1></section>
  <section class="services"><h2>What we do</h2><img src="service-web.png" alt="Web development"> <img src="service-brand.png"></section>
</main>
<div class="site-footer"><img src="/badge.png" alt=""></div>`;
{
  const f = run(HOME);
  check("Home: hero/logo/decorative pass, one service image flagged", f.filter((x) => x.checkId === "missing_alt_text"), "missing_alt_text", ["finding"]);
  const msg = f.find((x) => x.checkId === "missing_alt_text" && x.status === "finding");
  assert("Home: flagged element is the unlabeled service image", msg.element.includes("service-brand.png"));
}

const PORTFOLIO = `
<main><h1>Our Work</h1>
  <ul class="projects">
    <li><img src="p1.jpg" alt="Fintech dashboard redesign"><h2>Fintech</h2></li>
    <li><img src="p2.jpg" alt=""><h2>Healthcare</h2></li>
    <li><img src="p3.jpg"><h2>E-commerce</h2></li>
  </ul>
  <div class="cta"><h2>Start a project</h2><p id="cta-note" class="muted">We reply within one business day.</p>
  <a href="/contact" aria-describedby="cta-note">Contact us</a></div>
</main>`;
{
  const f = run(PORTFOLIO);
  check("Portfolio: only the unlabeled project image is flagged", f.filter((x) => x.checkId === "missing_alt_text"), "missing_alt_text", ["finding"]);
  check("Portfolio: valid describedby reference passes", f.filter((x) => x.checkId === "broken_aria_reference"), "broken_aria_reference", ["pass"]);
}

const CONTACT = `
<main><h1>Contact</h1>
  <form>
    <span id="name-label">Full name</span><input id="name" aria-labelledby="name-label">
    <label for="email">Email</label><input id="email" aria-describedby="email-hint">
    <p id="email-hint">We never share your address.</p>
    <textarea aria-labelledby="missing-msg-label"></textarea>
    <button aria-describedby="submit-tip" id="submit-btn">Send</button>
    <p id="submit-tip">You will get a copy by email.</p>
  </form>
</main>`;
{
  const f = run(CONTACT);
  check("Contact: no images, alt check passes", f.filter((x) => x.checkId === "missing_alt_text"), "missing_alt_text", ["pass"]);
  check("Contact: one broken label reference is a finding", f.filter((x) => x.checkId === "broken_aria_reference"), "broken_aria_reference", ["finding"]);
  const msg = f.find((x) => x.checkId === "broken_aria_reference" && x.status === "finding");
  assert("Contact: broken id is named in the message", msg.message.includes("missing-msg-label"));
}

const BLOG = `
<article><img src="cover.jpg" alt="Hands sketching wireframes">
  <h1>Accessibility in 2026</h1>
  <p>Posted <time datetime="2026-12-01">December 1</time></p>
  <div role="figure" aria-labelledby="fig1-cap"><img src="fig1.jpg" alt="Lighthouse score comparison"></div>
  <p id="fig1-cap">Figure 1: scores before and after the fix.</p>
</article>`;
{
  const f = run(BLOG);
  check("Blog: all images labeled, alt check passes", f.filter((x) => x.checkId === "missing_alt_text"), "missing_alt_text", ["pass"]);
  check("Blog: figure caption reference passes", f.filter((x) => x.checkId === "broken_aria_reference"), "broken_aria_reference", ["pass"]);
}

const PRICING = `
<main><h1>Pricing</h1>
  <table><caption>Plans</caption><tr><th scope="col">Plan</th><th scope="col">Price</th></tr><tr><td>Starter</td><td>$99</td></tr></table>
  <div class="plans">
    <div class="plan"><img src="icon-check.png" alt=""><h2>Starter</h2></div>
    <div class="plan"><img src="icon-star.png"><h2>Pro</h2></div>
  </div>
  <button aria-labelledby="nonexistent-cta">Choose Pro</button>
</main>`;
{
  const f = run(PRICING);
  check("Pricing: decorative icon preserved, star icon flagged", f.filter((x) => x.checkId === "missing_alt_text"), "missing_alt_text", ["finding"]);
  check("Pricing: broken button reference is a finding", f.filter((x) => x.checkId === "broken_aria_reference"), "broken_aria_reference", ["finding"]);
}

{
  const f = run(HOME);
  assert("Example pages: no legal wording in new checks",
    f.filter((x) => x.checkId === "missing_alt_text" || x.checkId === "broken_aria_reference")
      .every((x) => !/violat|illegal|non-?complian|lawsuit/i.test(x.message + x.title)));
}

console.log(`\n══ Summary: ${passed}/${total} passed ══\n`);
if (passed === total) {
  console.log("All tests passed!\n");
  process.exit(0);
} else {
  console.log(`${total - passed} test(s) FAILED.\n`);
  process.exit(1);
}
