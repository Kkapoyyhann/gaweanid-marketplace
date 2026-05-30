-- ============================================================================
-- GaweanID — T10 Job APIs support
--   PostGIS read/write helpers so route handlers never compute geo in JS:
--     1. jobs_with_coords  — security_invoker view exposing lat/lng + joins
--     2. create_job(...)   — insert a job from lat/lng (RLS still applies)
--     3. update_job_location(...) — update a job's point
--     4. list_jobs(...)    — filter + keyset pagination + optional distance
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Read view: clean lat/lng + category + client name.
--    security_invoker => base-table RLS applies to the caller.
-- ─────────────────────────────────────────────────────────────
CREATE VIEW jobs_with_coords
  WITH (security_invoker = true) AS
SELECT
  j.id,
  j.client_id,
  j.category_id,
  j.title,
  j.description,
  j.address_text,
  j.budget_min,
  j.budget_max,
  j.urgency,
  j.scheduled_date,
  j.status,
  j.assigned_worker_id,
  j.created_at,
  j.updated_at,
  ST_Y(j.location::geometry) AS lat,
  ST_X(j.location::geometry) AS lng,
  c.name      AS category_name,
  c.slug      AS category_slug,
  c.icon      AS category_icon,
  cp.full_name  AS client_name,
  cp.avatar_url AS client_avatar_url
FROM jobs j
LEFT JOIN categories c ON c.id = j.category_id
LEFT JOIN profiles   cp ON cp.id = j.client_id;

COMMENT ON VIEW jobs_with_coords IS 'T10: jobs with decoded lat/lng + category + client summary.';

-- ─────────────────────────────────────────────────────────────
-- 2. Create a job (geo insert). SECURITY INVOKER => RLS enforced:
--    jobs_insert_own requires auth.uid() = client_id.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION create_job(
  p_title          TEXT,
  p_description    TEXT,
  p_category_id    UUID,
  p_lng            DOUBLE PRECISION,
  p_lat            DOUBLE PRECISION,
  p_address_text   TEXT DEFAULT NULL,
  p_budget_min     INTEGER DEFAULT NULL,
  p_budget_max     INTEGER DEFAULT NULL,
  p_urgency        TEXT DEFAULT 'normal',
  p_scheduled_date TIMESTAMPTZ DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO jobs (
    client_id, category_id, title, description, location,
    address_text, budget_min, budget_max, urgency, scheduled_date, status
  )
  VALUES (
    auth.uid(),
    p_category_id,
    p_title,
    p_description,
    ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
    p_address_text,
    p_budget_min,
    p_budget_max,
    p_urgency,
    p_scheduled_date,
    'open'
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

COMMENT ON FUNCTION create_job IS 'T10: insert a job from lat/lng as the current user (RLS applies).';

-- ─────────────────────────────────────────────────────────────
-- 3. Update a job's location point (used by PATCH when location changes).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_job_location(
  p_id  UUID,
  p_lng DOUBLE PRECISION,
  p_lat DOUBLE PRECISION
)
RETURNS VOID
LANGUAGE sql
AS $$
  UPDATE jobs
  SET location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
  WHERE id = p_id;
$$;

COMMENT ON FUNCTION update_job_location IS 'T10: update a job point (RLS applies via jobs_update_own).';

-- ─────────────────────────────────────────────────────────────
-- 4. List jobs with filters + keyset pagination.
--    sort: newest (created_at,id desc) | budget (budget_max,id desc)
--          | nearest (ST_Distance asc, needs p_near_lng/p_near_lat)
--    Keyset comparison values are passed via p_cursor_* (null = first page).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION list_jobs(
  p_category           UUID DEFAULT NULL,
  p_status             job_status DEFAULT NULL,
  p_urgency            TEXT DEFAULT NULL,
  p_search             TEXT DEFAULT NULL,
  p_sort               TEXT DEFAULT 'newest',
  p_near_lng           DOUBLE PRECISION DEFAULT NULL,
  p_near_lat           DOUBLE PRECISION DEFAULT NULL,
  p_cursor_created_at  TIMESTAMPTZ DEFAULT NULL,
  p_cursor_id          UUID DEFAULT NULL,
  p_cursor_budget      INTEGER DEFAULT NULL,
  p_limit              INTEGER DEFAULT 10
)
RETURNS TABLE (
  id                 UUID,
  client_id          UUID,
  category_id        UUID,
  title              TEXT,
  description        TEXT,
  address_text       TEXT,
  budget_min         INTEGER,
  budget_max         INTEGER,
  urgency            TEXT,
  scheduled_date     TIMESTAMPTZ,
  status             job_status,
  assigned_worker_id UUID,
  created_at         TIMESTAMPTZ,
  updated_at         TIMESTAMPTZ,
  lat                DOUBLE PRECISION,
  lng                DOUBLE PRECISION,
  category_name      TEXT,
  category_slug      TEXT,
  category_icon      TEXT,
  client_name        TEXT,
  client_avatar_url  TEXT,
  distance_m         DOUBLE PRECISION
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    v.id, v.client_id, v.category_id, v.title, v.description, v.address_text,
    v.budget_min, v.budget_max, v.urgency, v.scheduled_date, v.status,
    v.assigned_worker_id, v.created_at, v.updated_at, v.lat, v.lng,
    v.category_name, v.category_slug, v.category_icon, v.client_name,
    v.client_avatar_url,
    CASE
      WHEN p_near_lng IS NOT NULL AND p_near_lat IS NOT NULL
        THEN ST_Distance(j.location, ST_SetSRID(ST_MakePoint(p_near_lng, p_near_lat), 4326)::geography)
      ELSE NULL
    END AS distance_m
  FROM jobs_with_coords v
  JOIN jobs j ON j.id = v.id
  WHERE (p_category IS NULL OR v.category_id = p_category)
    AND (p_status IS NULL OR v.status = p_status)
    AND (p_urgency IS NULL OR v.urgency = p_urgency)
    AND (
      p_search IS NULL
      OR v.title ILIKE '%' || p_search || '%'
      OR v.description ILIKE '%' || p_search || '%'
    )
    AND (
      CASE
        WHEN p_sort = 'newest' THEN
          p_cursor_created_at IS NULL
          OR (v.created_at, v.id) < (p_cursor_created_at, p_cursor_id)
        WHEN p_sort = 'budget' THEN
          p_cursor_budget IS NULL
          OR (COALESCE(v.budget_max, 0), v.id) < (p_cursor_budget, p_cursor_id)
        ELSE TRUE
      END
    )
  ORDER BY
    CASE WHEN p_sort = 'nearest'
      THEN ST_Distance(j.location, ST_SetSRID(ST_MakePoint(p_near_lng, p_near_lat), 4326)::geography)
    END ASC NULLS LAST,
    CASE WHEN p_sort = 'budget' THEN COALESCE(v.budget_max, 0) END DESC,
    CASE WHEN p_sort = 'newest' THEN v.created_at END DESC,
    v.id DESC
  LIMIT p_limit;
$$;

COMMENT ON FUNCTION list_jobs IS 'T10: filtered, keyset-paginated job listing (distance computed in SQL).';

-- ─────────────────────────────────────────────────────────────
-- Grants (Supabase roles). RLS still governs row visibility.
-- ─────────────────────────────────────────────────────────────
GRANT SELECT ON jobs_with_coords TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_job(TEXT, TEXT, UUID, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, INTEGER, INTEGER, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION update_job_location(UUID, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;
GRANT EXECUTE ON FUNCTION list_jobs(UUID, job_status, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TIMESTAMPTZ, UUID, INTEGER, INTEGER) TO anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- 5. Accept an application atomically (T10):
--      - set the chosen application -> 'accepted'
--      - set job.status -> 'assigned', job.assigned_worker_id
--      - reject all other pending applications for the job
--    Guards: caller must be the job creator; job must be 'open' or 'matching';
--    application must belong to the job. RLS still applies to each statement.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION accept_application(
  p_job_id UUID,
  p_application_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_worker_id UUID;
  v_job_status job_status;
  v_client_id UUID;
BEGIN
  SELECT client_id, status INTO v_client_id, v_job_status
  FROM jobs WHERE id = p_job_id;

  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_client_id <> auth.uid() THEN
    RAISE EXCEPTION 'Hanya pembuat pekerjaan yang dapat menerima pelamar'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_job_status NOT IN ('open', 'matching') THEN
    RAISE EXCEPTION 'Pekerjaan tidak dapat menerima pelamar pada status saat ini'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT worker_id INTO v_worker_id
  FROM job_applications
  WHERE id = p_application_id AND job_id = p_job_id;

  IF v_worker_id IS NULL THEN
    RAISE EXCEPTION 'Lamaran tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;

  UPDATE job_applications
  SET status = 'accepted'
  WHERE id = p_application_id;

  UPDATE job_applications
  SET status = 'rejected'
  WHERE job_id = p_job_id AND id <> p_application_id AND status = 'pending';

  UPDATE jobs
  SET status = 'assigned', assigned_worker_id = v_worker_id
  WHERE id = p_job_id;
END;
$$;

COMMENT ON FUNCTION accept_application IS 'T10: accept one applicant, assign job, reject the rest.';

GRANT EXECUTE ON FUNCTION accept_application(UUID, UUID) TO authenticated;
