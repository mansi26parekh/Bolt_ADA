# Project memory

## Product intent & audience

- Web accessibility scanning/inspection tool ("IntellADA"): users create projects, run scans, view results, and share report links.
- Uses WAVE scanning engine; Standard Scan and Regional Compliance (Advanced Accessibility tab) scan modes.
- Accounts live via magic-link: email sign-in, no password; same flow for new and returning users. Per-user project isolation is active; legacy open-access scans and shared public report links still work signed-out (now strictly read-only).
- Downloadable reports: Developer Report and Executive Summary; openable offline or emailed; client-facing deliverables even for clean scans.
- Regional compliance supported for USA, UK, EU, and Canada frameworks.

## Brand personality & voice

- Production-quality, polished presentation expected (see `.bolt/prompt`).
- Benefit-oriented, concise copy; wording errors treated as polish issues.
- Guided tour copy matches actual behavior, including sign-up-first step.
- Compliance explanations as accessible plain-language summaries.
- Reports read as client-ready audit documents, not raw scanner dumps.
- Email copy follows brand voice: professional, reassuring, includes expiry notice and anti-phishing guidance.

## Visual design & UX direction

- "IntellADA" wordmark with cropped glowing wheelchair-and-ring logo; "Intell" white, "ADA" green; name stays real text.
- Palette: dark teal backgrounds, green accents (rules, badges, soft glows); anchors report headers and now the auth email too.
- Logo in landing header/footer, sidebar, report headers, favicon, page title, guided tour, scan emails. Removed from results/report page header; downloadables keep it. Sizes: landing ~56px, sidebar/footer ~36px, Developer Report ~72px.
- Landing: feature card grids with distinct Lucide icons; ordered "How it works"; four two-column country cards (US, UK, EU, Canada).
- Signed-out: green Sign Up header button is first tour stop. Signed-in: "My Profile" button; sidebar account section (My Profile, Change Email, Sign Out).
- Downloadable report headers: dark teal with green bottom line; Developer Report boxed flush-left panel; Executive Summary original style; print/PDF-safe.
- Audit summary panel lists what was tested; green style on clean scans, amber otherwise. Clean-scan Developer Report omits page-wise issues at zero issues.
- Report tabs: All Pages, Affected Pages, Regional Compliance (Regional only); strict isolation; severity-card filters with empty states.
- Scan progress: live pages discovered vs. scanned. Scan form identical for both modes.
- Clean-scan pop-up has "Download Report" CTA above "Back to Home".
- **Magic-link email template:** dark teal card, green brand line, logo beside wordmark, green "Sign in to IntellADA" button, plain-link fallback, 60-min expiry notice, anti-phishing note. Kept in project at `supabase/email-templates/magic-link.html`.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind, hooks, Lucide React; no extra packages unless requested (per `.bolt/prompt`).
- Auth re-enabled via single flag; owner-scoped DB policies activated; scanner assigns ownership; profile creation via pre-existing trigger.
- Frontend-only auth rollout: flag, tour anchor/step, updated copy.
- "Manual Review Required" hidden everywhere; regional status types tightened accordingly.
- Regional scans use default (USA) framework; five fixed checks — list must not be extended. Legacy Color Contrast results kept in storage but hidden at load time.
- Downloaded reports self-contained: logo embedded as text/inline data for offline/email display.
- Scanner capture pipeline fixed and deployed (200 KB cap raised; settling period after network idle).
- **Branded magic-link email:** built-in Supabase email service retained; template must be pasted manually via database icon > Authentication > Email > Magic Link (not programmatically editable from project code). Brevo key on project is only for scheduled-scan emails, not magic-link.
- **Security posture verified:** magic links one-time, 60-minute default expiry; friendly message on expired/used links; sessions via official Supabase client, no tokens in app code; user isolation confirmed in DB.
- **Read-only public access tightened:** removed signed-out visitors' ability to delete legacy open-access projects; public data now strictly read-only. No changes to scanning engine, detection logic, or reports.
- Type check and production build pass; test data removed after verification.

## Open questions & assumptions

- Manual paste of the magic-link template into Supabase settings not yet confirmed done by user.
- Logo rendering in email clients unconfirmed; may need externally hosted logo URL if clients block inline images.
- Migration plan for legacy shared/public projects now accounts are live is undefined.
- Whether signed-out visitors should still create projects or only view shared links is unresolved.
- Custom email sender/branded sending domain proposed as follow-up — not confirmed.
- UK/EU/Canada regional scans unreachable from UI — presumed acceptable, unconfirmed.
- Old stored reports keep hidden legacy results; assumed no retroactive re-scan needed.
- Credtrio.com re-scan pending availability; needs fresh scan to verify capture fix.
- Browser-visual confirmation still pending: trimmed clean-scan report, pop-up CTA, audit summary panel, identical scan form, signup flow, updated tour, branded email.