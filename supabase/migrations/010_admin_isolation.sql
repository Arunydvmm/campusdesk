-- Admin isolation: each admin only sees their own resources
-- Run in Supabase SQL Editor

-- Drop any existing broad resource policies for authenticated users
DROP POLICY IF EXISTS "admins_own_resources" ON resources;
DROP POLICY IF EXISTS "authenticated_read_resources" ON resources;
DROP POLICY IF EXISTS "users_read_published" ON resources;

-- Anyone can read published/approved resources (students browsing)
CREATE POLICY "public_read_approved" ON resources
  FOR SELECT
  USING (is_published = true AND status = 'approved');

-- Admins can only read THEIR OWN resources (all statuses)
CREATE POLICY "admin_own_resources_select" ON resources
  FOR SELECT
  TO authenticated
  USING (
    uploaded_by = auth.uid()
  );

-- Admins can only insert resources they own
CREATE POLICY "admin_own_resources_insert" ON resources
  FOR INSERT
  TO authenticated
  WITH CHECK (uploaded_by = auth.uid());

-- Admins can only update their own PENDING/REJECTED resources
CREATE POLICY "admin_own_resources_update" ON resources
  FOR UPDATE
  TO authenticated
  USING (
    uploaded_by = auth.uid()
    AND status IN ('pending', 'rejected')
  )
  WITH CHECK (uploaded_by = auth.uid());

-- Service role can do everything (for super admin operations)
DROP POLICY IF EXISTS "service_bypass_resources" ON resources;
CREATE POLICY "service_bypass_resources" ON resources
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Super admin can read all resources via service role (already covered above)

SELECT 'Admin isolation policies applied' AS status;
