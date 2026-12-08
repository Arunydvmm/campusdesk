-- Allow ads to be third-party ad-network code (AdSense, Adsterra, etc.)
-- instead of a hosted image. image_url becomes optional when ad_code is set.
ALTER TABLE advertisements ALTER COLUMN image_url DROP NOT NULL;
ALTER TABLE advertisements ADD COLUMN IF NOT EXISTS ad_code TEXT;
ALTER TABLE advertisements ADD COLUMN IF NOT EXISTS ad_network TEXT;
