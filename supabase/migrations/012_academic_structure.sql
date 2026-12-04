-- Import history
CREATE TABLE IF NOT EXISTS academic_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  imported_by UUID REFERENCES profiles(id),
  mode TEXT NOT NULL, -- 'create_only', 'update_existing'
  status TEXT NOT NULL DEFAULT 'pending', -- pending, processing, completed, failed
  total_rows INT DEFAULT 0,
  created_rows INT DEFAULT 0,
  updated_rows INT DEFAULT 0,
  skipped_rows INT DEFAULT 0,
  failed_rows INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS academic_import_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id UUID REFERENCES academic_imports(id) ON DELETE CASCADE,
  row_number INT,
  course_code TEXT,
  subject_code TEXT,
  action TEXT,
  status TEXT, -- success, skipped, error
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT ALL ON academic_imports TO service_role, authenticated;
GRANT ALL ON academic_import_logs TO service_role, authenticated;
