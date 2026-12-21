-- Visitor/page-view tracking for superadmin analytics
CREATE TABLE IF NOT EXISTS page_views (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  session_id  TEXT,
  path        TEXT NOT NULL,
  referrer    TEXT,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_page_views_created ON page_views(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_path    ON page_views(path);
CREATE INDEX IF NOT EXISTS idx_page_views_user    ON page_views(user_id);
CREATE INDEX IF NOT EXISTS idx_page_views_session ON page_views(session_id);

ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;

-- Only service role (API routes) can read/write
GRANT ALL PRIVILEGES ON public.page_views TO service_role;
CREATE POLICY "service_bypass" ON page_views
  FOR ALL TO service_role USING (true) WITH CHECK (true);
