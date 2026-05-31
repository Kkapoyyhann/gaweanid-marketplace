-- ============================================================================
-- GaweanID — T23 Admin support
--   Builds on T19's job_status_log (migration 20260310000002). This migration
--   only ADDS what admin needs — it does NOT recreate the table/index/policy.
--     1. add actor_role column to job_status_log
--     2. admin_force_cancel_job() — override transition rules, log w/ ADMIN actor
--     3. admin_stats() — aggregate counts for the admin dashboard
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. actor_role on the existing audit log (T19 created the table).
-- ─────────────────────────────────────────────────────────────
ALTER TABLE job_status_log
  ADD COLUMN IF NOT EXISTS actor_role user_role;

COMMENT ON COLUMN job_status_log.actor_role IS 'T23: role of the actor who made the change (e.g. ADMIN for force-cancel).';

-- ─────────────────────────────────────────────────────────────
-- 2. admin_force_cancel_job() — admin-only override of transition rules.
--    Cancels any non-terminal job and records the action with actor ADMIN.
--    SECURITY DEFINER (like change_job_status) so it can write the log row.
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
-- 3. admin_stats() — dashboard aggregates. Admin-only (checks is_admin()).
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
