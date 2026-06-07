-- GaweanID T39: Push Notification System
CREATE TYPE notification_type AS ENUM (
  'job_match','job_status','chat_message','payment',
  'verification','shift_reminder','attendance','payroll'
);

CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type       notification_type NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  data       JSONB NOT NULL DEFAULT '{}',
  is_read    BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id) WHERE is_read=false;

CREATE TABLE push_subscriptions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_push_subs_user ON push_subscriptions(user_id);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY notif_select ON notifications FOR SELECT USING (auth.uid()=user_id);
CREATE POLICY notif_update ON notifications FOR UPDATE USING (auth.uid()=user_id);
-- Allow server-side inserts from service role / trusted functions
CREATE POLICY notif_insert ON notifications FOR INSERT WITH CHECK (true);

CREATE POLICY push_select ON push_subscriptions FOR SELECT USING (auth.uid()=user_id);
CREATE POLICY push_insert ON push_subscriptions FOR INSERT WITH CHECK (auth.uid()=user_id);
CREATE POLICY push_delete ON push_subscriptions FOR DELETE USING (auth.uid()=user_id);

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS notification_prefs JSONB NOT NULL DEFAULT '{"job_match":true,"job_status":true,"chat_message":true,"payment":true,"shift_reminder":true}'::jsonb;

COMMENT ON TABLE notifications IS 'T39: In-app + push notifications.';
COMMENT ON TABLE push_subscriptions IS 'T39: Web Push subscription endpoints per user.';
