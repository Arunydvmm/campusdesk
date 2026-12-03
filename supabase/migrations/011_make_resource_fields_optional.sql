-- Make location fields optional in resources table
-- Run in Supabase SQL Editor

ALTER TABLE resources 
  ALTER COLUMN semester_id  DROP NOT NULL,
  ALTER COLUMN subject_id   DROP NOT NULL,
  ALTER COLUMN university_id DROP NOT NULL,
  ALTER COLUMN course_id    DROP NOT NULL;

-- Make uploaded_by optional too (use uploaded_by not created_by)
ALTER TABLE resources 
  ALTER COLUMN uploaded_by DROP NOT NULL;

-- Verify
SELECT column_name, is_nullable
FROM information_schema.columns
WHERE table_name = 'resources' AND table_schema = 'public'
  AND column_name IN ('semester_id','subject_id','university_id','course_id','uploaded_by')
ORDER BY column_name;
