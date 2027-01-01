-- Student↔admin messaging on tracking links + rejection reason/appeal.

ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS appealed_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS content_request_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  UUID NOT NULL REFERENCES content_requests(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL DEFAULT 'student',   -- student | admin
  sender_name TEXT,
  message     TEXT NOT NULL,
  is_appeal   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_crm_request ON content_request_messages(request_id, created_at);

ALTER TABLE content_request_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_bypass" ON content_request_messages;
CREATE POLICY "service_role_bypass" ON content_request_messages
  FOR ALL TO service_role USING (true) WITH CHECK (true);
GRANT ALL ON content_request_messages TO service_role;
