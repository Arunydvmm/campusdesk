-- Token-based public status links for content requests.
-- Students receive /track/<token> links in emails — no login required,
-- access is unguessable (uuid) and the page is noindex.

ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS tracking_token TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_content_requests_tracking_token
  ON content_requests(tracking_token) WHERE tracking_token IS NOT NULL;

-- Backfill existing rows so every request has a working track link
UPDATE content_requests SET tracking_token = gen_random_uuid()::text
  WHERE tracking_token IS NULL;
