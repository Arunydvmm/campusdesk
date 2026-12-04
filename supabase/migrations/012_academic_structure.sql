-- Academic Structure Import tables
-- Run in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS academic_imports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename    TEXT NOT NULL,
  imported_by UUID REFERENCES profiles(id),
  mode        TEXT NOT NULL DEFAULT 'create_only',
  status      TEXT NOT NULL DEFAULT 'completed',
  total_rows  INT  NOT NULL DEFAULT 0,
  created_rows INT NOT NULL DEFAULT 0,
  updated_rows INT NOT NULL DEFAULT 0,
  skipped_rows INT NOT NULL DEFAULT 0,
  failed_rows  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS academic_import_logs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id  UUID REFERENCES academic_imports(id) ON DELETE CASCADE,
  row_number INT,
  course_code TEXT,
  subject_code TEXT,
  action      TEXT,
  status      TEXT,
  message     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE academic_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_import_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_role_imports" ON academic_imports
  FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_import_logs" ON academic_import_logs
  FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "super_admin_view_imports" ON academic_imports
  FOR SELECT TO authenticated
  USING (EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'));
CREATE POLICY "super_admin_view_logs" ON academic_import_logs
  FOR SELECT TO authenticated
  USING (EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'));

GRANT ALL ON academic_imports TO service_role;
GRANT ALL ON academic_import_logs TO service_role;
GRANT SELECT ON academic_imports TO authenticated;
GRANT SELECT ON academic_import_logs TO authenticated;

SELECT 'Migration 012 complete' AS status;
