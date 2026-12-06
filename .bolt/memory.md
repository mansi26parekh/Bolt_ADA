# Project memory

## Product intent & audience

- Web accessibility scanning/inspection tool: users create projects, run scans, view results, and share report links.
- Uses WAVE scanning engine; Standard Scan and Regional Compliance (Advanced Accessibility tab with six regional checks) scan modes.
- Open access mode: visitors use the full flow (create project, scan, view results, share links) without signing up; old projects/scans visible to all visitors.

## Brand personality & voice

- Production-quality, polished presentation expected (see `.bolt/prompt`).
- Benefit-oriented, concise copy; grammar/wording errors in results are treated as polish issues worth fixing.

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
- Missing Alt Text and Broken ARIA References live in normal WAVE results; regional checks stay the original six and must not be extended.
- Auth/signup disabled pending manager approval; all projects/history shared across visitors — accepted trade-off until accounts return.
- Color Contrast: reusable skill at `.bolt/skills/color-contrast-audit/SKILL.md`; measures real rendered colors (computed colors/backgrounds/text sizes, alpha blending, 3:1 large text, CSS variable/fallback coverage). Earlier contrast work verified (63/63 regional tests, build clean, deployed).
- User requested installing `wcag-contrast` and creating `src/utils/contrastChecker.ts` (hex/RGB/HSL in, AA Normal 4.5, AA Large 3.0, AAA Normal 7.0, Non-Text UI 3.0 results out) for all contrast checks. Key findings communicated before install:
  - Contrast math in the scanner is already correct and matches this package; the failure is upstream — color extraction (HSL/newer formats, background images/overlays, unmatched styles) causing "Manual Review Required" and false "1.00:1" results.
  - Utility in app's `src/utils` can't serve the scanning server directly; scanner needs the same package/logic to stay consistent.
  - `wcag-contrast` only handles hex/RGB; HSL support to be added manually in the utility file.
  - Proposed plan: install package + create file + scanner fixes (HSL/modern color parsing, diagnose missing browser-based color reading, stop reporting guessed 1.00:1 as confirmed problem). Awaiting user approval; nothing installed or changed yet.
- New scans required to see corrected contrast findings; existing reports keep stored legacy results (communicated to user).
- "Failed to fetch" after redeploy was preview-browser transient; server CORS/headers correct.
- Test data used for verification is removed afterward; re-check updated JSX sections after edits.

## Open questions & assumptions

- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Migration plan for shared projects once accounts return is undefined.
- Old stored reports stay with legacy results; assumed no retroactive re-scan needed.
- Tab isolation behavior needs user confirmation in the live preview (code-level verification only).
- User approval pending for: wcag-contrast install, `src/utils/contrastChecker.ts`, and scanner color-extraction fixes.