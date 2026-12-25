/*
# Remove leftover signed-out privileges on the projects table

1. Background
   - The `projects` table still granted the signed-out (`anon`) role SELECT,
     INSERT (name, domain, url) and UPDATE (name, url, last_scan_id).
   - All four row level security policies on `projects` target the
     `authenticated` role only, so those grants give the signed-out role no
     rows today; they are leftovers from the period before sign-in existed.

2. Security changes
   - Revoke every privilege held by `anon` on `public.projects`, so the
     principle of least privilege holds and a future policy change cannot
     accidentally expose project rows to the public role.
   - No change to `authenticated` grants or to any policy, so the application
     keeps working exactly as before.

3. Important notes
   1. No data is read, written or deleted by this migration.
   2. Re-running it is safe: REVOKE on an already-revoked privilege is a no-op.
*/

REVOKE ALL PRIVILEGES ON TABLE public.projects FROM anon;
