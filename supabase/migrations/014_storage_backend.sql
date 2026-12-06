-- Track which backend stores each resource's file: 'drive' | 'supabase'
ALTER TABLE resources ADD COLUMN IF NOT EXISTS storage_backend TEXT;

-- Backfill existing rows from file_url pattern
UPDATE resources
SET storage_backend = CASE
  WHEN file_url LIKE '%drive.google.com%' THEN 'drive'
  ELSE 'supabase'
END
WHERE file_url IS NOT NULL AND storage_backend IS NULL;
