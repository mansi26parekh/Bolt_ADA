# Project memory

## Product intent & audience

- Web accessibility scanning/inspection tool ("IntellADA"): users create projects, run scans, view results, and share report links.
- Uses WAVE scanning engine; Standard Scan and Regional Compliance (Advanced Accessibility tab) scan modes.
- **Accounts are now live (magic-link):** visitors sign up with email, receive a secure sign-in link (no password), and sign in. Same flow for returning users. Auth emails come from the Supabase default sender; custom sender/branding is a possible follow-up.
- **Per-user project isolation after sign-in:** each user sees only their own projects/scan history (owner-scoped DB policies were pre-existing, just activated). Legacy open-access scans and shared public report links keep working for signed-out visitors.
- Downloadable reports: Developer Report and Executive Summary, openable offline or emailed; also serve as client-facing deliverables for clean scans (state what was tested and show explicit "no issues found").
- Regional compliance supported for USA, UK, EU, and Canada frameworks.

## Brand personality & voice

- Production-quality, polished presentation expected (see `.bolt/prompt`).
- Benefit-oriented, concise copy; wording errors in results treated as polish issues.
- Guided tour copy must match actual behavior — including the sign-up-first step (explains email-link sign-in and per-account privacy).
- Compliance explanations written as accessible plain-language summaries.
- Reports read as client-ready audit documents, not raw scanner dumps — including when no issues exist.

## Visual design & UX direction

- **"IntellADA"** wordmark with cropped glowing wheelchair-and-ring logo (watermark excluded); "Intell" white, "ADA" green; name stays real text.
- Palette: dark teal backgrounds, green accents (rules, badges, soft glows); anchors report headers too.
- Logo/name in landing header/footer, sidebar, report headers, favicon, page title, guided tour, scan emails. **Removed from results/report page header (user request); downloadables keep it.**
- Logo sizing: landing header ~56px; sidebar/footer ~36px; Developer Report ~72px.
- Landing: feature card grids (distinct Lucide icons), ordered "How it works" steps; Comprehensive Scanning section with four two-column country cards (US, UK, EU, Canada).
- **Signed-out state:** green Sign Up button in header is the highlighted first tour stop for new visitors. **Signed-in state:** header button becomes "My Profile"; sidebar gains account section with My Profile (display name), Change Email, Sign Out.
- Downloadable report headers: dark teal with green bottom line; Developer Report uses boxed flush-left panel treatment; Executive Summary keeps original style; header colors survive print/PDF.
- Audit summary panel (both report types) lists what was tested; green "no issues" style on clean scans, amber otherwise.
- Clean-scan Developer Report omits the page-wise issues section entirely at zero issues.
- Report tabs: All Pages, Affected Pages, Regional Compliance (Regional mode only); strict tab isolation. Severity cards filter page list with clear empty states.
- Scan progress: live counts of pages discovered vs. scanned from sitemap.
- Scan form identical for Standard and Regional Compliance (no country dropdown).
- Clean-scan celebration pop-up includes a "Download Report" CTA above "Back to Home".
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind, hooks, Lucide React; no extra packages unless requested (per `.bolt/prompt`).
- **Auth re-enabled via single flag;** account dialog with magic-link already existed but was switched off. Backend was pre-prepared: owner-scoped DB policies alongside temporary open-access ones; scanner assigns ownership; profile row creation handled (trigger exists since insert policy is deny-by-default).
- Frontend-only work for auth rollout: enabled flag, tour anchor on Sign Up button, sign-up step added as first tour stop, tour copy updated for sign-in requirement.
- "Manual Review Required" hidden everywhere (display-only filter; stored findings unchanged); regional status types tightened accordingly.
- Regional scans use default (USA) framework; five fixed checks (Duplicate IDs, Heading Structure, Landmarks, Table Headers, Positive tabindex/Focus Order) — list must not be extended.
- Legacy stored Color Contrast results kept in storage but hidden at load time.
- Retest panel: artificial focus timer removed so it opens quickly.
- Downloaded reports self-contained: logo embedded as text/inline data (Vite inlining failed) for offline/email display.
- Scanner capture pipeline fixed and deployed (raised 200 KB page cap; settling period after network idle).
- "Failed to fetch" after redeploy was preview-browser transient; CORS/headers correct.
- Test data removed after verification; re-check updated JSX after edits; type check and production build pass.

## Open questions & assumptions

- Migration plan for legacy shared/public projects now that accounts are live is undefined.
- Whether signed-out visitors should still create projects or only view shared links is unresolved.
- Custom email sender/IntellADA-branded magic-link emails proposed as follow-up — not confirmed.
- UK/EU/Canada regional scans unreachable from UI (dropdown removed; default USA) — presumed acceptable, unconfirmed.
- Old stored reports keep hidden legacy results; assumed no retroactive re-scan needed.
- Credtrio.com was suspended during investigation; user asked to re-scan once available — needs fresh scan to verify capture fix.
- Not yet visually confirmed in browser: trimmed clean-scan Developer Report, pop-up Download CTA, audit summary panel on clean scans, identical scan form, re-enabled signup flow, updated tour.