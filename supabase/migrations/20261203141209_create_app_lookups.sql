/*
# Create app_lookups table

1. New Tables
- `app_lookups` - one row per Android app that visitors have looked up
  - `package_name` (text, primary key) - Google Play package id, e.g. com.whatsapp
  - `title` (text) - app name
  - `developer` (text) - developer name
  - `icon_url` (text) - app icon
  - `lookup_count` (integer) - how many times the app was looked up
  - `last_looked_up_at` (timestamptz)
2. Functions
- `record_app_lookup(...)` upserts a row and increments the counter. Only callable by service_role (the edge function).
3. Security
- RLS enabled. Public read-only (SELECT) for anon + authenticated since this is a public "recent apps" list.
- No insert/update/delete policies for anon/authenticated: writes happen only server-side via service_role.
*/

CREATE TABLE IF NOT EXISTS app_lookups (
  package_name text PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  developer text NOT NULL DEFAULT '',
  icon_url text NOT NULL DEFAULT '',
  lookup_count integer NOT NULL DEFAULT 1,
  last_looked_up_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS app_lookups_last_idx ON app_lookups (last_looked_up_at DESC);

ALTER TABLE app_lookups ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON app_lookups TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON app_lookups TO service_role;

DROP POLICY IF EXISTS "Public can read app lookups" ON app_lookups;
CREATE POLICY "Public can read app lookups" ON app_lookups FOR SELECT
TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION record_app_lookup(p_package text, p_title text, p_developer text, p_icon text)
RETURNS void
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  INSERT INTO app_lookups (package_name, title, developer, icon_url)
  VALUES (p_package, p_title, p_developer, p_icon)
  ON CONFLICT (package_name) DO UPDATE
  SET title = EXCLUDED.title,
      developer = EXCLUDED.developer,
      icon_url = EXCLUDED.icon_url,
      lookup_count = app_lookups.lookup_count + 1,
      last_looked_up_at = now();
END;
$$;

REVOKE EXECUTE ON FUNCTION record_app_lookup(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION record_app_lookup(text, text, text, text) TO service_role;
