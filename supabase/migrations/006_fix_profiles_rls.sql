-- ============================================================
-- 006_fix_profiles_rls.sql
-- Fix: allow service role to write to profiles table
-- Run in Supabase SQL Editor
-- ============================================================

-- 1. Create a SECURITY DEFINER function that bypasses RLS
--    This is called by the /api/init endpoint
CREATE OR REPLACE FUNCTION create_super_admin_profile(
  p_id        UUID,
  p_email     TEXT,
  p_full_name TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER  -- runs as table owner, bypasses RLS
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role, is_active, created_at, updated_at)
  VALUES (p_id, p_email, p_full_name, 'super_admin', true, NOW(), NOW())
  ON CONFLICT (id) DO UPDATE
    SET role = 'super_admin',
        is_active = true,
        full_name = p_full_name,
        updated_at = NOW();
END;
$$;

-- Grant execute to service role and anon (called from API)
GRANT EXECUTE ON FUNCTION create_super_admin_profile TO service_role;
GRANT EXECUTE ON FUNCTION create_super_admin_profile TO anon;
GRANT EXECUTE ON FUNCTION create_super_admin_profile TO authenticated;

-- 2. Fix profiles RLS policies so service role can always write
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop old conflicting policies
DROP POLICY IF EXISTS "service_role_all"      ON profiles;
DROP POLICY IF EXISTS "users_own_profile"     ON profiles;
DROP POLICY IF EXISTS "super_admin_read_all"  ON profiles;
DROP POLICY IF EXISTS "profiles_insert"       ON profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;

-- Users can read and update their own profile
CREATE POLICY "users_read_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Service role can do everything (key: USING(true) WITH CHECK(true))
CREATE POLICY "service_role_bypass" ON profiles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Super admin can read all profiles
CREATE POLICY "super_admin_read_profiles" ON profiles
  FOR SELECT
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role = 'super_admin'
    )
  );

-- Super admin can update profiles (activate/deactivate admins)
CREATE POLICY "super_admin_update_profiles" ON profiles
  FOR UPDATE
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role = 'super_admin'
    )
  );

-- Allow new profile inserts (triggered by auth signup)
CREATE POLICY "allow_profile_insert" ON profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id OR auth.uid() IS NULL);

-- ============================================================
-- 3. Also fix the enforce_single_super_admin trigger
--    (it may block the profile upsert)
-- ============================================================
DROP TRIGGER IF EXISTS enforce_single_super_admin_trigger ON profiles;
DROP FUNCTION IF EXISTS enforce_single_super_admin();

-- Recreate it properly
CREATE OR REPLACE FUNCTION enforce_single_super_admin()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role = 'super_admin' THEN
    IF EXISTS (
      SELECT 1 FROM profiles
      WHERE role = 'super_admin' AND id != NEW.id
    ) THEN
      RAISE EXCEPTION 'Only one super_admin is allowed.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER enforce_single_super_admin_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION enforce_single_super_admin();

SELECT 'Migration 006 complete. Now visit /api/init on your deployed site.' AS status;
