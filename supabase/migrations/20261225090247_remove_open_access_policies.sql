/*
# Remove open access: signed-out visitors get no data access

1. Purpose
- Accounts are live (magic-link). Signed-out visitors must no longer see or
  interact with any scan data. Legacy "open access" (user_id IS NULL) rows
  become invisible to the public. Signed-in users keep full owner-scoped
  access, and shared public report links keep working (they are served by the
  ada-scan edge function with the service-role key via the /public/ route).

2. Policy changes (drop anon open-access policies)
- projects:      drop "Open access create/read/update/delete projects"
- scans:         drop "Open access read scans"
- scan_results:  drop "Open access read scan results"
- scan_pages:    drop "Open access read scan pages"
- advanced_findings: drop "Open access read advanced findings"

3. Privilege changes
- Revoke SELECT on scans, scan_results, scan_pages, advanced_findings from
  anon (projects already had anon DELETE revoked earlier). Authenticated
  grants and owner-scoped policies are unchanged.

4. Security
- Signed-out visitors: zero read/write on all scan data (deny by default).
- Signed-in users: unchanged, owner-scoped via auth.uid() policies.
- Edge functions using the service role are unaffected (service_role bypasses
  RLS and its grants remain).
- No scanning/detection logic changes.
*/

DROP POLICY IF EXISTS "Open access create projects" ON public.projects;
DROP POLICY IF EXISTS "Open access read projects" ON public.projects;
DROP POLICY IF EXISTS "Open access update projects" ON public.projects;
DROP POLICY IF EXISTS "Open access delete projects" ON public.projects;
DROP POLICY IF EXISTS "Open access read scans" ON public.scans;
DROP POLICY IF EXISTS "Open access read scan results" ON public.scan_results;
DROP POLICY IF EXISTS "Open access read scan pages" ON public.scan_pages;
DROP POLICY IF EXISTS "Open access read advanced findings" ON public.advanced_findings;

REVOKE SELECT ON public.scans FROM anon;
REVOKE SELECT ON public.scan_results FROM anon;
REVOKE SELECT ON public.scan_pages FROM anon;
REVOKE SELECT ON public.advanced_findings FROM anon;
