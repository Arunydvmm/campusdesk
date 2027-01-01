-- Unify content_requests: the public guest form (010 shape:
-- type/name/email/mobile/details) and the student request flow
-- (013 shape: student_id/course_id/semester_id/subject_name/
-- resource_type/description/fulfilled_resource_id) share this table.
-- Whichever CREATE TABLE ran first left the other column set missing —
-- add every column idempotently and relax NOT NULLs defensively.

ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS student_id UUID REFERENCES profiles(id);
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id);
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS semester_id UUID REFERENCES semesters(id);
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS subject_name TEXT;
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS resource_type TEXT;
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS fulfilled_resource_id UUID REFERENCES resources(id);
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS mobile TEXT;
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'request';
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS details TEXT;
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS resource_id UUID REFERENCES resources(id);

-- Drop NOT NULL on any variant-specific required columns so both
-- submission shapes can insert rows.
DO $$
DECLARE
  col TEXT;
BEGIN
  FOREACH col IN ARRAY ARRAY['name','email','details','subject_name','resource_type'] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'content_requests'
        AND column_name = col AND is_nullable = 'NO'
    ) THEN
      EXECUTE format('ALTER TABLE content_requests ALTER COLUMN %I DROP NOT NULL', col);
    END IF;
  END LOOP;
END $$;
