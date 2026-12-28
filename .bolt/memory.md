# Project memory

## Product intent & audience

- Web accessibility scanning/inspection tool ("IntellADA"): users create projects, run scans, view results, and share report links.
- Uses WAVE scanning engine; Standard Scan and Regional Compliance (Advanced Accessibility tab) scan modes.
- Magic-link auth (email sign-in, no password; same flow for new/returning users). Per-user project isolation active; legacy open-access scans and shared public report links work signed-out (strictly read-only).
- Downloadable reports: Developer Report and Executive Summary; client-facing deliverables even for clean scans.
- Regional compliance supported for USA, UK, EU, and Canada frameworks.

## Brand personality & voice

- Production-quality, polished presentation expected (see `.bolt/prompt`).
- Benefit-oriented, concise copy; wording errors treated as polish issues (e.g., corrected "Intellegent" typo in Product Hunt badge alt text).
- Guided tour copy matches actual behavior, including sign-up-first step.
- Compliance explanations as accessible plain-language summaries.
- Reports read as client-ready audit documents, not raw scanner dumps.
- Email copy follows brand voice: professional, reassuring, includes expiry notice and anti-phishing guidance.

## Visual design & UX direction

- "IntellADA" wordmark with cropped glowing wheelchair-and-ring logo; "Intell" white, "ADA" green; name stays real text.
- Palette: dark teal backgrounds, green accents (rules, badges, soft glows); anchors report headers and auth email.
- Logo in landing header/footer, sidebar, report headers, favicon, page title, guided tour, scan emails. Removed from results/report page header; downloadables keep it. Sizes: landing ~56px, sidebar/footer ~36px, Developer Report ~72px.
- Landing: feature card grids with distinct Lucide icons; ordered "How it works"; four two-column country cards.
- Signed-out: green Sign Up header button is first tour stop. Signed-in: profile button shows saved username with initials avatar; sidebar account section uses Lucide icons per item (My Profile, Sign Out).
- **Change Email lives only inside My Profile dialog** (not a standalone sidebar item); profile dialog header and action buttons polished.
- Downloadable report headers: dark teal with green bottom line; print/PDF-safe.
- Audit summary panel lists what was tested; green style on clean scans, amber otherwise. Clean-scan Developer Report omits page-wise issues at zero issues.
- Report tabs: All Pages, Affected Pages, Regional Compliance (Regional only); strict isolation; severity-card filters with empty states.
- Scan progress: live pages discovered vs. scanned. Scan form identical for both modes.
- Clean-scan pop-up has "Download Report" CTA above "Back to Home".
- **Product Hunt "Featured" badge on landing homepage**: centred under headline/description, above scan box; uses Product Hunt's dark theme variant to match dark teal; soft green glow lift on hover; slightly smaller on mobile; opens PH page in new tab with proper `rel` attributes; alt/description kept accessible.
- Magic-link email template: dark teal card, green brand line, logo beside wordmark, green sign-in button, plain-link fallback, 60-min expiry notice, anti-phishing note; at `supabase/email-templates/magic-link.html`.
- Keep section copy/layout stable when adding features; don't restructure unrelated sections.

## Decisions, constraints & rationale

- Tech stack: Vite + React (JSX), Tailwind, hooks, Lucide React; no extra packages unless requested (per `.bolt/prompt`).
- Auth re-enabled via single flag; owner-scoped DB policies activated; scanner assigns ownership; profile creation via pre-existing trigger.
- "Manual Review Required" hidden everywhere; regional status types tightened accordingly.
- Regional scans use default (USA) framework; five fixed checks — list must not be extended. Legacy Color Contrast results kept in storage but hidden at load time.
- Downloaded reports self-contained: logo embedded as text/inline data for offline/email display.
- Scanner capture pipeline fixed and deployed (200 KB cap raised; settling period after network idle).
- Branded magic-link email uses built-in Supabase email service; template pasted manually via Supabase dashboard (not programmatically editable from code). Brevo key only for scheduled-scan emails.
- Security posture verified: magic links one-time, 60-minute expiry; friendly expired/used-link messaging; sessions via official Supabase client, no tokens in app code; user isolation confirmed in DB.
- Public data strictly read-only; signed-out deletion of legacy projects removed.
- Type check and production build pass; test data removed after verification.

## Open questions & assumptions

- Manual paste of the magic-link template into Supabase settings not yet confirmed done by user.
- Logo rendering in email clients unconfirmed; may need externally hosted logo URL.
- Product Hunt badge on-screen appearance unverified; needs visual check in preview/live deploy.
- Migration plan for legacy shared/public projects now accounts are live is undefined.
- Whether signed-out visitors should still create projects or only view shared links is unresolved.
- Custom email sender/branded sending domain proposed as follow-up — not confirmed.
- UK/EU/Canada regional scans unreachable from UI — presumed acceptable, unconfirmed.
- Old stored reports keep hidden legacy results; assumed no retroactive re-scan needed.
- Credtrio.com re-scan pending availability; needs fresh scan to verify capture fix.
- Browser-visual confirmation still pending: trimmed clean-scan report, pop-up CTA, audit summary panel, signup flow, updated tour, branded email, profile UI, and PH badge.