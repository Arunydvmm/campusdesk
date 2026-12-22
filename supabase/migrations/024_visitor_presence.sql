-- Real-time visitor presence (who is on the site right now)
CREATE TABLE IF NOT EXISTS visitor_presence (
  session_id  TEXT PRIMARY KEY,
  user_id     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  path        TEXT NOT NULL,
  referrer    TEXT,
  user_agent  TEXT,
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_presence_last_seen ON visitor_presence(last_seen DESC);

ALTER TABLE visitor_presence ENABLE ROW LEVEL SECURITY;

GRANT ALL PRIVILEGES ON public.visitor_presence TO service_role;
CREATE POLICY "presence_service" ON visitor_presence
  FOR ALL TO service_role USING (true) WITH CHECK (true);
