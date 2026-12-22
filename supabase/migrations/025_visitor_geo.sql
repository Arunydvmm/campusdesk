-- Geo columns for visitor analytics (from Vercel IP headers)
ALTER TABLE page_views        ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE page_views        ADD COLUMN IF NOT EXISTS city    TEXT;
ALTER TABLE visitor_presence  ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE visitor_presence  ADD COLUMN IF NOT EXISTS city    TEXT;
