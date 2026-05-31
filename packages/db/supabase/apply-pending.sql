-- ============================================================================
-- GaweanID — Consolidated migration apply-script
-- Run in Supabase SQL Editor to bring cloud DB up to date (T19, seed helpers,
-- matching, admin, chat). Idempotent where possible; safe to run once.
-- Generated from migrations 20260310000002_job_status_log.sql .. 20260315000001_chat.sql
-- ============================================================================


-- >>> BEGIN 20260310000002_job_status_log.sql <<<
-- ============================================================================
-- GaweanID â€” T19 Job Lifecycle State Machine
--   1. job_status_log table (audit trail of every transition)
--   2. change_job_status(...) RPC: validates participant + transition,
--      updates jobs.status, and logs the change atomically.
-- Transition rules are ALSO enforced in TS (packages/types/job-transitions.ts);
-- this server-side guard is the source of truth so RLS + role can't be bypassed.
-- ============================================================================

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 1. Audit log (superset; also referenced by T23 admin migration)
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 2. Transition engine
--    Returns the new job row's status. Raises with mapped ERRCODE so the
--    API layer can translate to 400 / 403 with the right message.
--      check_violation        => 400 invalid transition
--      insufficient_privilege => 403 not allowed for this user/role
--      no_data_found          => 404 job missing
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
      RAISE EXCEPTION 'Transisi status tidak valid: % â†’ %', v_from, p_to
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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 3. Client confirmation of completion (T19).
--    The job stays 'completed'; the auto-transition to 'reviewed' is driven
--    by the review trigger (T11) once both parties review. This records the
--    client's acknowledgment in the audit log. CLIENT (job owner) only.
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- >>> END 20260310000002_job_status_log.sql <<<

-- >>> BEGIN 20260310000003_seed_helpers.sql <<<
-- ============================================================================
-- GaweanID â€” Seed helper (test-data only)
--   seed_set_worker_location(user_id, lng, lat): set a worker's GEOGRAPHY point
--   by user_id. SECURITY DEFINER, intended to be called by the SERVICE ROLE
--   from the test-data seeder (service role has no auth.uid(), so the normal
--   update_worker_location() RPC can't target the right row).
--   Not granted to anon/authenticated â€” service role bypasses RLS/grants.
-- ============================================================================

CREATE OR REPLACE FUNCTION seed_set_worker_location(
  p_user_id UUID,
  p_lng     DOUBLE PRECISION,
  p_lat     DOUBLE PRECISION
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE worker_profiles
  SET location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
  WHERE user_id = p_user_id;
$$;

COMMENT ON FUNCTION seed_set_worker_location IS 'Test-data seeding only: set worker location by user_id (service role).';

-- >>> END 20260310000003_seed_helpers.sql <<<

-- >>> BEGIN 20260312000001_matching.sql <<<
-- ============================================================================
-- GaweanID â€” T15 Geo-Matching Engine
--   match_job(): find nearest available workers for a job (PostGIS) and create
--   pending job_applications for them on the client's behalf.
--
-- Why SECURITY DEFINER: the matched parties are WORKERS, but the caller is the
-- CLIENT. RLS (applications_insert_worker) only lets a worker insert their own
-- application, so the client cannot create them directly. This function runs
-- with definer rights but enforces "caller must be the job's client" itself.
-- Distance is always computed live in PostGIS (no caching), per the plan.
-- ============================================================================

CREATE OR REPLACE FUNCTION match_job(
  p_job_id   UUID,
  p_radius_m DOUBLE PRECISION DEFAULT 5000,
  p_limit    INTEGER DEFAULT 5
)
RETURNS TABLE (
  application_id    UUID,
  worker_profile_id UUID,
  user_id           UUID,
  full_name         TEXT,
  avatar_url        TEXT,
  hourly_rate       INTEGER,
  rating_avg        NUMERIC,
  distance_m        DOUBLE PRECISION,
  status            TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id   UUID;
  v_category_id UUID;
  v_status      job_status;
  v_lng         DOUBLE PRECISION;
  v_lat         DOUBLE PRECISION;
BEGIN
  SELECT j.client_id, j.category_id, j.status,
         ST_X(j.location::geometry), ST_Y(j.location::geometry)
    INTO v_client_id, v_category_id, v_status, v_lng, v_lat
  FROM jobs j
  WHERE j.id = p_job_id;

  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_client_id <> auth.uid() THEN
    RAISE EXCEPTION 'Hanya pembuat pekerjaan yang dapat menjalankan pencocokan'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_category_id IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan tidak memiliki kategori untuk dicocokkan'
      USING ERRCODE = 'check_violation';
  END IF;
  IF v_status NOT IN ('open', 'matching') THEN
    RAISE EXCEPTION 'Pekerjaan tidak dapat dicocokkan pada status saat ini'
      USING ERRCODE = 'check_violation';
  END IF;

  -- Create pending applications for the nearest available workers.
  -- Skip the client themselves and anyone who already applied.
  INSERT INTO job_applications (job_id, worker_id, status, distance_m)
  SELECT p_job_id, fw.user_id, 'pending', fw.distance_m
  FROM find_nearby_workers(v_lng, v_lat, v_category_id, p_radius_m, p_limit) fw
  WHERE fw.user_id <> v_client_id
  ON CONFLICT (job_id, worker_id) DO NOTHING;

  -- Advance the job into matching (only from open; idempotent otherwise).
  UPDATE jobs SET status = 'matching' WHERE id = p_job_id AND status = 'open';

  -- Return the matched workers joined with their application id (live query).
  RETURN QUERY
  SELECT
    ja.id,
    fw.worker_profile_id,
    fw.user_id,
    fw.full_name,
    fw.avatar_url,
    fw.hourly_rate,
    fw.rating_avg,
    fw.distance_m,
    ja.status
  FROM find_nearby_workers(v_lng, v_lat, v_category_id, p_radius_m, p_limit) fw
  JOIN job_applications ja ON ja.job_id = p_job_id AND ja.worker_id = fw.user_id
  WHERE fw.user_id <> v_client_id
  ORDER BY fw.distance_m ASC;
END;
$$;

COMMENT ON FUNCTION match_job IS 'T15: PostGIS match â€” create pending applications for nearest available workers (client-only).';

GRANT EXECUTE ON FUNCTION match_job(UUID, DOUBLE PRECISION, INTEGER) TO authenticated;


-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- Helper: distance (meters) between a worker's location and a job's location.
-- Returns NULL if either point is missing. Used by the self-apply endpoint
-- so applicant lists can show distance. Read-only; RLS-safe (SQL/STABLE).
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE OR REPLACE FUNCTION worker_job_distance(
  p_job_id    UUID,
  p_worker_id UUID
)
RETURNS DOUBLE PRECISION
LANGUAGE sql
STABLE
AS $$
  SELECT ST_Distance(wp.location, j.location)
  FROM jobs j
  JOIN worker_profiles wp ON wp.user_id = p_worker_id
  WHERE j.id = p_job_id
    AND wp.location IS NOT NULL
    AND j.location IS NOT NULL;
$$;

COMMENT ON FUNCTION worker_job_distance IS 'T15: meters between a worker and a job (PostGIS).';

GRANT EXECUTE ON FUNCTION worker_job_distance(UUID, UUID) TO authenticated;

-- >>> END 20260312000001_matching.sql <<<

-- >>> BEGIN 20260314000001_admin_status_log.sql <<<
-- ============================================================================
-- GaweanID â€” T23 Admin support
--   The job_status_log table + its RLS are created in 20260310000002 (T19),
--   which now includes actor_role and the insert policy. This migration only
--   adds the admin RPCs and a defensive actor_role column guard so it works
--   regardless of which order an existing database applied the migrations.
-- ============================================================================

-- Defensive: ensure actor_role exists (no-op if 0002 already added it).
ALTER TABLE job_status_log ADD COLUMN IF NOT EXISTS actor_role user_role;
CREATE INDEX IF NOT EXISTS idx_status_log_job ON job_status_log(job_id);

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 3. admin_force_cancel_job() â€” admin-only override of transition rules.
--    Cancels any non-terminal job and records the action with actor ADMIN.
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 4. admin_stats() â€” dashboard aggregates. Admin-only (checks is_admin()).
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- >>> END 20260314000001_admin_status_log.sql <<<

-- >>> BEGIN 20260315000001_chat.sql <<<
-- ============================================================================
-- GaweanID â€” T26 Real-Time Chat System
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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 1. Enums
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE TYPE conversation_status AS ENUM ('active', 'archived', 'closed');
CREATE TYPE message_type AS ENUM ('text', 'system', 'image');

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 2. Tables
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE TABLE conversations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  client_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  worker_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status      conversation_status NOT NULL DEFAULT 'active',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- One conversation per job (1:1 clientâ†”worker for that job).
  UNIQUE (job_id)
);

COMMENT ON TABLE conversations IS 'T26: 1:1 clientâ†”worker chat, one per job.';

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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 3. Indexes
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE INDEX idx_conversations_job ON conversations(job_id);
CREATE INDEX idx_conversations_client ON conversations(client_id);
CREATE INDEX idx_conversations_worker ON conversations(worker_id);
CREATE INDEX idx_messages_conversation_created ON messages(conversation_id, created_at);

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 4. updated_at bump on conversations
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 5. RLS â€” participant-only
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
-- (mark-as-read). No content edits â€” the API only flips is_read.
CREATE POLICY messages_update_participant ON messages
  FOR UPDATE USING (is_conversation_participant(conversation_id))
  WITH CHECK (is_conversation_participant(conversation_id));

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 6a. Bump conversation.updated_at when a message arrives
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 6b. get_or_create_conversation() â€” used by POST /api/chat/conversations
--     Validates caller is a participant and job is assigned/in_progress.
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 6c. Auto-create conversation + system messages on job status change.
--     Fires on jobs AFTER UPDATE OF status. Works regardless of which API
--     route drove the transition (status / complete / accept_application).
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 6d. mark_conversation_read() â€” flips is_read for messages NOT sent by the
--     caller, up to an optional timestamp. Returns count updated.
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- 7. Realtime â€” broadcast INSERTs on messages to subscribed clients.
--    RLS still applies to realtime, so only participants receive rows.
-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;

-- >>> END 20260315000001_chat.sql <<<

