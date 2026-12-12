/*
# Tighten public (signed-out) access on projects

1. Purpose
- Accounts are now live with magic-link sign-in. Signed-out visitors should have
  read-only access to legacy open-access data (so old shared report links keep
  working), but must not be able to modify or delete any data.

2. Changes
- Revoke the legacy DELETE privilege granted to the `anon` role on `projects`.
  The `anon` INSERT/UPDATE privileges on `projects` were already absent.
  Row Level Security still limits `anon` reads to projects with no owner
  (user_id IS NULL); owned projects were never readable by `anon`.

3. Security
- Read-only public report access preserved: `anon` keeps SELECT on projects,
  scans, scan_pages, scan_results, and advanced_findings (all further limited
  by RLS to unowned/open-access rows).
- No new privileges granted; this change only removes a destructive capability.
- No impact on signed-in users or the scanning engine.
*/

REVOKE DELETE ON public.projects FROM anon;
