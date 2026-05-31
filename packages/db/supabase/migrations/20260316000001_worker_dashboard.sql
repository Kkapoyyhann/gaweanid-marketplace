-- ============================================================================
-- GaweanID — T21 Worker Dashboard support
--   1. nearby_jobs_for_worker() — open jobs within the caller's service radius
--      (PostGIS ST_DWithin), matched to the worker's categories, sorted by
--      distance. Worker-side counterpart of match_job (T15).
--   2. worker_earnings() — aggregate of the caller's completed/reviewed jobs
--      (Phase 1: earnings = sum of budget_max, no real payments) + monthly
--      breakdown for the last 6 months + avg rating.
-- Both SECURITY DEFINER and scoped to auth.uid() so a worker only sees own data.
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Nearby open jobs for the calling worker.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION nearby_jobs_for_worker(
  p_category UUID DEFAULT NULL,
  p_limit    INTEGER DEFAULT 20
)
RETURNS TABLE (
  id            UUID,
  title         TEXT,
  description   TEXT,
  category_id   UUID,
  category_name TEXT,
  budget_min    INTEGER,
  budget_max    INTEGER,
  urgency       TEXT,
  created_at    TIMESTAMPTZ,
  distance_m    DOUBLE PRECISION
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid      UUID := auth.uid();
  v_location GEOGRAPHY;
  v_radius_m DOUBLE PRECISION;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT wp.location, (wp.service_radius_km * 1000)::double precision
    INTO v_location, v_radius_m
  FROM worker_profiles wp
  WHERE wp.user_id = v_uid;

  IF v_location IS NULL THEN
    RETURN; -- worker has no location set → no nearby jobs
  END IF;

  RETURN QUERY
  SELECT
    j.id, j.title, j.description, j.category_id,
    c.name AS category_name,
    j.budget_min, j.budget_max, j.urgency, j.created_at,
    ST_Distance(j.location, v_location) AS distance_m
  FROM jobs j
  LEFT JOIN categories c ON c.id = j.category_id
  WHERE j.status = 'open'
    AND j.client_id <> v_uid
    AND ST_DWithin(j.location, v_location, v_radius_m)
    AND (p_category IS NULL OR j.category_id = p_category)
  ORDER BY distance_m ASC
  LIMIT p_limit;
END;
$$;

COMMENT ON FUNCTION nearby_jobs_for_worker IS 'T21: open jobs within the calling worker''s service radius.';

GRANT EXECUTE ON FUNCTION nearby_jobs_for_worker(UUID, INTEGER) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- 2. Earnings aggregate for the calling worker (Phase 1 model).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION worker_earnings()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid    UUID := auth.uid();
  v_result JSON;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT json_build_object(
    'total_jobs', COALESCE(agg.total_jobs, 0),
    'total_earnings', COALESCE(agg.total_earnings, 0),
    'this_month', COALESCE(agg.this_month, 0),
    'avg_rating', COALESCE((
      SELECT ROUND(wp.rating_avg, 2) FROM worker_profiles wp WHERE wp.user_id = v_uid
    ), 0),
    'monthly_breakdown', COALESCE((
      SELECT json_agg(row_to_json(m) ORDER BY m.month)
      FROM (
        SELECT
          to_char(date_trunc('month', j.updated_at), 'YYYY-MM') AS month,
          count(*) AS count,
          COALESCE(sum(j.budget_max), 0) AS total
        FROM jobs j
        WHERE j.assigned_worker_id = v_uid
          AND j.status IN ('completed', 'reviewed')
          AND j.updated_at >= date_trunc('month', now()) - interval '5 months'
        GROUP BY date_trunc('month', j.updated_at)
      ) m
    ), '[]'::json)
  )
  INTO v_result
  FROM (
    SELECT
      count(*) AS total_jobs,
      COALESCE(sum(j.budget_max), 0) AS total_earnings,
      COALESCE(sum(j.budget_max) FILTER (
        WHERE j.updated_at >= date_trunc('month', now())
      ), 0) AS this_month
    FROM jobs j
    WHERE j.assigned_worker_id = v_uid
      AND j.status IN ('completed', 'reviewed')
  ) agg;

  RETURN v_result;
END;
$$;

COMMENT ON FUNCTION worker_earnings IS 'T21: worker earnings aggregate (Phase 1: sum of job budgets).';

GRANT EXECUTE ON FUNCTION worker_earnings() TO authenticated;
