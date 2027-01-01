-- Content Requests table
CREATE TABLE IF NOT EXISTS content_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES profiles(id),
  course_id UUID REFERENCES courses(id),
  semester_id UUID REFERENCES semesters(id),
  subject_name TEXT NOT NULL,
  resource_type TEXT NOT NULL DEFAULT 'notes',
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  fulfilled_resource_id UUID REFERENCES resources(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Advertisements table
CREATE TABLE IF NOT EXISTS advertisements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  image_url TEXT,
  link_url TEXT,
  placement TEXT NOT NULL DEFAULT 'homepage_bottom',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES profiles(id),
  starts_at TIMESTAMPTZ DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  click_count INT NOT NULL DEFAULT 0,
  impression_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE content_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertisements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_bypass_cr" ON content_requests FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "students_own_cr" ON content_requests FOR SELECT TO authenticated USING (student_id = auth.uid());
CREATE POLICY "students_insert_cr" ON content_requests FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());

CREATE POLICY "service_bypass_ads" ON advertisements FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "public_view_active_ads" ON advertisements FOR SELECT USING (is_active = true);

GRANT ALL ON content_requests TO service_role;
GRANT ALL ON advertisements TO service_role;
GRANT SELECT, INSERT ON content_requests TO authenticated;
GRANT SELECT ON advertisements TO authenticated;
