-- ============================================================================
-- T14 — User Profiles CRUD + Worker Onboarding support
--   1. avatars storage bucket + policies
--   2. RPC helpers for worker onboarding / location (GEOGRAPHY via ST_MakePoint)
--   3. RPC to read a worker public profile (no email/phone exposure)
-- RLS for profiles + worker_profiles already created in 20260304000003.
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Public avatars bucket (2MB enforced in API; images only)
-- ─────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Anyone can read avatars (public bucket).
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

-- A user may write only into their own folder: avatars/{auth.uid}/...
CREATE POLICY "avatars_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatars_owner_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatars_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ─────────────────────────────────────────────────────────────
-- 2. Worker onboarding RPC.
--    Creates/updates the caller's worker_profile, sets the geography
--    location from lat/lng, and replaces the category links.
--    SECURITY INVOKER so RLS still applies (auth.uid() = user_id).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION onboard_worker(
  p_bio               TEXT,
  p_skills            TEXT[],
  p_service_radius_km INTEGER,
  p_hourly_rate       INTEGER,
  p_lat               DOUBLE PRECISION,
  p_lng               DOUBLE PRECISION,
  p_category_ids      UUID[]
)
RETURNS worker_profiles
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_worker worker_profiles;
  v_cat UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi';
  END IF;

  INSERT INTO worker_profiles (
    user_id, bio, skills, service_radius_km, hourly_rate, location
  )
  VALUES (
    v_uid, p_bio, p_skills, p_service_radius_km, p_hourly_rate,
    ST_MakePoint(p_lng, p_lat)::geography
  )
  ON CONFLICT (user_id) DO UPDATE
    SET bio = EXCLUDED.bio,
        skills = EXCLUDED.skills,
        service_radius_km = EXCLUDED.service_radius_km,
        hourly_rate = EXCLUDED.hourly_rate,
        location = EXCLUDED.location
  RETURNING * INTO v_worker;

  -- Replace category links.
  DELETE FROM worker_categories WHERE worker_id = v_worker.id;
  IF p_category_ids IS NOT NULL THEN
    FOREACH v_cat IN ARRAY p_category_ids LOOP
      INSERT INTO worker_categories (worker_id, category_id)
      VALUES (v_worker.id, v_cat)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  RETURN v_worker;
END;
$$;

-- ─────────────────────────────────────────────────────────────
--    Update caller's worker location only.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_worker_location(
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE worker_profiles
  SET location = ST_MakePoint(p_lng, p_lat)::geography
  WHERE user_id = auth.uid();
END;
$$;

-- ─────────────────────────────────────────────────────────────
-- 3. Worker public profile (no email/phone). Includes lat/lng,
--    category names, and rating summary.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_worker_public(p_user_id UUID)
RETURNS TABLE (
  user_id           UUID,
  full_name         TEXT,
  avatar_url        TEXT,
  bio               TEXT,
  skills            TEXT[],
  service_radius_km INTEGER,
  hourly_rate       INTEGER,
  is_available      BOOLEAN,
  lat               DOUBLE PRECISION,
  lng               DOUBLE PRECISION,
  rating_avg        NUMERIC,
  rating_count      INTEGER,
  categories        JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.full_name,
    p.avatar_url,
    wp.bio,
    wp.skills,
    wp.service_radius_km,
    wp.hourly_rate,
    wp.is_available,
    ST_Y(wp.location::geometry) AS lat,
    ST_X(wp.location::geometry) AS lng,
    wp.rating_avg,
    wp.rating_count,
    COALESCE(
      (
        SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug))
        FROM worker_categories wc
        JOIN categories c ON c.id = wc.category_id
        WHERE wc.worker_id = wp.id
      ),
      '[]'::jsonb
    ) AS categories
  FROM profiles p
  JOIN worker_profiles wp ON wp.user_id = p.id
  WHERE p.id = p_user_id;
$$;
