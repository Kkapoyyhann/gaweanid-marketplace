-- ============================================================================
-- GaweanID — T15 Geo-Matching Engine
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

COMMENT ON FUNCTION match_job IS 'T15: PostGIS match — create pending applications for nearest available workers (client-only).';

GRANT EXECUTE ON FUNCTION match_job(UUID, DOUBLE PRECISION, INTEGER) TO authenticated;


-- ─────────────────────────────────────────────────────────────
-- Helper: distance (meters) between a worker's location and a job's location.
-- Returns NULL if either point is missing. Used by the self-apply endpoint
-- so applicant lists can show distance. Read-only; RLS-safe (SQL/STABLE).
-- ─────────────────────────────────────────────────────────────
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
