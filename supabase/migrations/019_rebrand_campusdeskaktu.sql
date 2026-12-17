-- Migration: Rebrand from CampusDesk to CampusDeskAKTU
-- This updates all database records containing "campusdesk" or "CampusDesk"

-- Update profiles table
UPDATE profiles 
SET 
  full_name = REPLACE(full_name, 'CampusDesk', 'CampusDeskAKTU'),
  email = REPLACE(email, 'campusdesk', 'campusdeskaktu'),
  updated_at = NOW()
WHERE full_name ILIKE '%campusdesk%' OR email ILIKE '%campusdesk%';

-- Update courses table
UPDATE courses 
SET 
  name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
  code = REPLACE(code, 'campusdesk', 'campusdeskaktu'),
  description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR code ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Update resources table
UPDATE resources 
SET 
  title = REPLACE(title, 'CampusDesk', 'CampusDeskAKTU'),
  description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
  updated_at = NOW()
WHERE title ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Update tags array in resources (text[] type)
UPDATE resources 
SET 
  tags = (
    SELECT array_agg(REPLACE(tag, 'campusdesk', 'campusdeskaktu'))
    FROM unnest(tags) AS tag
  )
WHERE tags IS NOT NULL AND array_length(tags, 1) > 0;

-- Update subjects table
UPDATE subjects 
SET 
  name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
  code = REPLACE(code, 'campusdesk', 'campusdeskaktu'),
  description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR code ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Update universities table
UPDATE universities 
SET 
  name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
  description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Update CMS content table (content is jsonb, cast to text)
UPDATE cms_content 
SET 
  title = REPLACE(title, 'CampusDesk', 'CampusDeskAKTU'),
  content = REPLACE(content::text, 'CampusDesk', 'CampusDeskAKTU')::jsonb,
  content = REPLACE(content::text, 'campusdesk', 'campusdeskaktu')::jsonb,
  updated_at = NOW()
WHERE title ILIKE '%campusdesk%' OR content::text ILIKE '%campusdesk%';

-- Update resource types table
UPDATE resource_types 
SET 
  name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
  description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Update semesters table
UPDATE semesters 
SET 
  name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
  description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
  updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Update notifications table
UPDATE notifications 
SET 
  title = REPLACE(title, 'CampusDesk', 'CampusDeskAKTU'),
  message = REPLACE(message, 'CampusDesk', 'CampusDeskAKTU'),
  message = REPLACE(message, 'campusdesk', 'campusdeskaktu'),
  updated_at = NOW()
WHERE title ILIKE '%campusdesk%' OR message ILIKE '%campusdesk%';

-- Update queries table
UPDATE queries 
SET 
  subject = REPLACE(subject, 'CampusDesk', 'CampusDeskAKTU'),
  message = REPLACE(message, 'CampusDesk', 'CampusDeskAKTU'),
  message = REPLACE(message, 'campusdesk', 'campusdeskaktu'),
  updated_at = NOW()
WHERE subject ILIKE '%campusdesk%' OR message ILIKE '%campusdesk%';

-- Update content requests table
UPDATE content_requests 
SET 
  title = REPLACE(title, 'CampusDesk', 'CampusDeskAKTU'),
  description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
  description = REPLACE(description, 'campusdesk', 'campusdeskaktu'),
  updated_at = NOW()
WHERE title ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Verify the changes
SELECT '✅ Rebrand migration completed!' as status;
SELECT COUNT(*) as profiles_updated FROM profiles WHERE full_name ILIKE '%campusdeskaktu%' OR email ILIKE '%campusdeskaktu%';
SELECT COUNT(*) as courses_updated FROM courses WHERE name ILIKE '%campusdeskaktu%' OR code ILIKE '%campusdeskaktu%';
SELECT COUNT(*) as resources_updated FROM resources WHERE title ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%';
SELECT COUNT(*) as cms_updated FROM cms_content WHERE title ILIKE '%campusdeskaktu%' OR content::text ILIKE '%campusdeskaktu%';
