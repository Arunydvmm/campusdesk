-- Reset Superadmin Password
-- Run this in Supabase SQL Editor
-- This will delete the old superadmin and create a new one with a known password

-- IMPORTANT: Change 'NEW_PASSWORD_HERE' to your desired password
-- Default: SuperAdmin@123456

-- Step 1: Delete existing superadmin profile
DELETE FROM profiles WHERE role = 'super_admin';

-- Step 2: Delete existing auth user with this email
DELETE FROM auth.users WHERE email = 'campusdeskaktu@gmail.com';

-- Step 3: Create new auth user with known password
-- Password is hashed using bcrypt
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
  confirmation_token,
  confirmation_sent_at,
  recovery_token,
  recovery_sent_at,
  email_change_token_new,
  email_change,
  email_change_sent_at,
  email_change_confirm_status
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'campusdeskaktu@gmail.com',
  crypt('SuperAdmin@123456', gen_salt('bf')), -- Change this password
  NOW(),
  NOW(),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Super Administrator"}',
  false,
  '',
  NULL,
  '',
  NULL,
  '',
  '',
  NULL,
  0
);

-- Step 4: Create profile for the new user
INSERT INTO profiles (id, email, full_name, role, is_active, created_at, updated_at)
SELECT 
  id,
  'campusdeskaktu@gmail.com',
  'Super Administrator',
  'super_admin',
  true,
  NOW(),
  NOW()
FROM auth.users
WHERE email = 'campusdeskaktu@gmail.com'
LIMIT 1;

-- Step 5: Verify
SELECT '✅ Superadmin reset complete!' as status;
SELECT id, email, full_name, role, is_active FROM profiles WHERE role = 'super_admin';
