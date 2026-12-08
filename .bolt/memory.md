# Project memory

## Product intent & audience

- Web accessibility scanning/inspection tool: users create projects, run scans, view results, and share report links.
- Uses WAVE scanning engine; Standard Scan and Regional Compliance (Advanced Accessibility tab) scan modes.
- Open access mode: visitors use the full flow (create project, scan, view results, share links) without signing up; old projects/scans visible to all visitors.
- Downloadable reports: Developer Report and Executive Summary, openable offline or emailed.
- Regional compliance supported for USA, UK, EU, and Canada frameworks.

## Brand personality & voice

- Production-quality, polished presentation expected (see `.bolt/prompt`).
- Benefit-oriented, concise copy; wording errors in results treated as polish issues worth fixing.
- Guided tour copy must match actual scanner behavior.
- Compliance explanations (country frameworks/laws) written as accessible plain-language summaries.

## Visual design & UX direction

- **Product name is "IntellADA"** with a cropped logo mark (glowing wheelchair-and-ring icon, watermark excluded) beside the wordmark — "Intell" white, "ADA" green. Name stays as real text (not image).
- Brand palette: dark teal backgrounds with green accents (green rules/badges, soft green glows); anchors report headers too.
- Logo/name appear in: landing header and footer, sidebar, downloadable report headers, favicon, page title, guided tour, scheduled-scan emails. **Logo removed from the results/report page header (user request) — downloadables keep it.**
- Logo sizing: landing header ~56px; sidebar and landing footer ~36px.
- Landing page with feature card grids (distinct Lucide icon per card) and ordered "How it works" steps.
- **Comprehensive Scanning section:** centered "Global Accessibility Compliance" heading and subtitle, four two-column country cards (US, UK, EU, Canada) with flags, short framework labels, plain-language descriptions, and a closing framework note.
- **Downloadable report headers:** dark teal background with green bottom line. **Developer Report (user request): boxed panel treatment — logo, "IntellADA" wordmark, and all header text flush left inside a roomier box, larger logo (~72px) and typography (~34px wordmark), larger title/subtitle; score badge stays on the right. Executive Summary keeps its original header style.** Header colors set to survive print/PDF.
- Report tabs: All Pages, Affected Pages, Regional Compliance (selectable only in Regional Compliance mode). Strict content isolation per tab.
- Severity cards (Critical/Serious/Moderate/Minor) filter the page list on click; clear "nothing found" empty state.
- **Scan progress UX:** progress bar fills with live counts showing pages discovered vs. scanned from the sitemap (server supplies sitemap total early).
- **Scan form is identical for Standard Scan and Regional Compliance (user request):** country/framework dropdown and regional info panel removed.
- Sidebar account section and Sign Up button hidden while auth is off.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React; no extra packages unless requested (per `.bolt/prompt`).
- **"Manual Review Required" is hidden everywhere (user request):** excluded from regional results view, page-level regional details, and both downloadable report types. Display-only filter; stored findings and detection rules unchanged. Regional-only status types tightened to keep the hidden status out of type signatures.
- Regional scans use the existing default (USA) framework; selectable country dropdown removed so both scan modes share one form. Regional Compliance runs five checks: Duplicate IDs, Heading Structure, Landmarks, Table Headers, Positive tabindex/Focus Order. Check list must not be extended (Color Contrast removed earlier).
- Legacy reports with stored Color Contrast results: kept in storage but hidden everywhere at load time via a filter where reports are loaded.
- Regional reports include a dedicated compliance section (both downloadable report types, before issue details): framework, purpose, status totals, and individual check findings.
- Retest ("Re-test? Yes") panel: artificial focus timer removed so it opens quickly.
- Downloaded reports are self-contained: logo embedded as text/inline data in report code (Vite inlining failed); guarantees offline/email display.
- **Developer Report header made explicitly distinct from the shared header:** own boxed grid with stronger left anchoring and enlarged logo/text; scan logic and report content untouched; type check and production build pass.
- Scanner progress changes are server-backed and deployed so new scans get live sitemap totals.
- **Scanner capture pipeline fixed and deployed (user report of missed missing-form-label / empty-link issues on an external site):** analyzer rules were correct (24 label tests, 67 empty-link tests pass); gap was in capture — pages capped at 200 KB and analysis ran immediately after network idle, dropping late/dynamic content. Fixes: raised page size cap, added a short settling period after network idle so dynamically rendered form controls and links are included before analysis; scanner redeployed, tests pass.
- Auth/signup disabled pending manager approval; all projects/history shared across visitors — accepted trade-off until accounts return.
- "Failed to fetch" after redeploy was preview-browser transient; server CORS/headers correct.
- Test data used for verification is removed afterward; re-check updated JSX sections after edits.
- Prior redesigns touched only targeted sections' UI; scanner detection logic unchanged; type check and production build pass.

## Open questions & assumptions

- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Migration plan for shared projects once accounts return is undefined.
- Old stored reports stay with legacy (hidden) contrast and manual-review results; assumed no retroactive re-scan needed.
- With the dropdown removed, UK/EU/Canada regional scans are no longer reachable from the UI — presumed acceptable since default is USA; confirm whether users still need a way to pick other frameworks.
- **Credtrio.com returned an "Account Suspended" page during investigation, so the original markup couldn't be verified directly;** user asked to re-scan once the site is available. Unconfirmed whether the capture fix resolves the missed findings on that site — needs a fresh scan to verify.
- **Not yet visually confirmed in browser:** identical Standard/Regional scan form, redesigned Comprehensive Scanning section, Developer Report boxed/left-aligned larger header, live sitemap progress bar, faster retest panel, logo removal from results header, regional report section, Manual Review Required hiding, and the new scanner capture behavior (code review, tests, type check, and production build are clean).
- Older unverified items: tab isolation behavior, contrast-removal acceptance, IntellADA branding/logo sizing in preview, downloadable-report header rendering (offline logo and print/PDF colors), Executive Summary header kept as-is.