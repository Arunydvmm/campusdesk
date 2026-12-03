-- Fix: allow users to read their OWN profile row
-- This is what was blocking login after sign-in

-- Drop any conflicting policies
DROP POLICY IF EXISTS "users_read_own"              ON profiles;
DROP POLICY IF EXISTS "users_own_profile"           ON profiles;
DROP POLICY IF EXISTS "Enable read access for all"  ON profiles;
DROP POLICY IF EXISTS "profiles_select_own"         ON profiles;

-- Allow any authenticated user to read their own profile
CREATE POLICY "users_read_own" ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Allow any authenticated user to update their own profile
DROP POLICY IF EXISTS "users_update_own" ON profiles;
CREATE POLICY "users_update_own" ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow insert for new signups
DROP POLICY IF EXISTS "allow_profile_insert" ON profiles;
CREATE POLICY "allow_profile_insert" ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Service role bypass (should work by default but be explicit)
DROP POLICY IF EXISTS "service_role_bypass" ON profiles;
CREATE POLICY "service_role_bypass" ON profiles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Super admin can read ALL profiles
DROP POLICY IF EXISTS "super_admin_read_profiles"   ON profiles;
DROP POLICY IF EXISTS "super_admin_read_all"        ON profiles;
CREATE POLICY "super_admin_read_all" ON profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
  );

SELECT 'RLS policies updated. Users can now read their own profile.' AS status;
