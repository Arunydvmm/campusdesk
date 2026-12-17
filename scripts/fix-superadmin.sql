-- Fix Superadmin Login
-- Run this in Supabase SQL Editor

-- Step 1: Delete any existing superadmin profiles (will be recreated)
DELETE FROM profiles WHERE role = 'super_admin';

-- Step 2: Delete any existing auth users with the superadmin email
DELETE FROM auth.users WHERE email = 'campusdeskaktu@gmail.com';

-- Step 3: Create new auth user (you'll need to set password manually in Supabase)
-- This creates the auth.users entry
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  created_by,
  last_sign_in_at,
  phone,
  phone_confirmed_at,
  phone_change,
  phone_change_token,
  phone_change_sent_at,
  confirmation_token,
  confirmation_sent_at,
  recovery_token,
  recovery_sent_at,
  email_change_token_new,
  email_change,
  email_change_sent_at,
  email_change_confirm_status,
  banned_until,
  reauthentication_token,
  reauthentication_sent_at,
  is_sso_user,
  deleted_at,
  is_anonymous
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'campusdeskaktu@gmail.com',
  crypt('SuperAdmin@123456', gen_salt('bf')), -- Default password: SuperAdmin@123456
  NOW(),
  NOW(),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Super Administrator"}',
  false,
  NULL,
  NULL,
  NULL,
  NULL,
  '',
  '',
  NULL,
  '',
  NULL,
  '',
  NULL,
  '',
  '',
  NULL,
  0,
  NULL,
  NULL,
  false,
  NULL,
  false
);

-- Step 4: Get the user ID we just created
DO $$
DECLARE
  new_user_id uuid;
BEGIN
  SELECT id INTO new_user_id FROM auth.users WHERE email = 'campusdeskaktu@gmail.com' LIMIT 1;
  
  -- Step 5: Create profile
  INSERT INTO profiles (id, email, full_name, role, is_active, created_at, updated_at)
  VALUES (new_user_id, 'campusdeskaktu@gmail.com', 'Super Administrator', 'super_admin', true, NOW(), NOW())
  ON CONFLICT (id) DO UPDATE SET
    role = 'super_admin',
    is_active = true,
    updated_at = NOW();
END $$;

-- Step 6: Verify
SELECT '✅ Superadmin created!' as status;
SELECT id, email, full_name, role, is_active FROM profiles WHERE role = 'super_admin';
