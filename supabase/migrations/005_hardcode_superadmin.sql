-- ============================================================
-- 005_hardcode_superadmin.sql
-- Creates ONE super admin. Run once in Supabase SQL Editor.
--
-- After running, change password from Supabase Auth dashboard.
-- Only ONE super admin is allowed in the system.
-- ============================================================

-- Prevent more than one super_admin
CREATE OR REPLACE FUNCTION enforce_single_super_admin()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role = 'super_admin' THEN
    -- Check if a super_admin already exists (other than this row)
    IF EXISTS (
      SELECT 1 FROM profiles
      WHERE role = 'super_admin' AND id != NEW.id
    ) THEN
      RAISE EXCEPTION 'Only one super_admin is allowed in the system.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS enforce_single_super_admin_trigger ON profiles;
CREATE TRIGGER enforce_single_super_admin_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION enforce_single_super_admin();

-- ============================================================
-- CREATE THE SUPER ADMIN
-- Change these values before running:
--   email:    superadmin@campusdeskaktu.com
--   password: SuperAdmin@123456  (min 8 chars)
-- ============================================================

DO $$
DECLARE
  v_user_id    UUID;
  v_email      TEXT := 'superadmin@campusdeskaktu.com';
  v_password   TEXT := 'SuperAdmin@123456';
  v_full_name  TEXT := 'Super Administrator';
BEGIN

  -- Block if super admin already exists
  IF EXISTS (SELECT 1 FROM profiles WHERE role = 'super_admin') THEN
    RAISE NOTICE 'Super admin already exists. Skipping creation.';
    RETURN;
  END IF;

  -- Create auth user
  SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;

  IF v_user_id IS NULL THEN
    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, role, aud
    ) VALUES (
      gen_random_uuid(),
      '00000000-0000-0000-0000-000000000000',
      v_email,
      crypt(v_password, gen_salt('bf')),
      NOW(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', v_full_name),
      NOW(), NOW(), 'authenticated', 'authenticated'
    ) RETURNING id INTO v_user_id;
    RAISE NOTICE 'Auth user created: %', v_user_id;
  ELSE
    -- Confirm email and update password
    UPDATE auth.users SET
      encrypted_password = crypt(v_password, gen_salt('bf')),
      email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
      updated_at = NOW()
    WHERE id = v_user_id;
    RAISE NOTICE 'Auth user updated: %', v_user_id;
  END IF;

  -- Create profile
  INSERT INTO profiles (id, email, full_name, role, is_active, created_at, updated_at)
  VALUES (v_user_id, v_email, v_full_name, 'super_admin', true, NOW(), NOW())
  ON CONFLICT (id) DO UPDATE SET
    role = 'super_admin', is_active = true, updated_at = NOW();

  RAISE NOTICE '========================================';
  RAISE NOTICE 'Super admin created!';
  RAISE NOTICE 'Email:    %', v_email;
  RAISE NOTICE 'Password: %', v_password;
  RAISE NOTICE 'Login at: /superadmin-login';
  RAISE NOTICE '========================================';

END $$;

-- Verify
SELECT id, email, full_name, role, is_active FROM profiles WHERE role = 'super_admin';
