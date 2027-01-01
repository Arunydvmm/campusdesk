-- Query assignment + student email directory + contact messages.

-- 1. Assign queries to specific admins
ALTER TABLE queries ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES profiles(id);
CREATE INDEX IF NOT EXISTS idx_queries_assigned_to ON queries(assigned_to);

-- 2. Directory of student emails collected from content requests,
--    queries and contact form — used for announcements/broadcasts.
CREATE TABLE IF NOT EXISTS student_emails (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email        TEXT NOT NULL UNIQUE,
  name         TEXT,
  source       TEXT NOT NULL DEFAULT 'unknown',
  user_id      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_student_emails_email ON student_emails(lower(email));

ALTER TABLE student_emails ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_bypass" ON student_emails;
CREATE POLICY "service_role_bypass" ON student_emails
  FOR ALL TO service_role USING (true) WITH CHECK (true);
GRANT ALL ON student_emails TO service_role;

-- Backfill from content requests that already captured emails
INSERT INTO student_emails (email, name, source)
SELECT DISTINCT lower(trim(email)), NULLIF(trim(name), ''), 'content_request'
FROM content_requests
WHERE email IS NOT NULL AND trim(email) <> ''
ON CONFLICT (email) DO NOTHING;

-- 3. Store contact-form submissions so staff can reply from the dashboard
CREATE TABLE IF NOT EXISTS contact_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  subject     TEXT,
  message     TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'new',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  replied_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status);

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_bypass" ON contact_messages;
CREATE POLICY "service_role_bypass" ON contact_messages
  FOR ALL TO service_role USING (true) WITH CHECK (true);
GRANT ALL ON contact_messages TO service_role;
