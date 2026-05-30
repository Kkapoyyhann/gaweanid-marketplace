-- ============================================================================
-- GaweanID — Functions & Triggers
--   1. Auto-create profiles row on auth.users INSERT (default role CLIENT)
--   2. Auto-recalculate worker rating aggregates on reviews INSERT
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. On signup → create public.profiles row.
--    Role + full_name can be supplied via auth metadata at signup.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE((NEW.raw_user_meta_data ->> 'role')::user_role, 'CLIENT'),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.phone
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- 2. Recalculate worker rating_avg / rating_count when a review
--    is created for a worker (reviewee with a worker_profile).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_worker_rating()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE worker_profiles wp
  SET
    rating_avg = sub.avg_rating,
    rating_count = sub.cnt
  FROM (
    SELECT
      ROUND(AVG(r.rating)::numeric, 2) AS avg_rating,
      COUNT(*) AS cnt
    FROM reviews r
    WHERE r.reviewee_id = NEW.reviewee_id
  ) AS sub
  WHERE wp.user_id = NEW.reviewee_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_review_created
  AFTER INSERT ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_worker_rating();

-- ─────────────────────────────────────────────────────────────
-- Helper: nearest available workers for a job (PostGIS).
--   Used by the matching engine (T15). Distance in meters.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION find_nearby_workers(
  p_lng        DOUBLE PRECISION,
  p_lat        DOUBLE PRECISION,
  p_category   UUID,
  p_radius_m   DOUBLE PRECISION DEFAULT 5000,
  p_limit      INTEGER DEFAULT 5
)
RETURNS TABLE (
  worker_profile_id UUID,
  user_id           UUID,
  full_name         TEXT,
  avatar_url        TEXT,
  hourly_rate       INTEGER,
  rating_avg        NUMERIC,
  distance_m        DOUBLE PRECISION
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    wp.id,
    wp.user_id,
    p.full_name,
    p.avatar_url,
    wp.hourly_rate,
    wp.rating_avg,
    ST_Distance(wp.location, ST_MakePoint(p_lng, p_lat)::geography) AS distance_m
  FROM worker_profiles wp
  JOIN profiles p ON p.id = wp.user_id
  JOIN worker_categories wc ON wc.worker_id = wp.id
  WHERE wp.is_available = true
    AND wc.category_id = p_category
    AND wp.location IS NOT NULL
    AND ST_DWithin(wp.location, ST_MakePoint(p_lng, p_lat)::geography, p_radius_m)
  ORDER BY distance_m ASC
  LIMIT p_limit;
$$;
