/*
# Bound project name and address length

1. Problem
   `projects.name` and `projects.url` are writable by the signed-in owner through
   the Data API with no length limit. Both values are copied into scheduled scan
   emails (body and subject) and into exported reports, so an oversized or blank
   value written by a crafted request propagates into outbound mail.

2. Changes
   - Add CHECK constraint `projects_name_len`: name is non-blank and at most 200 characters.
   - Add CHECK constraint `projects_url_len`: url is non-blank and at most 2048 characters.

3. Security notes
   1. No grants or policies change. The app itself only ever writes an extracted
      domain as the name and a normal URL, so legitimate writes are unaffected.
   2. Verified beforehand that no existing row violates either constraint.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'projects_name_len' AND conrelid = 'public.projects'::regclass
  ) THEN
    ALTER TABLE public.projects
      ADD CONSTRAINT projects_name_len
      CHECK (btrim(name) <> '' AND length(name) <= 200);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'projects_url_len' AND conrelid = 'public.projects'::regclass
  ) THEN
    ALTER TABLE public.projects
      ADD CONSTRAINT projects_url_len
      CHECK (btrim(url) <> '' AND length(url) <= 2048);
  END IF;
END $$;