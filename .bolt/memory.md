# Project memory

## Product intent & audience

- Web accessibility scanning/inspection tool: users create projects, run scans, view results, and share report links.
- Uses WAVE scanning engine; Standard Scan and Regional Compliance (Advanced Accessibility tab) scan modes.
- Open access mode: visitors use the full flow (create project, scan, view results, share links) without signing up; old projects/scans visible to all visitors.

## Brand personality & voice

- Production-quality, polished presentation expected (see `.bolt/prompt`).
- Benefit-oriented, concise copy; wording errors in results treated as polish issues worth fixing.
- Guided tour copy must match actual scanner behavior (e.g., removed "color contrast" from its checklist claim after the check was removed).

## Visual design & UX direction

- Landing page (`landingpage.tsx`) with feature card grids (distinct Lucide icon per card) and ordered "How it works" steps.
- Report tabs: All Pages, Affected Pages, Regional Compliance (selectable only in Regional Compliance mode). Strict content isolation — each tab shows only its own results:
  - All Pages: every scanned page, standard results only.
  - Affected Pages: only pages with problems; expanded page shows regional issues (labeled) beneath standard results.
  - Regional Compliance: only regional checks; severity cards hidden on this tab.
- Severity cards (Critical/Serious/Moderate/Minor) filter the page list on click; clear "nothing found" empty state.
- Every regional finding includes a clickable link to the affected page.
- Sidebar account section and Sign Up button hidden while auth is off.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React; no extra packages unless requested (per `.bolt/prompt`).
- **Color Contrast removed from regional checks (user request).** Regional Compliance now runs five checks: Duplicate IDs, Heading Structure, Landmarks, Table Headers, Positive tabindex/Focus Order. Regional check list must not be extended.
- Contrast removal scope: cut contrast-only scanner code including color-reading/style-extraction code (browser capture and static fallback paths); deleted the now-unused color utility file; removed `wcag-contrast`-related work — the earlier plan to install `wcag-contrast` / create `src/utils/contrastChecker.ts` is obsolete.
- Legacy reports with stored Color Contrast results: results kept in storage but hidden everywhere at load time (report page, issue counts, shared links, PDF export) via a filter where reports are loaded.
- Standard WAVE results and report tabs unchanged by the contrast removal.
- Missing Alt Text and Broken ARIA References live in normal WAVE results.
- Auth/signup disabled pending manager approval; all projects/history shared across visitors — accepted trade-off until accounts return.
- "Failed to fetch" after redeploy was preview-browser transient; server CORS/headers correct.
- Test data used for verification is removed afterward; re-check updated JSX sections after edits.
- Color-reading code recoverable from Version History if ever needed again.

## Open questions & assumptions

- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Migration plan for shared projects once accounts return is undefined.
- Old stored reports stay with legacy (hidden) contrast results; assumed no retroactive re-scan needed.
- Tab isolation behavior needs user confirmation in the live preview (code-level verification only).
- User acceptance of the contrast-removal implementation (including removal of color-reading code and hiding legacy results) not yet confirmed.