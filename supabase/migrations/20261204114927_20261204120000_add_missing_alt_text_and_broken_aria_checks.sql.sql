/*
# Supplementary detectors: Missing Alt Text and Broken ARIA References

## Plain-English summary
Two additional independent checks join the Advanced Accessibility module:
- `missing_alt_text`: detects <img> elements without an alt attribute.
  Intentional alt="" (decorative images) is preserved and never flagged.
- `broken_aria_reference`: validates only aria-labelledby and aria-describedby
  against the ids present in the fully rendered DOM.

These checks remain fully independent of the WAVE engine: same separate table,
same statuses, no effect on WAVE results, scores, counts or Inspect Mode.

## Changes
- `advanced_findings.check_id` CHECK constraint now also allows
  'missing_alt_text' and 'broken_aria_reference'. No existing rows are changed.

## Security
- Unchanged: RLS, grants and policies on `advanced_findings` stay as they are.
  Only the scan service (service role) writes these rows.
*/

ALTER TABLE advanced_findings DROP CONSTRAINT advanced_findings_check_id_check;

ALTER TABLE advanced_findings ADD CONSTRAINT advanced_findings_check_id_check
  CHECK (check_id IN (
    'duplicate_ids', 'heading_structure', 'landmarks', 'table_headers',
    'positive_tabindex', 'color_contrast', 'missing_alt_text', 'broken_aria_reference'
  ));
