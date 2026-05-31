-- ============================================================================
-- GaweanID — T21 worker dashboard support
--
-- find_nearby_jobs: open jobs within the calling worker's service radius,
-- ordered by distance. Geo is computed in SQL (PostGIS ST_DWithin/ST_Distance)
-- so route handlers never touch coordinates. SECURITY INVOKER keeps the
-- public-read RLS on jobs in force; the worker's own location + radius are
-- read from their worker_profile (auth.uid()).
-- ============================================================================

CREATE OR REPLACE FUNCTION find_nearby_jobs(
  p_radius_m DOUBLE PRECISION DEFAULT NULL,
  p_limit    INTEGER DEFAULT 10
)
RETURNS TABLE (
  id             UUID,
  title          TEXT,
  description    TEXT,
  address_text   TEXT,
  budget_min     INTEGER,
  budget_max     INTEGER,
  urgency        TEXT,
  scheduled_date TIMESTAMPTZ,
  category_name  TEXT,
  category_icon  TEXT,
  lat            DOUBLE PRECISION,
  lng            DOUBLE PRECISION,
  distance_m     DOUBLE PRECISION,
  created_at     TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_location GEOGRAPHY;
  v_radius   DOUBLE PRECISION;
BEGIN
  SELECT wp.location, COALESCE(p_radius_m, wp.service_radius_km * 1000)
    INTO v_location, v_radius
  FROM worker_profiles wp
  WHERE wp.user_id = auth.uid();

  IF v_location IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    j.id,
    j.title,
    j.description,
    j.address_text,
    j.budget_min,
    j.budget_max,
    j.urgency,
    j.scheduled_date,
    c.name AS category_name,
    c.icon AS category_icon,
    ST_Y(j.location::geometry) AS lat,
    ST_X(j.location::geometry) AS lng,
    ST_Distance(j.location, v_location) AS distance_m,
    j.created_at
  FROM jobs j
  LEFT JOIN categories c ON c.id = j.category_id
  WHERE j.status = 'open'
    AND j.client_id <> auth.uid()
    AND ST_DWithin(j.location, v_location, v_radius)
  ORDER BY ST_Distance(j.location, v_location) ASC
  LIMIT p_limit;
END;
$$;

COMMENT ON FUNCTION find_nearby_jobs IS 'T21: open jobs within the calling worker''s service radius (distance in meters).';

GRANT EXECUTE ON FUNCTION find_nearby_jobs(DOUBLE PRECISION, INTEGER) TO authenticated;
