# Project memory

## Product intent & audience

- Web accessibility scanning/inspection tool: users create projects, run scans, view results, and share report links.
- Uses WAVE scanning engine; Standard Scan and Regional Compliance (Advanced Accessibility tab) scan modes.
- Open access mode: visitors use the full flow (create project, scan, view results, share links) without signing up; old projects/scans visible to all visitors.
- Downloadable reports: Developer Report and Executive Summary, openable offline or emailed.

## Brand personality & voice

- Production-quality, polished presentation expected (see `.bolt/prompt`).
- Benefit-oriented, concise copy; wording errors in results treated as polish issues worth fixing.
- Guided tour copy must match actual scanner behavior.

## Visual design & UX direction

- **Product name is "IntellADA"** with a cropped logo mark (glowing wheelchair-and-ring icon from a supplied image, watermark excluded) beside the wordmark — "Intell" in white, "ADA" in green. Name stays as real text (not image) for sharpness.
- Brand palette: dark teal backgrounds with green accents (green rules/badges, soft green glows); this scheme now anchors report headers too.
- Logo/name appear in: landing header and footer, sidebar, report page header, downloadable report headers, favicon, page title, guided tour, scheduled-scan emails.
- **Logo sizing:** landing header ~56px with proportionally larger wordmark; sidebar, report page header, and landing footer ~36px. Sizes chosen to stay prominent without breaking layouts.
- Landing page with feature card grids (distinct Lucide icon per card) and ordered "How it works" steps.
- **Downloadable report headers (latest):** dark teal background with green bottom line replacing old blue banner; logo left with soft green glow, "Intell" white / "ADA" green; report title plus audit description or target website beneath; Developer Report shows score in a green-tinted badge on the right. Header colors set to survive print/PDF.
- Report tabs: All Pages, Affected Pages, Regional Compliance (selectable only in Regional Compliance mode). Strict content isolation per tab:
  - All Pages: every scanned page, standard results only.
  - Affected Pages: only pages with problems; expanded page shows labeled regional issues beneath standard results.
  - Regional Compliance: only regional checks; severity cards hidden here.
- Severity cards (Critical/Serious/Moderate/Minor) filter the page list on click; clear "nothing found" empty state.
- Every regional finding links to the affected page.
- Sidebar account section and Sign Up button hidden while auth is off.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React; no extra packages unless requested (per `.bolt/prompt`).
- **Color Contrast removed from regional checks (user request).** Regional Compliance runs five checks: Duplicate IDs, Heading Structure, Landmarks, Table Headers, Positive tabindex/Focus Order. Regional check list must not be extended.
- Contrast removal scope: contrast-only scanner code and unused color utility file deleted; earlier `wcag-contrast` plan obsolete. Color-reading code recoverable from Version History if needed.
- Legacy reports with stored Color Contrast results: kept in storage but hidden everywhere at load time (report page, issue counts, shared links, PDF export) via a filter where reports are loaded.
- Standard WAVE results and report tabs unchanged by the contrast removal; Missing Alt Text and Broken ARIA References live in normal WAVE results.
- Branding implemented without new dependencies; wordmark as text.
- **Downloaded reports are self-contained:** a Vite build-tool approach for inlining the logo failed, so the logo is embedded as text/inline data inside the report code — guarantees offline/email display without dependencies.
- Auth/signup disabled pending manager approval; all projects/history shared across visitors — accepted trade-off until accounts return.
- "Failed to fetch" after redeploy was preview-browser transient; server CORS/headers correct.
- Test data used for verification is removed afterward; re-check updated JSX sections after edits.

## Open questions & assumptions

- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Migration plan for shared projects once accounts return is undefined.
- Old stored reports stay with legacy (hidden) contrast results; assumed no retroactive re-scan needed.
- Tab isolation behavior needs user confirmation in the live preview (code-level verification only).
- User acceptance of the contrast-removal implementation not yet confirmed.
- IntellADA branding/logo not yet visually confirmed by user (build verified only); increased logo sizes likewise unverified in preview.
- New downloadable-report headers not yet visually verified — user asked to download a report and check (offline logo rendering and print/PDF colors especially).