-- Login history table (was defined in 004/008 but never applied to production)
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

CREATE INDEX IF NOT EXISTS idx_login_history_user_id    ON login_history(user_id);
CREATE INDEX IF NOT EXISTS idx_login_history_logged_in  ON login_history(logged_in_at DESC);

ALTER TABLE login_history ENABLE ROW LEVEL SECURITY;

-- Super admins can view all login history
DROP POLICY IF EXISTS "super_admin_view_login_history" ON login_history;
CREATE POLICY "super_admin_view_login_history" ON login_history
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'super_admin'));

-- Users can view their own login history
DROP POLICY IF EXISTS "own_login_history" ON login_history;
CREATE POLICY "own_login_history" ON login_history
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Anyone (incl. anon) can insert login attempts — used for failed logins too
DROP POLICY IF EXISTS "insert_login_history" ON login_history;
CREATE POLICY "insert_login_history" ON login_history
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Service role bypass for server-side logging
DROP POLICY IF EXISTS "service_bypass" ON login_history;
CREATE POLICY "service_bypass" ON login_history
  FOR ALL TO service_role USING (true) WITH CHECK (true);
