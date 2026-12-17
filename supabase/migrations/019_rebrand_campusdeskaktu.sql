-- Migration: Rebrand from CampusDeskAKTU to CampusDeskAKTUAKTU
-- This updates all database records containing "campusdeskaktu" or "CampusDeskAKTU"

-- Update profiles table
UPDATE profiles 
SET 
  full_name = REPLACE(full_name, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  email = REPLACE(email, 'campusdeskaktu', 'campusdeskaktuaktu'),
  updated_at = NOW()
WHERE full_name ILIKE '%campusdeskaktu%' OR email ILIKE '%campusdeskaktu%';

-- Update courses table
UPDATE courses 
SET 
  name = REPLACE(name, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  code = REPLACE(code, 'campusdeskaktu', 'campusdeskaktuaktu'),
  description = REPLACE(description, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdeskaktu%' OR code ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%';

-- Update resources table
UPDATE resources 
SET 
  title = REPLACE(title, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  description = REPLACE(description, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  tags = REPLACE(tags::text, 'campusdeskaktu', 'campusdeskaktuaktu')::jsonb,
  updated_at = NOW()
WHERE title ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%' OR tags::text ILIKE '%campusdeskaktu%';

-- Update subjects table
UPDATE subjects 
SET 
  name = REPLACE(name, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  code = REPLACE(code, 'campusdeskaktu', 'campusdeskaktuaktu'),
  description = REPLACE(description, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdeskaktu%' OR code ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%';

-- Update universities table
UPDATE universities 
SET 
  name = REPLACE(name, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  description = REPLACE(description, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%';

-- Update CMS content table
UPDATE cms_content 
SET 
  title = REPLACE(title, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  content = REPLACE(content, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  content = REPLACE(content, 'campusdeskaktu', 'campusdeskaktuaktu'),
  updated_at = NOW()
WHERE title ILIKE '%campusdeskaktu%' OR content ILIKE '%campusdeskaktu%';

-- Update resource types table
UPDATE resource_types 
SET 
  name = REPLACE(name, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  description = REPLACE(description, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%';

-- Update semesters table
UPDATE semesters 
SET 
  name = REPLACE(name, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  description = REPLACE(description, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%';

-- Update notifications table
UPDATE notifications 
SET 
  title = REPLACE(title, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  message = REPLACE(message, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  message = REPLACE(message, 'campusdeskaktu', 'campusdeskaktuaktu'),
  updated_at = NOW()
WHERE title ILIKE '%campusdeskaktu%' OR message ILIKE '%campusdeskaktu%';

-- Update queries table
UPDATE queries 
SET 
  subject = REPLACE(subject, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  message = REPLACE(message, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  message = REPLACE(message, 'campusdeskaktu', 'campusdeskaktuaktu'),
  updated_at = NOW()
WHERE subject ILIKE '%campusdeskaktu%' OR message ILIKE '%campusdeskaktu%';

-- Update content requests table
UPDATE content_requests 
SET 
  title = REPLACE(title, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  description = REPLACE(description, 'CampusDeskAKTU', 'CampusDeskAKTUAKTU'),
  description = REPLACE(description, 'campusdeskaktu', 'campusdeskaktuaktu'),
  updated_at = NOW()
WHERE title ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%';

-- Verify the changes
SELECT '✅ Rebrand migration completed!' as status;
SELECT COUNT(*) as profiles_updated FROM profiles WHERE full_name ILIKE '%campusdeskaktuaktu%' OR email ILIKE '%campusdeskaktuaktu%';
SELECT COUNT(*) as courses_updated FROM courses WHERE name ILIKE '%campusdeskaktuaktu%' OR code ILIKE '%campusdeskaktuaktu%';
SELECT COUNT(*) as resources_updated FROM resources WHERE title ILIKE '%campusdeskaktuaktu%' OR description ILIKE '%campusdeskaktuaktu%';
SELECT COUNT(*) as cms_updated FROM cms_content WHERE title ILIKE '%campusdeskaktuaktu%' OR content ILIKE '%campusdeskaktuaktu%';
