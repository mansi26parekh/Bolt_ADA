import { analyzeAccessibility } from "../analysis.ts";

let passed = 0;
let failed = 0;

function assert(label, html, ruleId, expectViolation) {
  const result = analyzeAccessibility(html, "https://example.com");
  const got = result.violations.some((v) => v.ruleId === ruleId);
  if (got === expectViolation) {
    console.log(`  \u2713 ${label}`);
    passed++;
  } else {
    console.log(`  \u2717 ${label} — expected ${expectViolation ? "violation" : "pass"}, got ${got ? "violation" : "pass"}`);
    console.log(`      all violations: ${result.violations.map((v) => v.ruleId).join(", ") || "(none)"}`);
    failed++;
  }
}

function section(title) {
  console.log(`\n\u2550\u2550 ${title} \u2550\u2550\n`);
}

const page = (body, head = "<title>Test page</title>") =>
  `<!DOCTYPE html><html lang="en"><head>${head}</head><body>${body}</body></html>`;

section("Missing Form Labels");

assert("Text input with no label", page('<form><input type="text"></form>'), "label", true);
assert("Email input with only a placeholder", page('<input type="email" placeholder="Email">'), "label", true);
assert("Textarea with no label", page("<textarea></textarea>"), "label", true);
assert("Select with no label", page("<select><option>A</option></select>"), "select-missing-label", true);
assert("Labelled by for/id", page('<label for="e">Email</label><input id="e" type="email">'), "label", false);
assert("Input with title only is not a missing label", page('<input type="text" title="Email">'), "label", false);
assert("Input with title only reports title-only label", page('<input type="text" title="Email">'), "label-title", true);
assert("Submit button needs no label", page('<input type="submit" value="Go">'), "label", false);

section("Empty Labels");

assert("Empty label element", page('<label for="e"></label><input id="e" type="email">'), "label-empty", true);
assert("Label with visible text is not empty", page('<label for="e">Email</label><input id="e" type="email">'), "label-empty", false);

section("Missing Alt Text");

assert("Image with no alt attribute", page('<img src="a.jpg">'), "image-alt", true);
assert("Image with title but no alt attribute", page('<img src="a.jpg" title="Team photo">'), "image-alt", true);
assert("Image with aria-label but no alt attribute", page('<img src="a.jpg" aria-label="Team photo">'), "image-alt", true);
assert("Image with alt text passes", page('<img src="a.jpg" alt="Team photo">'), "image-alt", false);
assert("Decorative image with empty alt passes", page('<img src="a.jpg" alt="">'), "image-alt", false);
assert("Linked image with no alt attribute", page('<a href="/x"><img src="a.jpg"></a>'), "image-alt-empty-link", true);
assert("Image input with no alt", page('<input type="image" src="go.png">'), "input-image-alt", true);

section("Hidden Images Still Evaluated");

assert("display:none image with no alt", page('<img src="a.jpg" style="display:none">'), "image-alt", true);
assert("aria-hidden image with no alt", page('<img src="a.jpg" aria-hidden="true">'), "image-alt", true);
assert("hidden-attribute image with no alt", page('<div hidden><img src="a.jpg"></div>'), "image-alt", true);
assert("tabindex=-1 image with no alt", page('<img src="a.jpg" tabindex="-1">'), "image-alt", true);
assert("aria-hidden image input with no alt", page('<input type="image" src="go.png" aria-hidden="true">'), "input-image-alt", true);

section("Page Title Detection");

assert("Page with a title", page("<p>x</p>", "<title>Services</title>"), "document-title", false);
assert("Page with no title element", page("<p>x</p>", ""), "document-title", true);
assert("Page with empty title element", page("<p>x</p>", "<title>   </title>"), "document-title", true);

section("Iframe Titles");

assert("Iframe with no title", page('<iframe src="https://maps.example.com"></iframe>'), "frame-title", true);
assert("Iframe with empty title", page('<iframe src="https://maps.example.com" title="  "></iframe>'), "frame-title", true);
assert("Iframe with title passes", page('<iframe src="https://maps.example.com" title="Office map"></iframe>'), "frame-title", false);
assert("Iframe with valid aria-labelledby passes", page('<span id="fdesc">Embedded map</span><iframe src="https://maps.example.com" aria-labelledby="fdesc"></iframe>'), "frame-title", false);
assert("Iframe with broken aria-labelledby is flagged", page('<iframe src="https://maps.example.com" aria-labelledby="nope"></iframe>'), "frame-title", true);

section("Image Map Areas");

const map = (areas) => page(`<img src="m.png" alt="" usemap="#m"><map name="m">${areas}</map>`);
assert("Area with no alt attribute", map('<area shape="rect" coords="0,0,10,10" href="/a">'), "area-alt", true);
assert("Area with empty alt", map('<area shape="rect" coords="0,0,10,10" href="/a" alt="">'), "area-alt", true);
assert("Area with whitespace-only alt", map('<area shape="rect" coords="0,0,10,10" href="/a" alt="   ">'), "area-alt", true);
assert("Area with descriptive alt passes", map('<area shape="rect" coords="0,0,10,10" href="/a" alt="Contact us">'), "area-alt", false);
assert("Page without image maps has no area-alt", page('<img src="a.jpg" alt="Photo">'), "area-alt", false);

section("CAPTCHA Injected Fields");

assert("reCAPTCHA v3 api.js script implies unlabeled response textarea",
  page('<form></form>', '<title>T</title><script src="https://www.google.com/recaptcha/api.js?render=abc"></script>'), "label", true);
assert("reCAPTCHA widget container implies unlabeled response textarea",
  page('<div class="g-recaptcha" data-sitekey="abc"></div>'), "label", true);
assert("Unrelated plugin script mentioning recaptcha in path does not trigger",
  page('<p>x</p>', '<title>T</title><script src="/wp-content/plugins/cf7/modules/recaptcha/index.js"></script>'), "label", false);
assert("hCaptcha script implies unlabeled response textarea",
  page('<p>x</p>', '<title>T</title><script src="https://js.hcaptcha.com/1/api.js"></script>'), "label", true);

section("Broken ARIA References in the WAVE result stream");

assert("Valid aria-labelledby reference passes", page('<span id="label">Name</span><input aria-labelledby="label">'), "aria-reference-broken", false);
assert("Valid aria-describedby reference passes", page('<p id="hint">Use your work email</p><input aria-describedby="hint">'), "aria-reference-broken", false);
assert("Broken aria-labelledby reference is a WAVE violation", page('<input aria-labelledby="missing-name">'), "aria-reference-broken", true);
assert("Broken aria-describedby reference is a WAVE violation", page('<input aria-describedby="missing-hint">'), "aria-reference-broken", true);
assert("Only labelledby and describedby are checked", page('<input aria-controls="missing-control" aria-owns="missing-owner">'), "aria-reference-broken", false);
assert("Template ARIA references are not rendered", page('<template><input aria-labelledby="template-only"></template>'), "aria-reference-broken", false);

section("WAVE image and ARIA coverage across page types");

const homePage = page(`
  <header><img src="logo.png"><nav><a href="/">Home</a></nav></header>
  <main><h1>Digital experiences</h1>
    <img src="hero.jpg" alt="Designers reviewing prototypes">
    <section><h2>Services</h2><img src="service-web.png" alt="Web development"><img src="service-brand.png"></section>
  </main>
`);
assert("Home page reports unlabeled images through image-alt", homePage, "image-alt", true);
assert("Home page uses the native WAVE image rule id", homePage, "missing_alt_text", false);

const portfolioPage = page(`
  <main><h1>Our work</h1>
    <img src="project-one.jpg" alt="Fintech dashboard">
    <img src="project-two.jpg" alt="">
    <img src="project-three.jpg">
    <a href="/contact" aria-describedby="contact-note">Contact us</a>
    <p id="contact-note">We reply within one business day.</p>
  </main>
`);
assert("Portfolio reports the unlabeled project image", portfolioPage, "image-alt", true);
assert("Portfolio preserves intentional empty alt", portfolioPage, "image-alt-empty-link", false);
assert("Portfolio valid ARIA reference passes", portfolioPage, "aria-reference-broken", false);

const contactPage = page(`
  <main><h1>Contact</h1><form>
    <span id="name-label">Full name</span><input aria-labelledby="name-label">
    <input aria-describedby="missing-email-hint">
    <textarea aria-labelledby="missing-message-label"></textarea>
  </form></main>
`);
assert("Contact page has no image-alt finding", contactPage, "image-alt", false);
assert("Contact page reports broken ARIA references in WAVE results", contactPage, "aria-reference-broken", true);

const blogPage = page(`
  <article><img src="cover.jpg" alt="Hands sketching wireframes">
    <h1>Accessibility in 2026</h1>
    <div role="figure" aria-labelledby="figure-caption"><img src="figure.jpg" alt="Lighthouse score comparison"></div>
    <p id="figure-caption">Figure 1: scores before and after the fix.</p>
  </article>
`);
assert("Blog page with labeled images passes image-alt", blogPage, "image-alt", false);
assert("Blog page with rendered caption passes ARIA references", blogPage, "aria-reference-broken", false);

const pricingPage = page(`
  <main><h1>Pricing</h1>
    <img src="check.png" alt=""><img src="star.png">
    <button aria-labelledby="missing-plan-label">Choose Pro</button>
  </main>
`);
assert("Pricing reports unlabeled icon through image-alt", pricingPage, "image-alt", true);
assert("Pricing reports the broken button reference through WAVE", pricingPage, "aria-reference-broken", true);

section("Button Name From Descendant aria-label");

assert("Button wrapping a search input with aria-label is not empty",
  page('<button class="hidden" id="search-bar"><div><form><input type="search" aria-label="Search the site"></form></div></button>'), "button-name", false);
assert("Button with span aria-label is not empty",
  page('<button><span aria-label="Close"></span></button>'), "button-name", false);
assert("Button wrapping an unlabeled input is still empty",
  page('<button><div><input type="search"></div></button>'), "button-name", true);

section("HTML Language");

assert("html without lang", page("<p>x</p>", "<title>T</title>").replace('<html lang="en">', "<html>"), "html-lang-valid", true);
assert("html with valid lang passes", page("<p>x</p>"), "html-lang-valid", false);
assert("html with invalid lang (digits only)", page("<p>x</p>", "<title>T</title>").replace('lang="en"', 'lang="123"'), "html-lang-valid", true);

console.log(`\n\u2550\u2550 Summary: ${passed}/${passed + failed} passed \u2550\u2550\n`);
if (failed > 0) {
  console.log(`${failed} test(s) FAILED`);
  process.exit(1);
} else {
  console.log("All tests passed!\n");
}
