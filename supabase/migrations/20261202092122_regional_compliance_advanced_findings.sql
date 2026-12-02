/*
# Regional Compliance scan mode and Advanced Accessibility findings

## Plain-English summary
Scans can now run in "Standard" mode (exactly as before) or "Regional Compliance"
mode. Regional Compliance runs the unchanged standard (WAVE) scan and additionally a
separate Advanced Accessibility module. Advanced results are stored in their own table
so they never mix with, or change, the standard results, counts, or score.

## 1. Modified tables
- `scans`
  - `scan_mode` (text, NOT NULL, default 'standard'): 'standard' or 'regional'.
    All existing scans become 'standard' automatically, so nothing changes for them.
  - `region` (text, nullable): 'usa', 'uk', 'eu' or 'canada'. Required only for
    regional scans; must be empty for standard scans.

## 2. New tables
- `advanced_findings`: one row per Advanced check outcome per page.
  - `id` uuid primary key
  - `scan_id` -> scans (deleted with the scan)
  - `page_id` -> scan_pages (deleted with the page)
  - `region`, `framework`, `reference`: the selected region and applicable
    framework/reference, attached only to advanced findings
  - `check_id`: one of the six advanced checks
  - `status`: 'pass', 'finding', 'potential_risk' or 'manual_review'
  - `title`, `message`, `wcag`, `element`, `selector`
  - `created_at`

## 3. Security
- RLS enabled on `advanced_findings`.
- Signed-in users may only READ findings for scans they own (scoped through `scans.user_id`).
- No client INSERT/UPDATE/DELETE grants or policies: only the scan service
  (service role) writes these rows, matching `scan_results`.
- Clients cannot set `scan_mode` / `region`: scans remain server-written only.

## 4. Notes
1. No existing data is modified or removed.
2. Public shared reports are served by the scan service, which includes advanced
   findings only for reports already registered as shared.
*/

ALTER TABLE scans ADD COLUMN IF NOT EXISTS scan_mode text NOT NULL DEFAULT 'standard';
ALTER TABLE scans ADD COLUMN IF NOT EXISTS region text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'scans_scan_mode_check') THEN
    ALTER TABLE scans ADD CONSTRAINT scans_scan_mode_check
      CHECK (scan_mode IN ('standard', 'regional'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'scans_region_check') THEN
    ALTER TABLE scans ADD CONSTRAINT scans_region_check
      CHECK (
        (scan_mode = 'standard' AND region IS NULL)
        OR (scan_mode = 'regional' AND region IN ('usa', 'uk', 'eu', 'canada'))
      );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS advanced_findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id uuid NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
  page_id uuid NOT NULL REFERENCES scan_pages(id) ON DELETE CASCADE,
  region text NOT NULL CHECK (region IN ('usa', 'uk', 'eu', 'canada')),
  framework text NOT NULL,
  reference text NOT NULL,
  check_id text NOT NULL CHECK (check_id IN ('duplicate_ids', 'heading_structure', 'landmarks', 'table_headers', 'positive_tabindex', 'color_contrast')),
  status text NOT NULL CHECK (status IN ('pass', 'finding', 'potential_risk', 'manual_review')),
  title text NOT NULL,
  message text NOT NULL,
  wcag text NOT NULL,
  element text,
  selector text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS advanced_findings_scan_id_idx ON advanced_findings(scan_id);
CREATE INDEX IF NOT EXISTS advanced_findings_page_id_idx ON advanced_findings(page_id);

ALTER TABLE advanced_findings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON advanced_findings FROM anon, authenticated;
GRANT SELECT ON advanced_findings TO authenticated;
GRANT SELECT, INSERT, DELETE ON advanced_findings TO service_role;

DROP POLICY IF EXISTS "Owners can read advanced findings" ON advanced_findings;
CREATE POLICY "Owners can read advanced findings"
  ON advanced_findings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM scans
      WHERE scans.id = advanced_findings.scan_id
        AND scans.user_id = auth.uid()
    )
  );
