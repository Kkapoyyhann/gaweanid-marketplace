-- ============================================================================
-- GaweanID — T23 Admin support (+ job_status_log groundwork for T19)
--   1. job_status_log table — audit trail of job status transitions
--   2. RLS for job_status_log (participants + admin read; admin/participant insert)
--   3. admin_force_cancel_job() — override transition rules, log with ADMIN actor
--   4. admin_stats() — aggregate counts for the admin dashboard
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. job_status_log (schema defined in T19; created here for T23 force-cancel)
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

COMMENT ON TABLE job_status_log IS 'Audit trail of job status transitions (T19/T23).';

-- ─────────────────────────────────────────────────────────────
-- 2. RLS for job_status_log
-- ─────────────────────────────────────────────────────────────
ALTER TABLE job_status_log ENABLE ROW LEVEL SECURITY;

-- Participants (client or assigned worker) and admins can read a job's log.
CREATE POLICY status_log_select_participant ON job_status_log
  FOR SELECT USING (
    auth.uid() = (SELECT client_id FROM jobs WHERE jobs.id = job_id)
    OR auth.uid() = (SELECT assigned_worker_id FROM jobs WHERE jobs.id = job_id)
    OR is_admin()
  );

-- Inserts come from the actor themselves or an admin.
CREATE POLICY status_log_insert_actor ON job_status_log
  FOR INSERT WITH CHECK (auth.uid() = changed_by OR is_admin());

-- ─────────────────────────────────────────────────────────────
-- 3. admin_force_cancel_job() — admin-only override of transition rules.
--    Cancels any non-terminal job and records the action with actor ADMIN.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION admin_force_cancel_job(
  p_job_id UUID,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_from job_status;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT status INTO v_from FROM jobs WHERE id = p_job_id;
  IF v_from IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_from IN ('completed', 'reviewed', 'cancelled') THEN
    RAISE EXCEPTION 'Pekerjaan sudah selesai/dibatalkan, tidak dapat dibatalkan paksa'
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE jobs SET status = 'cancelled' WHERE id = p_job_id;

  INSERT INTO job_status_log (job_id, from_status, to_status, changed_by, actor_role, note)
  VALUES (p_job_id, v_from, 'cancelled', auth.uid(), 'ADMIN', p_reason);
END;
$$;

COMMENT ON FUNCTION admin_force_cancel_job IS 'T23: admin override-cancel with audit log entry.';

GRANT EXECUTE ON FUNCTION admin_force_cancel_job(UUID, TEXT) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- 4. admin_stats() — dashboard aggregates. Admin-only (checks is_admin()).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION admin_stats()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT json_build_object(
    'total_users',   (SELECT count(*) FROM profiles),
    'clients',       (SELECT count(*) FROM profiles WHERE role = 'CLIENT'),
    'workers',       (SELECT count(*) FROM profiles WHERE role = 'WORKER'),
    'admins',        (SELECT count(*) FROM profiles WHERE role = 'ADMIN'),
    'new_users_this_week', (SELECT count(*) FROM profiles WHERE created_at >= now() - interval '7 days'),
    'total_jobs',    (SELECT count(*) FROM jobs),
    'jobs_by_status', (
      SELECT COALESCE(json_object_agg(status, cnt), '{}'::json)
      FROM (SELECT status, count(*) AS cnt FROM jobs GROUP BY status) s
    ),
    'total_reviews', (SELECT count(*) FROM reviews),
    'total_categories', (SELECT count(*) FROM categories WHERE is_active = true)
  ) INTO result;

  RETURN result;
END;
$$;

COMMENT ON FUNCTION admin_stats IS 'T23: admin dashboard aggregate counts.';

GRANT EXECUTE ON FUNCTION admin_stats() TO authenticated;
