/*
# Temporary open access (accounts paused)

## Plain-English summary
Sign-up is paused until it is approved. While paused, anyone can use the scanner
without an account. Everything created without an account is "shared" data
(no owner): every visitor sees the same projects and scan history.
Any data that belongs to a signed-in account stays private to that account.

## 1. Modified tables / security
- `projects`: visitors (anon) may read, create, rename/update and delete projects
  that have NO owner (user_id IS NULL). Same column-limited grants as signed-in users:
  INSERT (name, domain, url), UPDATE (name, url, last_scan_id).
- `scans`, `scan_pages`, `scan_results`, `advanced_findings`: visitors may READ rows
  belonging to unowned scans. Writes stay server-only.
- `profiles`, `scheduled_scans`, `shared_reports`: unchanged, no visitor access.

## 2. Data integrity
- New partial unique index: one unowned project per domain (no duplicates exist today).
- `check_project_scan` trigger now compares owners with IS NOT DISTINCT FROM so an
  unowned project can point at its own unowned scan. Owned projects keep the same check.

## 3. Turning accounts back on later
Drop the policies named "Open access ..." and revoke the anon grants added here.
Signed-in ownership policies are untouched and continue to work alongside this.

## 4. Notes
1. No data is deleted or changed. The 22 existing unowned scans become visible again.
*/

CREATE UNIQUE INDEX IF NOT EXISTS projects_open_domain_unique ON projects(domain) WHERE user_id IS NULL;

CREATE OR REPLACE FUNCTION public.check_project_scan()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.last_scan_id IS DISTINCT FROM OLD.last_scan_id AND NEW.last_scan_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.scans s
    WHERE s.id::text = NEW.last_scan_id::text
      AND s.user_id IS NOT DISTINCT FROM NEW.user_id
      AND s.project_id = NEW.id
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN NEW;
END
$function$;

GRANT SELECT, DELETE ON projects TO anon;
GRANT INSERT (name, domain, url) ON projects TO anon;
GRANT UPDATE (name, url, last_scan_id) ON projects TO anon;
GRANT SELECT ON scans, scan_pages, scan_results, advanced_findings TO anon;

DROP POLICY IF EXISTS "Open access read projects" ON projects;
CREATE POLICY "Open access read projects" ON projects FOR SELECT
  TO anon USING (user_id IS NULL);

DROP POLICY IF EXISTS "Open access create projects" ON projects;
CREATE POLICY "Open access create projects" ON projects FOR INSERT
  TO anon WITH CHECK (user_id IS NULL);

DROP POLICY IF EXISTS "Open access update projects" ON projects;
CREATE POLICY "Open access update projects" ON projects FOR UPDATE
  TO anon USING (user_id IS NULL) WITH CHECK (user_id IS NULL);

DROP POLICY IF EXISTS "Open access delete projects" ON projects;
CREATE POLICY "Open access delete projects" ON projects FOR DELETE
  TO anon USING (user_id IS NULL);

DROP POLICY IF EXISTS "Open access read scans" ON scans;
CREATE POLICY "Open access read scans" ON scans FOR SELECT
  TO anon USING (user_id IS NULL);

DROP POLICY IF EXISTS "Open access read scan pages" ON scan_pages;
CREATE POLICY "Open access read scan pages" ON scan_pages FOR SELECT
  TO anon USING (EXISTS (SELECT 1 FROM scans WHERE scans.id = scan_pages.scan_id AND scans.user_id IS NULL));

DROP POLICY IF EXISTS "Open access read scan results" ON scan_results;
CREATE POLICY "Open access read scan results" ON scan_results FOR SELECT
  TO anon USING (EXISTS (SELECT 1 FROM scans WHERE scans.id = scan_results.scan_id AND scans.user_id IS NULL));

DROP POLICY IF EXISTS "Open access read advanced findings" ON advanced_findings;
CREATE POLICY "Open access read advanced findings" ON advanced_findings FOR SELECT
  TO anon USING (EXISTS (SELECT 1 FROM scans WHERE scans.id = advanced_findings.scan_id AND scans.user_id IS NULL));
