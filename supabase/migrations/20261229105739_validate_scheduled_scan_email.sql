/*
# Validate scheduled scan report recipients in the database

1. Problem
   The `scheduled_scans.email` column accepted any text. The only check on it was
   a regular expression in the browser form, so a crafted request straight to the
   Data API could store any string and the scheduled-scan runner would hand that
   string to the email provider as a recipient.

2. Changes
   - Add CHECK constraint `scheduled_scans_email_valid` on `public.scheduled_scans`:
     the address must contain exactly one `@`, no whitespace, a dotted domain with
     a two-character-or-longer suffix, and be at most 254 characters (the RFC limit).

3. Security notes
   1. No grants or policies change; the constraint applies to every writer of the
      table, including the service role used by the scheduled-scan runner.
   2. Verified beforehand that no existing row violates the constraint, so this is
      a non-destructive addition.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'scheduled_scans_email_valid'
      AND conrelid = 'public.scheduled_scans'::regclass
  ) THEN
    ALTER TABLE public.scheduled_scans
      ADD CONSTRAINT scheduled_scans_email_valid
      CHECK (
        length(email) <= 254
        AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$'
      );
  END IF;
END $$;