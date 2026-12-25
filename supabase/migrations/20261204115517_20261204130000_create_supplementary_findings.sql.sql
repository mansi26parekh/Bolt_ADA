/*
# Supplementary Findings for Standard Scans

## Plain-English summary
The Missing Alt Text and Broken ARIA References detectors move out of the
Advanced Accessibility (Regional Compliance) module into their own independent
"Supplementary Findings" module. This module runs for EVERY scan, including
Standard scans, and stores results in this new dedicated table.

- `missing_alt_text`: detects <img> elements without an alt attribute.
  Intentional alt="" (decorative images) is preserved and never flagged.
- `broken_aria_reference`: validates only aria-labelledby and aria-describedby
  against the ids present in the fully rendered DOM.

The Standard Scan's WAVE engine logic, results, score and counts are completely
unaffected: supplementary findings are computed and stored separately and are
never mixed into standard results.

## 1. New tables
- `supplementary_findings`: one row per supplementary check outcome per page.
  - `id` uuid primary key
  - `scan_id` -> scans (deleted with the scan)
  - `page_id` -> scan_pages (deleted with the page)
  - `check_id`: 'missing_alt_text' or 'broken_aria_reference'
  - `status`: 'pass' or 'finding'
  - `title`, `message`, `wcag`, `element`, `selector`
  - `created_at`

## 2. Modified tables
- None. No existing table or row is changed.

## 3. Security
- RLS enabled on `supplementary_findings`.
- Signed-in users may only READ findings for scans they own (scoped through
  `scans.user_id`), matching `advanced_findings`.
- No client INSERT/UPDATE/DELETE grants or policies: only the scan service
  (service role) writes these rows, matching `scan_results` and
  `advanced_findings`. All reads in the app go through the scan service.
*/

CREATE TABLE IF NOT EXISTS supplementary_findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id uuid NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
  page_id uuid NOT NULL REFERENCES scan_pages(id) ON DELETE CASCADE,
  check_id text NOT NULL CHECK (check_id IN ('missing_alt_text', 'broken_aria_reference')),
  status text NOT NULL CHECK (status IN ('pass', 'finding')),
  title text NOT NULL,
  message text NOT NULL,
  wcag text NOT NULL,
  element text,
  selector text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS supplementary_findings_scan_id_idx ON supplementary_findings(scan_id);
CREATE INDEX IF NOT EXISTS supplementary_findings_page_id_idx ON supplementary_findings(page_id);

ALTER TABLE supplementary_findings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON supplementary_findings FROM anon, authenticated;
GRANT SELECT ON supplementary_findings TO authenticated;
GRANT SELECT, INSERT, DELETE ON supplementary_findings TO service_role;

DROP POLICY IF EXISTS "Owners can read supplementary findings" ON supplementary_findings;
CREATE POLICY "Owners can read supplementary findings"
  ON supplementary_findings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM scans
      WHERE scans.id = supplementary_findings.scan_id
        AND scans.user_id = auth.uid()
    )
  );
