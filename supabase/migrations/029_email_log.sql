-- Record of every email sent through the platform (Resend).
-- Written best-effort from lib/email.ts send() and direct Resend calls.

CREATE TABLE IF NOT EXISTS email_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  to_emails   TEXT NOT NULL,            -- comma-separated recipients
  to_count    INTEGER NOT NULL DEFAULT 1,
  subject     TEXT NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'general',  -- welcome, query_response, custom, broadcast, contact, request...
  from_addr   TEXT,
  status      TEXT NOT NULL DEFAULT 'sent',     -- sent | failed | skipped
  error       TEXT,
  resend_id   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_email_log_created ON email_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_log_status ON email_log(status);

ALTER TABLE email_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_bypass" ON email_log;
CREATE POLICY "service_role_bypass" ON email_log
  FOR ALL TO service_role USING (true) WITH CHECK (true);
GRANT ALL ON email_log TO service_role;
