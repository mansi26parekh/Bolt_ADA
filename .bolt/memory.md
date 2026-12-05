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
- Report uses a three-option tab control: All Pages, Affected Pages, and Regional Compliance. The Regional Compliance tab replaces the earlier below-page-list panel layout.
- Sidebar has an account section; Sign Up button and account section hidden while auth is off.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React; no extra UI/icon packages unless requested (per `.bolt/prompt`).
- Missing Alt Text and Broken ARIA References were moved out of the Advanced Accessibility tab into normal WAVE results — reversing the earlier standalone "Supplementary Findings" approach.
- Advanced Accessibility regional checks stay the original six (e.g. Duplicate IDs, Heading Structure); must not be extended with supplementary detectors.
- Regional Compliance is now a report-level tab beside All Pages/Affected Pages (using an existing unused tab state), rendered and selectable only when the scan ran in Regional Compliance mode. Selecting it switches away from the page list; page tabs restore normal results. Confirmed the section should NOT be hidden.
- Auth/signup disabled for now; to be re-enabled later as a quick switch once user gets manager approval.
- All projects/history are shared across visitors; anyone can rename/delete projects — accepted trade-off until accounts return.
- Test data used for verification is removed afterward; verify JSX syntax carefully — tab-control JSX placement edits missed once due to differing surrounding markup, so re-check updated sections after edits.

## Open questions & assumptions

- Whether other pages beyond the landing page exist is unknown.
- Sign-up re-enable timing depends on manager approval.
- Migration plan for shared projects once accounts return is undefined.