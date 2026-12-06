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
- Report page shows standard WAVE results; Missing Alt Text and Broken ARIA References display within those normal results.
- Report uses a three-option tab control: All Pages, Affected Pages, and Regional Compliance (rendered/selectable only in Regional Compliance mode). Selecting it switches away from the page list; page tabs restore normal results. Section must NOT be hidden.
- Sidebar has an account section; Sign Up button and account section hidden while auth is off.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React; no extra UI/icon packages unless requested (per `.bolt/prompt`).
- Missing Alt Text and Broken ARIA References were moved into normal WAVE results, reversing the earlier standalone "Supplementary Findings" approach; Advanced Accessibility regional checks stay the original six and must not be extended.
- Auth/signup disabled for now; to be re-enabled later as a quick switch once user gets manager approval.
- All projects/history are shared across visitors; anyone can rename/delete projects — accepted trade-off until accounts return.
- Color Contrast detector now measures real rendered colors: scanner reads computed colors/backgrounds/text sizes per visible element and computes true WCAG ratios (alpha blending over backgrounds; 3:1 threshold for large text). Manual review reserved for unmeasurable cases (gradient/image backgrounds, undeterminable colors). Standardized as a reusable skill at `.bolt/skills/color-contrast-audit/SKILL.md`.
- Contrast work verified: all scanner test suites pass (contrast suite 61/61 with regressions for stylesheet colors, inherited backgrounds, gradients); build succeeds; scanner deployed and confirmed live.
- "Failed to fetch" after redeploy was the preview browser briefly failing to reach the server; server CORS/headers are correct — new scans work.
- Test data used for verification is removed afterward; re-check updated JSX sections after edits (a tab-control JSX placement edit was missed once due to differing surrounding markup).

## Open questions & assumptions

- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Migration plan for shared projects once accounts return is undefined.