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
- Report uses a three-option tab control: All Pages, Affected Pages, and Regional Compliance (selectable only in Regional Compliance mode). Section must NOT be hidden; tabs must switch reliably — check tab-control JSX placement after edits.
- Affected Pages tab should include regional issues too.
- Every regional finding includes a clickable link to the page where it was detected (including duplicate IDs and other errors) so users can jump to affected pages.
- Sidebar has an account section; Sign Up button and account section hidden while auth is off.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React; no extra UI/icon packages unless requested (per `.bolt/prompt`).
- Missing Alt Text and Broken ARIA References moved into normal WAVE results, reversing earlier standalone "Supplementary Findings" approach; Advanced Accessibility regional checks stay the original six and must not be extended.
- Auth/signup disabled for now; to be re-enabled later as a quick switch once user gets manager approval.
- All projects/history are shared across visitors; anyone can rename/delete projects — accepted trade-off until accounts return.
- Color Contrast detector measures real rendered colors: computed colors/backgrounds/text sizes per visible element, true WCAG ratios (alpha blending; 3:1 for large text), fallback coverage for embedded stylesheets, linked CSS files, and CSS variables. Manual review reserved only for unmeasurable cases (gradient/image backgrounds, undeterminable colors). Reusable skill at `.bolt/skills/color-contrast-audit/SKILL.md`.
- Contrast work verified: 63/63 regional tests, full scanner test suites pass, type check clean, build succeeds, scanner deployed live.
- User reported "manual review required" for contrast, potential-risk findings, and broken tabs; fixed via stylesheet/CSS-variable fallback and reliable tab switching. Only newly run scans use corrected findings — existing reports keep stored old results (communicated to user).
- "Failed to fetch" after redeploy was the preview browser briefly failing to reach the server; server CORS/headers are correct.
- Test data used for verification is removed afterward; re-check updated JSX sections after edits.

## Open questions & assumptions

- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Migration plan for shared projects once accounts return is undefined.
- Whether old stored reports need retroactive re-scan or can stay with legacy results (assumed: stay legacy, user runs new scans).