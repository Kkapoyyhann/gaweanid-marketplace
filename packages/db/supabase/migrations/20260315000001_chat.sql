-- ============================================================================
-- GaweanID — T26 Real-Time Chat System
--   1. Enums: conversation_status, message_type
--   2. Tables: conversations (1:1 per job), messages
--   3. Indexes
--   4. RLS: participant-only read/write
--   5. get_or_create_conversation() RPC
--   6. Triggers: auto-create conversation + system messages on job status change
--   7. Realtime publication for messages
--
-- Scope (Phase 2): text + system messages only. No file upload, no group chat,
-- no edit/delete. Conversations are NEVER created for 'open'/'matching' jobs.
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Enums
-- ─────────────────────────────────────────────────────────────
CREATE TYPE conversation_status AS ENUM ('active', 'archived', 'closed');
CREATE TYPE message_type AS ENUM ('text', 'system', 'image');

-- ─────────────────────────────────────────────────────────────
-- 2. Tables
-- ─────────────────────────────────────────────────────────────
CREATE TABLE conversations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  client_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  worker_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status      conversation_status NOT NULL DEFAULT 'active',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- One conversation per job (1:1 client↔worker for that job).
  UNIQUE (job_id)
);

COMMENT ON TABLE conversations IS 'T26: 1:1 client↔worker chat, one per job.';

CREATE TABLE messages (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id  UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  -- NULL sender_id = system message (job status changes etc).
  sender_id        UUID REFERENCES profiles(id) ON DELETE SET NULL,
  content          TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  message_type     message_type NOT NULL DEFAULT 'text',
  is_read          BOOLEAN NOT NULL DEFAULT false,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- A non-system message must have a sender.
  CONSTRAINT sender_required_for_non_system
    CHECK (message_type = 'system' OR sender_id IS NOT NULL)
);

COMMENT ON TABLE messages IS 'T26: chat messages (text + system). No edit/delete.';

-- ─────────────────────────────────────────────────────────────
-- 3. Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX idx_conversations_job ON conversations(job_id);
CREATE INDEX idx_conversations_client ON conversations(client_id);
CREATE INDEX idx_conversations_worker ON conversations(worker_id);
CREATE INDEX idx_messages_conversation_created ON messages(conversation_id, created_at);

-- ─────────────────────────────────────────────────────────────
-- 4. updated_at bump on conversations
-- ─────────────────────────────────────────────────────────────
CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 5. RLS — participant-only
-- ─────────────────────────────────────────────────────────────
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages      ENABLE ROW LEVEL SECURITY;

-- Helper: is the current user a participant of the conversation?
CREATE OR REPLACE FUNCTION is_conversation_participant(p_conversation_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = p_conversation_id
      AND (c.client_id = auth.uid() OR c.worker_id = auth.uid())
  );
$$;

-- conversations: participants (or admin) can read; participants can update
-- (e.g. archive). Inserts happen via the RPC / trigger (SECURITY DEFINER).
CREATE POLICY conversations_select_participant ON conversations
  FOR SELECT USING (
    is_admin() OR auth.uid() = client_id OR auth.uid() = worker_id
  );

CREATE POLICY conversations_update_participant ON conversations
  FOR UPDATE USING (auth.uid() = client_id OR auth.uid() = worker_id)
  WITH CHECK (auth.uid() = client_id OR auth.uid() = worker_id);

-- messages: participants (or admin) can read messages in their conversations.
CREATE POLICY messages_select_participant ON messages
  FOR SELECT USING (
    is_admin() OR is_conversation_participant(conversation_id)
  );

-- Participants can send their OWN text messages into active conversations.
-- System messages (sender_id NULL) are inserted only via SECURITY DEFINER
-- functions, never directly by clients.
CREATE POLICY messages_insert_participant ON messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND message_type = 'text'
    AND is_conversation_participant(conversation_id)
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id AND c.status = 'active'
    )
  );

-- Participants can update is_read on messages in their conversations
-- (mark-as-read). No content edits — the API only flips is_read.
CREATE POLICY messages_update_participant ON messages
  FOR UPDATE USING (is_conversation_participant(conversation_id))
  WITH CHECK (is_conversation_participant(conversation_id));

-- ─────────────────────────────────────────────────────────────
-- 6a. Bump conversation.updated_at when a message arrives
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION touch_conversation_on_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE conversations SET updated_at = now() WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_message_touches_conversation
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION touch_conversation_on_message();

-- ─────────────────────────────────────────────────────────────
-- 6b. get_or_create_conversation() — used by POST /api/chat/conversations
--     Validates caller is a participant and job is assigned/in_progress.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_or_create_conversation(p_job_id UUID)
RETURNS conversations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid      UUID := auth.uid();
  v_client   UUID;
  v_worker   UUID;
  v_status   job_status;
  v_conv     conversations;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT client_id, assigned_worker_id, status
    INTO v_client, v_worker, v_status
  FROM jobs WHERE id = p_job_id;

  IF v_client IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;

  -- Only participants may open the conversation.
  IF v_uid <> v_client AND v_uid <> v_worker AND NOT is_admin() THEN
    RAISE EXCEPTION 'Anda bukan peserta pekerjaan ini'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- No conversations for jobs that have no assigned worker yet.
  IF v_worker IS NULL OR v_status NOT IN ('assigned', 'in_progress') THEN
    RAISE EXCEPTION 'Percakapan hanya tersedia untuk pekerjaan yang sudah ditugaskan'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_conv FROM conversations WHERE job_id = p_job_id;
  IF FOUND THEN
    RETURN v_conv;
  END IF;

  INSERT INTO conversations (job_id, client_id, worker_id)
  VALUES (p_job_id, v_client, v_worker)
  ON CONFLICT (job_id) DO UPDATE SET updated_at = now()
  RETURNING * INTO v_conv;

  RETURN v_conv;
END;
$$;

GRANT EXECUTE ON FUNCTION get_or_create_conversation(UUID) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- 6c. Auto-create conversation + system messages on job status change.
--     Fires on jobs AFTER UPDATE OF status. Works regardless of which API
--     route drove the transition (status / complete / accept_application).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_job_status_chat()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv_id UUID;
  v_text    TEXT;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  -- On assignment, ensure a conversation exists.
  IF NEW.status = 'assigned' AND NEW.assigned_worker_id IS NOT NULL THEN
    INSERT INTO conversations (job_id, client_id, worker_id)
    VALUES (NEW.id, NEW.client_id, NEW.assigned_worker_id)
    ON CONFLICT (job_id) DO NOTHING;
  END IF;

  -- Find the conversation for this job (may not exist for early statuses).
  SELECT id INTO v_conv_id FROM conversations WHERE job_id = NEW.id;
  IF v_conv_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Map the new status to an Indonesian system message.
  v_text := CASE NEW.status
    WHEN 'assigned'    THEN 'Pekerjaan telah ditugaskan. Percakapan dimulai.'
    WHEN 'in_progress' THEN 'Pekerjaan dimulai'
    WHEN 'completed'   THEN 'Pekerjaan selesai'
    WHEN 'reviewed'    THEN 'Pekerjaan telah diulas'
    WHEN 'cancelled'   THEN 'Pekerjaan dibatalkan'
    ELSE NULL
  END;

  IF v_text IS NOT NULL THEN
    INSERT INTO messages (conversation_id, sender_id, content, message_type)
    VALUES (v_conv_id, NULL, v_text, 'system');
  END IF;

  -- Close the conversation once the job is terminal.
  IF NEW.status IN ('cancelled') THEN
    UPDATE conversations SET status = 'closed' WHERE id = v_conv_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_job_status_chat
  AFTER UPDATE OF status ON jobs
  FOR EACH ROW EXECUTE FUNCTION handle_job_status_chat();

-- ─────────────────────────────────────────────────────────────
-- 6d. mark_conversation_read() — flips is_read for messages NOT sent by the
--     caller, up to an optional timestamp. Returns count updated.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION mark_conversation_read(
  p_conversation_id UUID,
  p_up_to TIMESTAMPTZ DEFAULT now()
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid   UUID := auth.uid();
  v_count INTEGER;
BEGIN
  IF NOT is_conversation_participant(p_conversation_id) THEN
    RAISE EXCEPTION 'Anda bukan peserta percakapan ini'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE messages
  SET is_read = true
  WHERE conversation_id = p_conversation_id
    AND created_at <= p_up_to
    AND is_read = false
    AND (sender_id IS DISTINCT FROM v_uid);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION mark_conversation_read(UUID, TIMESTAMPTZ) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- 7. Realtime — broadcast INSERTs on messages to subscribed clients.
--    RLS still applies to realtime, so only participants receive rows.
-- ─────────────────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
