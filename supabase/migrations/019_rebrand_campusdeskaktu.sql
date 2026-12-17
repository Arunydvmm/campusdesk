-- Migration: Rebrand from CampusDesk to CampusDeskAKTU
-- Run each section separately in Supabase SQL Editor

-- Part 1: Update profiles
UPDATE profiles 
SET full_name = REPLACE(full_name, 'CampusDesk', 'CampusDeskAKTU'),
    email = REPLACE(email, 'campusdesk', 'campusdeskaktu'),
    updated_at = NOW()
WHERE full_name ILIKE '%campusdesk%' OR email ILIKE '%campusdesk%';

-- Part 2: Update courses
UPDATE courses 
SET name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
    code = REPLACE(code, 'campusdesk', 'campusdeskaktu'),
    description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
    updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR code ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Part 3: Update resources
UPDATE resources 
SET title = REPLACE(title, 'CampusDesk', 'CampusDeskAKTU'),
    description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
    updated_at = NOW()
WHERE title ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Part 4: Update resources tags (text[] array)
UPDATE resources 
SET tags = (
  SELECT array_agg(REPLACE(tag, 'campusdesk', 'campusdeskaktu'))
  FROM unnest(tags) AS tag
)
WHERE tags IS NOT NULL AND array_length(tags, 1) > 0;

-- Part 5: Update CMS content (jsonb - combine both replacements)
UPDATE cms_content 
SET title = REPLACE(title, 'CampusDesk', 'CampusDeskAKTU'),
    content = REPLACE(
      REPLACE(content::text, 'CampusDesk', 'CampusDeskAKTU'),
      'campusdesk', 'campusdeskaktu'
    )::jsonb,
    updated_at = NOW()
WHERE title ILIKE '%campusdesk%' OR content::text ILIKE '%campusdesk%';

-- Part 6: Update subjects
UPDATE subjects 
SET name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
    code = REPLACE(code, 'campusdesk', 'campusdeskaktu'),
    description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
    updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR code ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Part 7: Update universities
UPDATE universities 
SET name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
    description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
    updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Part 8: Update resource types
UPDATE resource_types 
SET name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
    description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
    updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Part 9: Update semesters
UPDATE semesters 
SET name = REPLACE(name, 'CampusDesk', 'CampusDeskAKTU'),
    description = REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
    updated_at = NOW()
WHERE name ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Part 10: Update notifications
UPDATE notifications 
SET title = REPLACE(title, 'CampusDesk', 'CampusDeskAKTU'),
    message = REPLACE(
      REPLACE(message, 'CampusDesk', 'CampusDeskAKTU'),
      'campusdesk', 'campusdeskaktu'
    ),
    updated_at = NOW()
WHERE title ILIKE '%campusdesk%' OR message ILIKE '%campusdesk%';

-- Part 11: Update queries
UPDATE queries 
SET subject = REPLACE(subject, 'CampusDesk', 'CampusDeskAKTU'),
    message = REPLACE(
      REPLACE(message, 'CampusDesk', 'CampusDeskAKTU'),
      'campusdesk', 'campusdeskaktu'
    ),
    updated_at = NOW()
WHERE subject ILIKE '%campusdesk%' OR message ILIKE '%campusdesk%';

-- Part 12: Update content requests
UPDATE content_requests 
SET title = REPLACE(title, 'CampusDesk', 'CampusDeskAKTU'),
    description = REPLACE(
      REPLACE(description, 'CampusDesk', 'CampusDeskAKTU'),
      'campusdesk', 'campusdeskaktu'
    ),
    updated_at = NOW()
WHERE title ILIKE '%campusdesk%' OR description ILIKE '%campusdesk%';

-- Verify the changes
SELECT '✅ Rebrand migration completed!' as status;
SELECT COUNT(*) as profiles_updated FROM profiles WHERE full_name ILIKE '%campusdeskaktu%' OR email ILIKE '%campusdeskaktu%';
SELECT COUNT(*) as courses_updated FROM courses WHERE name ILIKE '%campusdeskaktu%' OR code ILIKE '%campusdeskaktu%';
SELECT COUNT(*) as resources_updated FROM resources WHERE title ILIKE '%campusdeskaktu%' OR description ILIKE '%campusdeskaktu%';
SELECT COUNT(*) as cms_updated FROM cms_content WHERE title ILIKE '%campusdeskaktu%' OR content::text ILIKE '%campusdeskaktu%';
