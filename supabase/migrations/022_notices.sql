-- Notices & announcements (AKTU notices, exam schedules, results, scholarships)
CREATE TABLE IF NOT EXISTS notices (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  slug         TEXT UNIQUE NOT NULL,
  category     TEXT NOT NULL DEFAULT 'notice'
               CHECK (category IN ('notice','exam','results','scholarship')),
  excerpt      TEXT,
  content_html TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  views        INTEGER NOT NULL DEFAULT 0,
  created_by   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notices_published ON notices(is_published, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_notices_category  ON notices(category, is_published);
CREATE INDEX IF NOT EXISTS idx_notices_slug      ON notices(slug);

ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

-- Public can read published notices
CREATE POLICY "notices_public_read" ON notices
  FOR SELECT USING (is_published = true);

-- Service role full access
GRANT ALL PRIVILEGES ON public.notices TO service_role;
CREATE POLICY "notices_service" ON notices
  FOR ALL TO service_role USING (true) WITH CHECK (true);
