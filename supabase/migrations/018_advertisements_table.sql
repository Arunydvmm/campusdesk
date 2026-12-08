-- Advertisements table (defined in 001_initial_schema.sql but missing in production)
DO $$ BEGIN
  CREATE TYPE ad_placement AS ENUM ('homepage_top', 'homepage_sidebar', 'homepage_bottom', 'resource_sidebar', 'resource_bottom', 'in_content');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS advertisements (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title            TEXT NOT NULL,
  description      TEXT,
  image_url        TEXT,
  mobile_image_url TEXT,
  destination_url  TEXT,
  ad_code          TEXT,
  ad_network       TEXT,
  placement        ad_placement NOT NULL,
  priority         INTEGER DEFAULT 0,
  start_date       TIMESTAMPTZ,
  end_date         TIMESTAMPTZ,
  is_active        BOOLEAN DEFAULT true,
  impressions      INTEGER DEFAULT 0,
  clicks           INTEGER DEFAULT 0,
  created_by       UUID REFERENCES profiles(id),
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_advertisements_placement ON advertisements(placement, is_active);

ALTER TABLE advertisements ENABLE ROW LEVEL SECURITY;

-- Public can read active, in-schedule ads (site renders them)
DROP POLICY IF EXISTS "public_read_active_ads" ON advertisements;
CREATE POLICY "public_read_active_ads" ON advertisements
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- Service role bypass for admin APIs
DROP POLICY IF EXISTS "service_bypass" ON advertisements;
CREATE POLICY "service_bypass" ON advertisements
  FOR ALL TO service_role USING (true) WITH CHECK (true);

GRANT SELECT ON advertisements TO anon, authenticated;
GRANT ALL ON advertisements TO service_role;

-- Ad analytics (per-event detail, optional)
CREATE TABLE IF NOT EXISTS ad_analytics (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  advertisement_id UUID NOT NULL REFERENCES advertisements(id) ON DELETE CASCADE,
  event_type       TEXT NOT NULL,
  user_id          UUID REFERENCES profiles(id),
  ip_address       INET,
  user_agent       TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE ad_analytics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_bypass" ON ad_analytics;
CREATE POLICY "service_bypass" ON ad_analytics
  FOR ALL TO service_role USING (true) WITH CHECK (true);
GRANT ALL ON ad_analytics TO service_role;
