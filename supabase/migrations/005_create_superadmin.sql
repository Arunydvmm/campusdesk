-- ============================================================
-- 005_create_superadmin.sql
-- Creates the super admin user directly in Supabase
-- 
-- HOW TO USE:
-- 1. Go to Supabase Dashboard → SQL Editor
-- 2. Paste this entire file and run it
-- 3. Change the email and password below before running!
-- ============================================================

DO $$
DECLARE
  v_user_id UUID;
  v_email TEXT := 'superadmin@campusdeskaktu.com';  -- CHANGE THIS
  v_password TEXT := 'SuperAdmin@123456';        -- CHANGE THIS
  v_full_name TEXT := 'Super Administrator';
BEGIN

  -- Check if user already exists in auth
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = v_email;

  IF v_user_id IS NULL THEN
    -- Create the auth user
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      role,
      aud
    ) VALUES (
      gen_random_uuid(),
      '00000000-0000-0000-0000-000000000000',
      v_email,
      crypt(v_password, gen_salt('bf')),
      NOW(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', v_full_name),
      NOW(),
      NOW(),
      'authenticated',
      'authenticated'
    )
    RETURNING id INTO v_user_id;

    RAISE NOTICE 'Created auth user with id: %', v_user_id;
  ELSE
    -- Update password if user exists
    UPDATE auth.users
    SET encrypted_password = crypt(v_password, gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        updated_at = NOW()
    WHERE id = v_user_id;

    RAISE NOTICE 'Updated existing auth user with id: %', v_user_id;
  END IF;

  -- Upsert profile with super_admin role
  INSERT INTO public.profiles (id, email, full_name, role, is_active, created_at, updated_at)
  VALUES (v_user_id, v_email, v_full_name, 'super_admin', true, NOW(), NOW())
  ON CONFLICT (id) DO UPDATE
    SET role = 'super_admin',
        is_active = true,
        full_name = v_full_name,
        updated_at = NOW();

  RAISE NOTICE 'Super admin ready! Email: %, Login at: /superadmin-login', v_email;

END $$;

-- Verify it worked
SELECT id, email, role, is_active, created_at
FROM public.profiles
WHERE role = 'super_admin';
