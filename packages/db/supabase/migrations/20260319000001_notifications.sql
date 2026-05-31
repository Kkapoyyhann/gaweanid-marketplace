-- ============================================================================
-- GaweanID — T39 Push Notification System
--   1. notifications table + indexes + RLS (own read/update; service insert)
--   2. push_subscriptions table (Web Push / VAPID) + RLS
--   3. profiles.notification_prefs JSONB column
-- In-app + Web Push only (no FCM, email, or SMS).
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. notifications
-- ─────────────────────────────────────────────────────────────
CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type        TEXT NOT NULL
                CHECK (type IN ('job_match', 'job_status', 'chat_message', 'payment',
                                'verification', 'shift_reminder', 'attendance', 'payroll')),
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  data        JSONB NOT NULL DEFAULT '{}',
  is_read     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id) WHERE is_read = false;

COMMENT ON TABLE notifications IS 'T39: in-app notifications.';

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users read/update only their own notifications. Inserts come from the
-- service role (sendNotification), so no client INSERT policy is defined.
CREATE POLICY notifications_select_own ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY notifications_update_own ON notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- 2. push_subscriptions (Web Push)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE push_subscriptions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  endpoint    TEXT NOT NULL,
  p256dh      TEXT NOT NULL,
  auth        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, endpoint)
);

CREATE INDEX idx_push_subscriptions_user ON push_subscriptions(user_id);

COMMENT ON TABLE push_subscriptions IS 'T39: Web Push (VAPID) subscriptions.';

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY push_subscriptions_own ON push_subscriptions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- 3. Notification preferences on profiles
-- ─────────────────────────────────────────────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notification_prefs JSONB NOT NULL DEFAULT
  '{"job_match": true, "job_status": true, "chat_message": true, "payment": true, "shift_reminder": true, "payroll": true}';

-- ─────────────────────────────────────────────────────────────
-- 4. mark_all_notifications_read() — flip all of the caller's unread.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION mark_all_notifications_read()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE notifications
  SET is_read = true
  WHERE user_id = auth.uid() AND is_read = false;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION mark_all_notifications_read() TO authenticated;
