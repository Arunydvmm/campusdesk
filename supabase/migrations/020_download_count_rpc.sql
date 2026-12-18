-- Ensure atomic counter RPCs exist (idempotent — safe to re-run).
-- The download route uses increment_download_count to avoid lost
-- updates from concurrent read-then-write increments.

CREATE OR REPLACE FUNCTION increment_download_count(resource_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE resources
    SET download_count = download_count + 1,
        updated_at = NOW()
    WHERE id = resource_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION increment_view_count(resource_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE resources
    SET view_count = view_count + 1,
        updated_at = NOW()
    WHERE id = resource_id;
END;
$$ LANGUAGE plpgsql;
