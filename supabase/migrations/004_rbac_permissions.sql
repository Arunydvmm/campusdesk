-- ============================================================
-- 004_rbac_permissions.sql
-- Admin permissions, activity logs, login history
-- Run in Supabase SQL Editor
-- ============================================================

-- ── Admin Permissions ──────────────────────────────────────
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

-- ── Activity / Audit Logs (immutable) ─────────────────────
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

-- ── Login History ──────────────────────────────────────────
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

-- ── RLS ───────────────────────────────────────────────────

ALTER TABLE admin_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_history     ENABLE ROW LEVEL SECURITY;

-- Super admin can do anything with permissions
DROP POLICY IF EXISTS "super_admin_all_permissions" ON admin_permissions;
CREATE POLICY "super_admin_all_permissions" ON admin_permissions
  FOR ALL USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

-- Admin can only view their own permissions
DROP POLICY IF EXISTS "admin_view_own_permissions" ON admin_permissions;
CREATE POLICY "admin_view_own_permissions" ON admin_permissions
  FOR SELECT USING (admin_id = auth.uid());

-- Super admin can read all logs
DROP POLICY IF EXISTS "super_admin_view_logs" ON activity_logs;
CREATE POLICY "super_admin_view_logs" ON activity_logs
  FOR SELECT USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

-- Service role can insert logs (backend only)
DROP POLICY IF EXISTS "service_insert_logs" ON activity_logs;
CREATE POLICY "service_insert_logs" ON activity_logs
  FOR INSERT WITH CHECK (true);

-- NO UPDATE or DELETE on activity_logs for anyone (audit immutability)
-- (No policies created = no access)

-- Login history
DROP POLICY IF EXISTS "super_admin_view_login_history" ON login_history;
CREATE POLICY "super_admin_view_login_history" ON login_history
  FOR SELECT USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "own_login_history" ON login_history;
CREATE POLICY "own_login_history" ON login_history
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert_login_history" ON login_history;
CREATE POLICY "insert_login_history" ON login_history
  FOR INSERT WITH CHECK (true);

-- ── Indexes ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_admin_permissions_admin_id  ON admin_permissions(admin_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_admin_id      ON activity_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at    ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_history_user_id       ON login_history(user_id);
