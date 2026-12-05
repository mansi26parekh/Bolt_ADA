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
- Report page shows standard WAVE results; Missing Alt Text and Broken ARIA References now display within those normal results.
- Advanced Accessibility section renders as a tabbed area below affected pages, containing the six original regional checks.
- Sidebar has an account section; Sign Up button and account section hidden while auth is off.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React; no extra UI/icon packages unless requested (per `.bolt/prompt`).
- Missing Alt Text and Broken ARIA References were removed from the Advanced Accessibility tab and integrated into normal WAVE results — reversing the earlier standalone "Supplementary Findings" module approach.
- Advanced Accessibility tab restored to its original six regional checks (e.g. Duplicate IDs, Heading Structure); must not be extended with supplementary detectors.
- Kept the Regional Compliance section visible because the prior instruction was to preserve existing criteria; user confirmation pending on hiding the entire section.
- Auth/signup disabled for now; to be re-enabled later as a quick switch once user gets manager approval.
- All projects/history are shared across visitors; anyone can rename/delete projects — accepted trade-off until accounts return.
- Test data used for verification is removed afterward; verify JSX syntax carefully to avoid compile errors.

## Open questions & assumptions

- Whether to hide the entire Advanced Accessibility section awaits user confirmation.
- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Migration plan for shared projects once accounts return is undefined.