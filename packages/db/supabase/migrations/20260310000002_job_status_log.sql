-- ============================================================================
-- GaweanID — T19 Job Lifecycle State Machine
--   1. job_status_log table (audit trail of every transition)
--   2. change_job_status(...) RPC: validates participant + transition,
--      updates jobs.status, and logs the change atomically.
-- Transition rules are ALSO enforced in TS (packages/types/job-transitions.ts);
-- this server-side guard is the source of truth so RLS + role can't be bypassed.
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Audit log (superset; also referenced by T23 admin migration)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS job_status_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  from_status job_status,
  to_status   job_status NOT NULL,
  changed_by  UUID REFERENCES profiles(id),
  actor_role  user_role,
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_status_log_job ON job_status_log(job_id);

COMMENT ON TABLE job_status_log IS 'T19/T23: immutable history of job status transitions.';

ALTER TABLE job_status_log ENABLE ROW LEVEL SECURITY;

-- Participants (client or assigned worker) and admins can read a job's log.
DROP POLICY IF EXISTS status_log_select_participant ON job_status_log;
CREATE POLICY status_log_select_participant ON job_status_log
  FOR SELECT USING (
    is_admin()
    OR auth.uid() = (SELECT client_id FROM jobs WHERE jobs.id = job_id)
    OR auth.uid() = (SELECT assigned_worker_id FROM jobs WHERE jobs.id = job_id)
  );
-- Inserts come from the actor themselves or an admin (also used by T23).
DROP POLICY IF EXISTS status_log_insert_actor ON job_status_log;
CREATE POLICY status_log_insert_actor ON job_status_log
  FOR INSERT WITH CHECK (auth.uid() = changed_by OR is_admin());

-- ─────────────────────────────────────────────────────────────
-- 2. Transition engine
--    Returns the new job row's status. Raises with mapped ERRCODE so the
--    API layer can translate to 400 / 403 with the right message.
--      check_violation        => 400 invalid transition
--      insufficient_privilege => 403 not allowed for this user/role
--      no_data_found          => 404 job missing
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION change_job_status(
  p_job_id UUID,
  p_to     job_status,
  p_note   TEXT DEFAULT NULL
)
RETURNS job_status
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid        UUID := auth.uid();
  v_client     UUID;
  v_worker     UUID;
  v_from       job_status;
  v_role       TEXT;          -- 'CLIENT' | 'WORKER' | 'ADMIN'
  v_is_admin   BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT client_id, assigned_worker_id, status
    INTO v_client, v_worker, v_from
  FROM jobs WHERE id = p_job_id;

  IF v_from IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;

  SELECT is_admin() INTO v_is_admin;

  -- Determine the actor's effective role for THIS job.
  IF v_is_admin THEN
    v_role := 'ADMIN';
  ELSIF v_uid = v_client THEN
    v_role := 'CLIENT';
  ELSIF v_uid = v_worker THEN
    v_role := 'WORKER';
  ELSE
    RAISE EXCEPTION 'Anda tidak memiliki izin untuk mengubah status pekerjaan ini'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Validate the transition against the allowed map.
  IF NOT EXISTS (
    SELECT 1 FROM (
      VALUES
        ('open','matching','CLIENT'),
        ('open','cancelled','CLIENT'), ('open','cancelled','ADMIN'),
        ('matching','assigned','CLIENT'),
        ('matching','open','CLIENT'),
        ('matching','cancelled','CLIENT'), ('matching','cancelled','ADMIN'),
        ('assigned','in_progress','WORKER'),
        ('assigned','cancelled','CLIENT'), ('assigned','cancelled','ADMIN'),
        ('in_progress','completed','WORKER'),
        ('in_progress','cancelled','ADMIN'),
        ('completed','reviewed','SYSTEM')
      ) AS t(frm, t_to, t_role)
    WHERE t.frm = v_from::text
      AND t.t_to = p_to::text
      AND t.t_role = v_role
  ) THEN
    -- Distinguish "exists for another role" (403) vs "not a valid edge" (400).
    IF EXISTS (
      SELECT 1 FROM (
        VALUES
          ('open','matching'), ('open','cancelled'),
          ('matching','assigned'), ('matching','open'), ('matching','cancelled'),
          ('assigned','in_progress'), ('assigned','cancelled'),
          ('in_progress','completed'), ('in_progress','cancelled'),
          ('completed','reviewed')
        ) AS e(frm, t_to)
      WHERE e.frm = v_from::text AND e.t_to = p_to::text
    ) THEN
      RAISE EXCEPTION 'Anda tidak memiliki izin untuk mengubah status pekerjaan ini'
        USING ERRCODE = 'insufficient_privilege';
    ELSE
      RAISE EXCEPTION 'Transisi status tidak valid: % → %', v_from, p_to
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  UPDATE jobs SET status = p_to WHERE id = p_job_id;

  INSERT INTO job_status_log (job_id, from_status, to_status, changed_by, actor_role, note)
  VALUES (p_job_id, v_from, p_to, v_uid, v_role::user_role, p_note);

  RETURN p_to;
END;
$$;

COMMENT ON FUNCTION change_job_status IS 'T19: validate + apply + log a job status transition.';

GRANT EXECUTE ON FUNCTION change_job_status(UUID, job_status, TEXT) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- 3. Client confirmation of completion (T19).
--    The job stays 'completed'; the auto-transition to 'reviewed' is driven
--    by the review trigger (T11) once both parties review. This records the
--    client's acknowledgment in the audit log. CLIENT (job owner) only.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION confirm_job_completion(
  p_job_id UUID
)
RETURNS job_status
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid    UUID := auth.uid();
  v_client UUID;
  v_status job_status;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT client_id, status INTO v_client, v_status
  FROM jobs WHERE id = p_job_id;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_uid <> v_client THEN
    RAISE EXCEPTION 'Hanya klien yang dapat mengonfirmasi penyelesaian'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_status <> 'completed' THEN
    RAISE EXCEPTION 'Pekerjaan belum berstatus selesai' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO job_status_log (job_id, from_status, to_status, changed_by, note)
  VALUES (p_job_id, 'completed', 'completed', v_uid, 'Klien mengonfirmasi penyelesaian');

  RETURN v_status;
END;
$$;

COMMENT ON FUNCTION confirm_job_completion IS 'T19: client acknowledges completion (logged; reviewed transition handled by reviews).';

GRANT EXECUTE ON FUNCTION confirm_job_completion(UUID) TO authenticated;
