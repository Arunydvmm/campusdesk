-- Assign content requests to specific admins (mirrors queries.assigned_to).
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES profiles(id);
CREATE INDEX IF NOT EXISTS idx_content_requests_assigned_to ON content_requests(assigned_to);
