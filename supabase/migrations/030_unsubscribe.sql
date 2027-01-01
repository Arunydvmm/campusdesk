-- Unsubscribe support for automated/bulk email.
-- Every recorded email gets a unique unsubscribe_token; unsubscribed_at
-- marks opt-outs. Broadcasts skip unsubscribed addresses; transactional
-- mail (request confirmations, query replies) is unaffected.

ALTER TABLE student_emails ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ;
ALTER TABLE student_emails ADD COLUMN IF NOT EXISTS unsubscribe_token UUID NOT NULL DEFAULT gen_random_uuid();

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_emails_unsub_token
  ON student_emails(unsubscribe_token);
CREATE INDEX IF NOT EXISTS idx_student_emails_unsubscribed
  ON student_emails(unsubscribed_at) WHERE unsubscribed_at IS NOT NULL;
