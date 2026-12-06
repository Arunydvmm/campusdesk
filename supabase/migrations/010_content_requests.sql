-- Content requests & issue reports (public submissions, no login required)
CREATE TABLE IF NOT EXISTS content_requests (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type        TEXT NOT NULL DEFAULT 'request',   -- 'request' | 'report'
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  mobile      TEXT,
  details     TEXT NOT NULL,
  resource_id UUID REFERENCES resources(id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'new',       -- new | in_progress | done
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_requests_status ON content_requests(status);
CREATE INDEX IF NOT EXISTS idx_content_requests_created ON content_requests(created_at DESC);

ALTER TABLE content_requests ENABLE ROW LEVEL SECURITY;

-- Only service role (API routes) can read/write
GRANT ALL PRIVILEGES ON public.content_requests TO service_role;
CREATE POLICY "service_bypass" ON content_requests
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Public can submit requests/reports (no login required)
GRANT INSERT ON public.content_requests TO anon, authenticated;
CREATE POLICY "public_can_submit" ON content_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);
