-- Update Superadmin Email and Password
-- Run this in Supabase SQL Editor
-- This updates the existing superadmin without deleting it

-- Step 1: Find and update the existing superadmin profile
-- Change the email to campusdeskaktu@gmail.com
UPDATE profiles 
SET 
  email = 'campusdeskaktu@gmail.com',
  full_name = 'Super Administrator',
  role = 'super_admin',
  is_active = true,
  updated_at = NOW()
WHERE role = 'super_admin';

-- Step 2: Update the auth.users email
-- This syncs the auth user email with the profile email
UPDATE auth.users 
SET 
  email = 'campusdeskaktu@gmail.com',
  updated_at = NOW()
WHERE id IN (SELECT id FROM profiles WHERE role = 'super_admin');

-- Step 3: Update the identities table
UPDATE auth.identities 
SET 
  identity_data = jsonb_set(identity_data, '{email}', '"campusdeskaktu@gmail.com"')
WHERE user_id IN (SELECT id FROM profiles WHERE role = 'super_admin');

-- Step 4: To reset the password, you need to use Supabase Dashboard
-- Go to: Authentication → Users → Find the user → "Reset password"
-- Or use the "Send password reset" option

-- Step 5: Verify
SELECT '✅ Superadmin email updated!' as status;
SELECT id, email, full_name, role, is_active FROM profiles WHERE role = 'super_admin';
