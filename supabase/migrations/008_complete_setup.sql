-- ============================================================
-- 008_complete_setup.sql
-- Run this ONCE in Supabase SQL Editor
-- Creates all missing tables + fixes all permissions
-- ============================================================

-- ── Admin Permissions table ────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_permissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  permission  TEXT NOT NULL,
  granted_by  UUID REFERENCES profiles(id),
  granted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at  TIMESTAMPTZ,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(admin_id, permission)
);

-- ── Activity logs table ────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_logs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id         UUID REFERENCES profiles(id),
  admin_name       TEXT,
  action           TEXT NOT NULL,
  category         TEXT NOT NULL,
  resource_id      TEXT,
  resource_type    TEXT,
  previous_value   JSONB,
  new_value        JSONB,
  approval_status  TEXT,
  ip_address       TEXT,
  user_agent       TEXT,
  session_id       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Login history table ────────────────────────────────────
CREATE TABLE IF NOT EXISTS login_history (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES profiles(id),
  email         TEXT,
  role          TEXT,
  logged_in_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  logged_out_at TIMESTAMPTZ,
  ip_address    TEXT,
  user_agent    TEXT,
  success       BOOLEAN NOT NULL DEFAULT TRUE
);

-- ── Queries table (student queries) ───────────────────────
CREATE TABLE IF NOT EXISTS queries (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  UUID REFERENCES profiles(id) ON DELETE CASCADE,
  resource_id UUID REFERENCES resources(id) ON DELETE SET NULL,
  category    TEXT NOT NULL DEFAULT 'general',
  priority    TEXT NOT NULL DEFAULT 'low',
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Query responses table ──────────────────────────────────
CREATE TABLE IF NOT EXISTS query_responses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id      UUID REFERENCES queries(id) ON DELETE CASCADE,
  responder_id  UUID REFERENCES profiles(id),
  response_text TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── GRANT permissions to all tables ───────────────────────
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ── Fix profiles RLS ───────────────────────────────────────
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_bypass"      ON profiles;
DROP POLICY IF EXISTS "users_read_own"           ON profiles;
DROP POLICY IF EXISTS "users_update_own"         ON profiles;
DROP POLICY IF EXISTS "allow_profile_insert"     ON profiles;
DROP POLICY IF EXISTS "super_admin_read_all"     ON profiles;
DROP POLICY IF EXISTS "super_admin_update_profiles" ON profiles;

CREATE POLICY "service_role_bypass" ON profiles
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "users_read_own" ON profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "allow_profile_insert" ON profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- ── RLS for new tables ─────────────────────────────────────
ALTER TABLE admin_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_history     ENABLE ROW LEVEL SECURITY;
ALTER TABLE queries           ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_responses   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_bypass" ON admin_permissions FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_bypass" ON activity_logs     FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_bypass" ON login_history     FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_bypass" ON queries           FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_bypass" ON query_responses   FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "students_own_queries" ON queries
  FOR ALL TO authenticated USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

CREATE POLICY "auth_read_responses" ON query_responses
  FOR SELECT TO authenticated USING (true);

-- ── Re-grant after policy creation ────────────────────────
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;

SELECT 'Setup complete!' AS status,
       (SELECT COUNT(*) FROM profiles)           AS profiles_count,
       (SELECT COUNT(*) FROM resources)          AS resources_count,
       (SELECT COUNT(*) FROM admin_permissions)  AS permissions_count;
