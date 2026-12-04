# Project memory

## Product intent & audience

- Web accessibility scanning/inspection tool: users create projects, run scans (e.g. "Regional Compliance" scan), view results, and share report links.
- Uses WAVE scanning engine; includes "Inspect Mode" and report views.
- Two scan modes: Standard Scan and Regional Compliance (Advanced Accessibility tab with six regional checks).
- Current mode: open access — visitors can use the full flow (create project, scan, view results, share links) without signing up.
- Old projects/scans exist and are visible to all visitors.

## Brand personality & voice

- Production-quality, polished presentation expected (see `.bolt/prompt`).
- Benefit-oriented, concise copy; small wording errors (e.g. grammar in result messages) are treated as polish issues worth fixing.

## Visual design & UX direction

- Landing page (`landingpage.tsx`) with feature card grids (distinct Lucide icon per card) and an ordered "How it works" steps list.
- Report page shows standard results, and now a separate "Supplementary Findings" section below them (Finding/Pass counts, expandable details per page).
- Sidebar contains account section; Sign Up button and account section currently hidden while auth is off.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React; no extra UI/icon packages unless requested (per `.bolt/prompt`).
- Missing Alt Text and Broken ARIA References live in a standalone "Supplementary Findings" module, not in the Advanced tab — runs on every scan (standard included), stored in its own database table so standard results, scores, counts, and the WAVE engine are completely unaffected.
- Advanced Accessibility tab restored to its original six regional checks; must not be extended with supplementary detectors (explicit user decision).
- Supplementary coverage is implemented as an independent module, not as modifications to the existing checks (explicit user decision).
- Auth/signup disabled for now; signup to be re-enabled later once user gets manager approval — implemented as a quick switch, not removed.
- All projects/history are shared across visitors; anyone can rename/delete projects — accepted trade-off until accounts return.
- Test data used for end-to-end verification is removed afterward; verify JSX syntax carefully to avoid compile errors.

## Open questions & assumptions

- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Plan for migrating shared projects to accounts once signup returns is not yet defined.