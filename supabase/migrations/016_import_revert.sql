-- Enable reverting academic imports: store entity ids + previous values per row
ALTER TABLE academic_import_logs
  ADD COLUMN IF NOT EXISTS entity_type TEXT,      -- 'subject' | 'course' | 'semester'
  ADD COLUMN IF NOT EXISTS entity_id UUID,
  ADD COLUMN IF NOT EXISTS previous_values JSONB; -- values before an update, for restore

ALTER TABLE academic_imports
  ADD COLUMN IF NOT EXISTS reverted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reverted_by UUID REFERENCES profiles(id);
