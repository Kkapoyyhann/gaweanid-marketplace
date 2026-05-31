-- ============================================================================
-- GaweanID — CONSOLIDATED IDEMPOTENT apply-script (auto-generated)
-- Safe to run once in the Supabase SQL Editor over a partially-applied DB.
-- Regenerate with: node packages/db/scripts/gen-apply-script.mjs
-- ============================================================================


-- ============================ 20260304000001_init_schema.sql ============================
-- ============================================================================
-- GaweanID — Phase 1 schema
-- Tables: profiles, worker_profiles, categories, jobs, job_applications,
--         reviews, worker_categories
-- Geo standard: GEOGRAPHY(POINT, 4326) + GiST index (see Bagian 1 / Appendix A)
-- ============================================================================

-- Enable PostGIS for geo queries (worker matching).
CREATE EXTENSION IF NOT EXISTS postgis;

DO $do$ BEGIN
-- ─────────────────────────────────────────────────────────────
-- Enums
-- ─────────────────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('CLIENT', 'WORKER', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $do$;

DO $do$ BEGIN
CREATE TYPE job_status AS ENUM (
  'open',
  'matching',
  'assigned',
  'in_progress',
  'completed',
  'reviewed',
  'cancelled'
);
EXCEPTION WHEN duplicate_object THEN NULL; END $do$;

-- ─────────────────────────────────────────────────────────────
-- profiles — extends Supabase auth.users
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role        user_role NOT NULL DEFAULT 'CLIENT',
  full_name   TEXT NOT NULL DEFAULT '',
  phone       TEXT,
  avatar_url  TEXT,
  address     TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE profiles IS 'User profiles, 1:1 with auth.users. Default role CLIENT.';

-- ─────────────────────────────────────────────────────────────
-- worker_profiles — worker-specific data
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS worker_profiles (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  bio                TEXT,
  skills             TEXT[],
  service_radius_km  INTEGER NOT NULL DEFAULT 5,
  hourly_rate        INTEGER, -- IDR (Rupiah), no decimals
  is_available       BOOLEAN NOT NULL DEFAULT false,
  location           GEOGRAPHY(POINT, 4326),
  rating_avg         NUMERIC(3, 2) NOT NULL DEFAULT 0,
  rating_count       INTEGER NOT NULL DEFAULT 0,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

COMMENT ON TABLE worker_profiles IS 'Worker details: skills, service area, rate, rating.';

-- ─────────────────────────────────────────────────────────────
-- categories — service taxonomy (admin-managed)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL UNIQUE,
  slug         TEXT NOT NULL UNIQUE,
  icon         TEXT,
  description  TEXT,
  is_active    BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE categories IS 'Flat service categories (AC, plumbing, cleaning, ...).';

-- ─────────────────────────────────────────────────────────────
-- jobs — posted by clients
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS jobs (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id          UUID NOT NULL REFERENCES profiles(id),
  category_id        UUID REFERENCES categories(id),
  title              TEXT NOT NULL,
  description        TEXT NOT NULL,
  location           GEOGRAPHY(POINT, 4326) NOT NULL,
  address_text       TEXT,
  budget_min         INTEGER, -- IDR minimum
  budget_max         INTEGER, -- IDR maximum
  urgency            TEXT NOT NULL DEFAULT 'normal'
                       CHECK (urgency IN ('low', 'normal', 'urgent')),
  scheduled_date     TIMESTAMPTZ,
  status             job_status NOT NULL DEFAULT 'open',
  assigned_worker_id UUID REFERENCES profiles(id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE jobs IS 'Service requests posted by clients.';

-- ─────────────────────────────────────────────────────────────
-- job_applications — workers applying to jobs
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS job_applications (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id        UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id     UUID NOT NULL REFERENCES profiles(id),
  message       TEXT,
  proposed_rate INTEGER,
  status        TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'accepted', 'rejected')),
  distance_m    DOUBLE PRECISION,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, worker_id)
);

COMMENT ON TABLE job_applications IS 'One application per worker per job.';

-- ─────────────────────────────────────────────────────────────
-- reviews — bidirectional, post-completion
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id       UUID NOT NULL REFERENCES jobs(id),
  reviewer_id  UUID NOT NULL REFERENCES profiles(id),
  reviewee_id  UUID NOT NULL REFERENCES profiles(id),
  rating       INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, reviewer_id)
);

COMMENT ON TABLE reviews IS 'Ratings (1-5) per job per reviewer.';

-- ─────────────────────────────────────────────────────────────
-- worker_categories — many-to-many
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS worker_categories (
  worker_id    UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  category_id  UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (worker_id, category_id)
);

COMMENT ON TABLE worker_categories IS 'Workers can serve multiple categories.';

-- ─────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_worker_location ON worker_profiles USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_job_location ON jobs USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs (status);

CREATE INDEX IF NOT EXISTS idx_jobs_client ON jobs (client_id);

CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs (category_id);

CREATE INDEX IF NOT EXISTS idx_applications_job ON job_applications (job_id);

CREATE INDEX IF NOT EXISTS idx_applications_worker ON job_applications (worker_id);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews (reviewee_id);

-- ─────────────────────────────────────────────────────────────
-- updated_at trigger
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON jobs;
CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- ============================ 20260304000002_functions_triggers.sql ============================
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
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

DROP TRIGGER IF EXISTS on_review_created ON reviews;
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


-- ============================ 20260304000003_rls_policies.sql ============================
-- ============================================================================
-- GaweanID — Row Level Security
-- RLS is NON-NEGOTIABLE: every table has policies (Bagian 6 — Backend Dev A).
-- ============================================================================

-- Enable RLS on all tables.
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;

ALTER TABLE worker_profiles   ENABLE ROW LEVEL SECURITY;

ALTER TABLE categories        ENABLE ROW LEVEL SECURITY;

ALTER TABLE jobs              ENABLE ROW LEVEL SECURITY;

ALTER TABLE job_applications  ENABLE ROW LEVEL SECURITY;

ALTER TABLE reviews           ENABLE ROW LEVEL SECURITY;

ALTER TABLE worker_categories ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────
-- Helper: is the current user an ADMIN?
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'ADMIN'
  );
$$;

DROP POLICY IF EXISTS profiles_select_all ON profiles;
-- ─────────────────────────────────────────────────────────────
-- profiles: public read, users update only own, admin full.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY profiles_select_all ON profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS profiles_update_own ON profiles;
CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS profiles_admin_all ON profiles;
CREATE POLICY profiles_admin_all ON profiles
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS worker_profiles_select_all ON worker_profiles;
-- ─────────────────────────────────────────────────────────────
-- worker_profiles: public read, owner write.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY worker_profiles_select_all ON worker_profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS worker_profiles_insert_own ON worker_profiles;
CREATE POLICY worker_profiles_insert_own ON worker_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS worker_profiles_update_own ON worker_profiles;
CREATE POLICY worker_profiles_update_own ON worker_profiles
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS categories_select_all ON categories;
-- ─────────────────────────────────────────────────────────────
-- categories: public read, admin write.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY categories_select_all ON categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS categories_admin_write ON categories;
CREATE POLICY categories_admin_write ON categories
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS jobs_select_open ON jobs;
-- ─────────────────────────────────────────────────────────────
-- jobs: public read of open jobs; participants read their own;
--       clients create/update/delete their own.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY jobs_select_open ON jobs
  FOR SELECT USING (
    status = 'open'
    OR auth.uid() = client_id
    OR auth.uid() = assigned_worker_id
    OR is_admin()
  );

DROP POLICY IF EXISTS jobs_insert_own ON jobs;
CREATE POLICY jobs_insert_own ON jobs
  FOR INSERT WITH CHECK (auth.uid() = client_id);

DROP POLICY IF EXISTS jobs_update_own ON jobs;
CREATE POLICY jobs_update_own ON jobs
  FOR UPDATE USING (
    auth.uid() = client_id
    OR auth.uid() = assigned_worker_id
    OR is_admin()
  );

DROP POLICY IF EXISTS jobs_delete_own ON jobs;
CREATE POLICY jobs_delete_own ON jobs
  FOR DELETE USING (auth.uid() = client_id OR is_admin());

DROP POLICY IF EXISTS applications_select_participant ON job_applications;
-- ─────────────────────────────────────────────────────────────
-- job_applications: worker manages own; job creator reads all for
--                   their jobs and can update (accept/reject).
-- ─────────────────────────────────────────────────────────────
CREATE POLICY applications_select_participant ON job_applications
  FOR SELECT USING (
    auth.uid() = worker_id
    OR auth.uid() = (SELECT client_id FROM jobs WHERE jobs.id = job_id)
    OR is_admin()
  );

DROP POLICY IF EXISTS applications_insert_worker ON job_applications;
CREATE POLICY applications_insert_worker ON job_applications
  FOR INSERT WITH CHECK (auth.uid() = worker_id);

DROP POLICY IF EXISTS applications_update_creator ON job_applications;
CREATE POLICY applications_update_creator ON job_applications
  FOR UPDATE USING (
    auth.uid() = (SELECT client_id FROM jobs WHERE jobs.id = job_id)
    OR is_admin()
  );

DROP POLICY IF EXISTS reviews_select_all ON reviews;
-- ─────────────────────────────────────────────────────────────
-- reviews: public read; reviewer (a participant) inserts.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY reviews_select_all ON reviews
  FOR SELECT USING (true);

DROP POLICY IF EXISTS reviews_insert_reviewer ON reviews;
CREATE POLICY reviews_insert_reviewer ON reviews
  FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

DROP POLICY IF EXISTS worker_categories_select_all ON worker_categories;
-- ─────────────────────────────────────────────────────────────
-- worker_categories: public read; owner of the worker_profile writes.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY worker_categories_select_all ON worker_categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS worker_categories_write_own ON worker_categories;
CREATE POLICY worker_categories_write_own ON worker_categories
  FOR ALL USING (
    auth.uid() = (SELECT user_id FROM worker_profiles WHERE worker_profiles.id = worker_id)
  )
  WITH CHECK (
    auth.uid() = (SELECT user_id FROM worker_profiles WHERE worker_profiles.id = worker_id)
  );


-- ============================ 20260304000004_profiles_storage_rpc.sql ============================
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

DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
-- Anyone can read avatars (public bucket).
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects;
-- A user may write only into their own folder: avatars/{auth.uid}/...
CREATE POLICY "avatars_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects;
CREATE POLICY "avatars_owner_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects;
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


-- ============================ 20260304000005_review_status_transition.sql ============================
-- ============================================================================
-- GaweanID — T11 review-driven job status transition
--
-- Rule: when both participants of a job (client + assigned worker) have
-- submitted reviews, the job auto-transitions from `completed` to `reviewed`.
-- This is enforced at the database layer (alongside the existing
-- update_worker_rating trigger) so the API layer can stay declarative.
-- ============================================================================

CREATE OR REPLACE FUNCTION transition_job_to_reviewed()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id UUID;
  v_worker_id UUID;
  v_status    job_status;
  v_have_client_review BOOLEAN;
  v_have_worker_review BOOLEAN;
BEGIN
  SELECT client_id, assigned_worker_id, status
    INTO v_client_id, v_worker_id, v_status
  FROM jobs WHERE id = NEW.job_id;

  -- Only flip when the job is currently 'completed' and both sides exist.
  IF v_status <> 'completed' OR v_worker_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT
    EXISTS (
      SELECT 1 FROM reviews
      WHERE job_id = NEW.job_id
        AND reviewer_id = v_client_id
        AND reviewee_id = v_worker_id
    ),
    EXISTS (
      SELECT 1 FROM reviews
      WHERE job_id = NEW.job_id
        AND reviewer_id = v_worker_id
        AND reviewee_id = v_client_id
    )
  INTO v_have_client_review, v_have_worker_review;

  IF v_have_client_review AND v_have_worker_review THEN
    UPDATE jobs SET status = 'reviewed' WHERE id = NEW.job_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_review_transition_job ON reviews;

DROP TRIGGER IF EXISTS on_review_transition_job ON reviews;
CREATE TRIGGER on_review_transition_job
  AFTER INSERT ON reviews
  FOR EACH ROW EXECUTE FUNCTION transition_job_to_reviewed();


-- ============================ 20260310000001_job_api.sql ============================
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
CREATE OR REPLACE VIEW jobs_with_coords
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


-- ============================ 20260310000002_job_status_log.sql ============================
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

DROP POLICY IF EXISTS status_log_select_participant ON job_status_log;
CREATE POLICY status_log_select_participant ON job_status_log
  FOR SELECT USING (
    is_admin()
    OR auth.uid() = (SELECT client_id FROM jobs WHERE jobs.id = job_id)
    OR auth.uid() = (SELECT assigned_worker_id FROM jobs WHERE jobs.id = job_id)
  );

-- Inserts come from the actor themselves or an admin (also used by T23).
DROP POLICY IF EXISTS status_log_insert_actor ON job_status_log;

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


-- ============================ 20260310000003_seed_helpers.sql ============================
-- ============================================================================
-- GaweanID — Seed helper (test-data only)
--   seed_set_worker_location(user_id, lng, lat): set a worker's GEOGRAPHY point
--   by user_id. SECURITY DEFINER, intended to be called by the SERVICE ROLE
--   from the test-data seeder (service role has no auth.uid(), so the normal
--   update_worker_location() RPC can't target the right row).
--   Not granted to anon/authenticated — service role bypasses RLS/grants.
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


-- ============================ 20260312000001_matching.sql ============================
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


-- ============================ 20260314000001_admin_status_log.sql ============================
-- ============================================================================
-- GaweanID — T23 Admin support
--   The job_status_log table + its RLS are created in 20260310000002 (T19),
--   which now includes actor_role and the insert policy. This migration only
--   adds the admin RPCs and a defensive actor_role column guard so it works
--   regardless of which order an existing database applied the migrations.
-- ============================================================================

-- Defensive: ensure actor_role exists (no-op if 0002 already added it).
ALTER TABLE job_status_log ADD COLUMN IF NOT EXISTS actor_role user_role;

CREATE INDEX IF NOT EXISTS idx_status_log_job ON job_status_log(job_id);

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


-- ============================ 20260315000001_chat.sql ============================
DO $do$ BEGIN
-- ============================================================================
-- GaweanID — T26 Real-Time Chat System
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

-- ─────────────────────────────────────────────────────────────
-- 1. Enums
-- ─────────────────────────────────────────────────────────────
CREATE TYPE conversation_status AS ENUM ('active', 'archived', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $do$;

DO $do$ BEGIN
CREATE TYPE message_type AS ENUM ('text', 'system', 'image');
EXCEPTION WHEN duplicate_object THEN NULL; END $do$;

-- ─────────────────────────────────────────────────────────────
-- 2. Tables
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  client_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  worker_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status      conversation_status NOT NULL DEFAULT 'active',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- One conversation per job (1:1 client↔worker for that job).
  UNIQUE (job_id)
);

COMMENT ON TABLE conversations IS 'T26: 1:1 client↔worker chat, one per job.';

CREATE TABLE IF NOT EXISTS messages (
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

-- ─────────────────────────────────────────────────────────────
-- 3. Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_conversations_job ON conversations(job_id);

CREATE INDEX IF NOT EXISTS idx_conversations_client ON conversations(client_id);

CREATE INDEX IF NOT EXISTS idx_conversations_worker ON conversations(worker_id);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON messages(conversation_id, created_at);

DROP TRIGGER IF EXISTS trg_conversations_updated_at ON conversations;
-- ─────────────────────────────────────────────────────────────
-- 4. updated_at bump on conversations
-- ─────────────────────────────────────────────────────────────
CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 5. RLS — participant-only
-- ─────────────────────────────────────────────────────────────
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

DROP POLICY IF EXISTS conversations_select_participant ON conversations;
-- conversations: participants (or admin) can read; participants can update
-- (e.g. archive). Inserts happen via the RPC / trigger (SECURITY DEFINER).
CREATE POLICY conversations_select_participant ON conversations
  FOR SELECT USING (
    is_admin() OR auth.uid() = client_id OR auth.uid() = worker_id
  );

DROP POLICY IF EXISTS conversations_update_participant ON conversations;
CREATE POLICY conversations_update_participant ON conversations
  FOR UPDATE USING (auth.uid() = client_id OR auth.uid() = worker_id)
  WITH CHECK (auth.uid() = client_id OR auth.uid() = worker_id);

DROP POLICY IF EXISTS messages_select_participant ON messages;
-- messages: participants (or admin) can read messages in their conversations.
CREATE POLICY messages_select_participant ON messages
  FOR SELECT USING (
    is_admin() OR is_conversation_participant(conversation_id)
  );

DROP POLICY IF EXISTS messages_insert_participant ON messages;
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

DROP POLICY IF EXISTS messages_update_participant ON messages;
-- Participants can update is_read on messages in their conversations
-- (mark-as-read). No content edits — the API only flips is_read.
CREATE POLICY messages_update_participant ON messages
  FOR UPDATE USING (is_conversation_participant(conversation_id))
  WITH CHECK (is_conversation_participant(conversation_id));

-- ─────────────────────────────────────────────────────────────
-- 6a. Bump conversation.updated_at when a message arrives
-- ─────────────────────────────────────────────────────────────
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

DROP TRIGGER IF EXISTS trg_message_touches_conversation ON messages;
CREATE TRIGGER trg_message_touches_conversation
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION touch_conversation_on_message();

-- ─────────────────────────────────────────────────────────────
-- 6b. get_or_create_conversation() — used by POST /api/chat/conversations
--     Validates caller is a participant and job is assigned/in_progress.
-- ─────────────────────────────────────────────────────────────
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

-- ─────────────────────────────────────────────────────────────
-- 6c. Auto-create conversation + system messages on job status change.
--     Fires on jobs AFTER UPDATE OF status. Works regardless of which API
--     route drove the transition (status / complete / accept_application).
-- ─────────────────────────────────────────────────────────────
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

DROP TRIGGER IF EXISTS trg_job_status_chat ON jobs;
CREATE TRIGGER trg_job_status_chat
  AFTER UPDATE OF status ON jobs
  FOR EACH ROW EXECUTE FUNCTION handle_job_status_chat();

-- ─────────────────────────────────────────────────────────────
-- 6d. mark_conversation_read() — flips is_read for messages NOT sent by the
--     caller, up to an optional timestamp. Returns count updated.
-- ─────────────────────────────────────────────────────────────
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

DO $do$ BEGIN
-- ─────────────────────────────────────────────────────────────
-- 7. Realtime — broadcast INSERTs on messages to subscribed clients.
--    RLS still applies to realtime, so only participants receive rows.
-- ─────────────────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
EXCEPTION WHEN duplicate_object THEN NULL; END $do$;

DO $do$ BEGIN
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
EXCEPTION WHEN duplicate_object THEN NULL; END $do$;


-- ============================ 20260316000001_worker_dashboard.sql ============================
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


-- ============================ 20260317000001_payments.sql ============================
DO $do$ BEGIN
-- ============================================================================
-- GaweanID — T27 Escrow Payment System (Xendit)
--   1. Enums: transaction_status, payment_method
--   2. Tables: transactions (1 per job), payment_methods (saved, masked)
--   3. Indexes + RLS (client/worker see own; admin all)
--   4. Helper RPCs called by the escrow module (service-role / system flows)
--
-- Money is IDR integers (no decimals). Platform fee = floor(amount * 10%).
-- Real money NEVER in dev — Xendit TEST keys only.
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Enums
-- ─────────────────────────────────────────────────────────────
CREATE TYPE transaction_status AS ENUM (
  'pending_payment',
  'paid',
  'held_in_escrow',
  'released',
  'refunded',
  'disputed'
);
EXCEPTION WHEN duplicate_object THEN NULL; END $do$;

DO $do$ BEGIN
CREATE TYPE payment_method AS ENUM ('bank_transfer', 'ewallet', 'qris');
EXCEPTION WHEN duplicate_object THEN NULL; END $do$;

-- ─────────────────────────────────────────────────────────────
-- 2. Tables
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id            UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  client_id         UUID NOT NULL REFERENCES profiles(id),
  worker_id         UUID NOT NULL REFERENCES profiles(id),
  amount            INTEGER NOT NULL CHECK (amount >= 0),       -- IDR
  platform_fee      INTEGER NOT NULL DEFAULT 0 CHECK (platform_fee >= 0),
  worker_payout     INTEGER NOT NULL DEFAULT 0 CHECK (worker_payout >= 0),
  status            transaction_status NOT NULL DEFAULT 'pending_payment',
  payment_method    payment_method,
  xendit_invoice_id TEXT,
  xendit_payment_id TEXT,
  paid_at           TIMESTAMPTZ,
  released_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id)
);

COMMENT ON TABLE transactions IS 'T27: one escrow transaction per job (IDR integers).';

CREATE TABLE IF NOT EXISTS payment_methods (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type                  payment_method NOT NULL,
  provider              TEXT NOT NULL,
  account_number_masked TEXT NOT NULL,  -- masked only — never store full numbers
  is_default            BOOLEAN NOT NULL DEFAULT false,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE payment_methods IS 'T27: saved payment methods (masked account numbers only).';

-- ─────────────────────────────────────────────────────────────
-- 3. Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_transactions_job ON transactions(job_id);

CREATE INDEX IF NOT EXISTS idx_transactions_client ON transactions(client_id);

CREATE INDEX IF NOT EXISTS idx_transactions_worker ON transactions(worker_id);

CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);

CREATE INDEX IF NOT EXISTS idx_transactions_invoice ON transactions(xendit_invoice_id);

CREATE INDEX IF NOT EXISTS idx_payment_methods_user ON payment_methods(user_id);

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 4. RLS
-- ─────────────────────────────────────────────────────────────
ALTER TABLE transactions    ENABLE ROW LEVEL SECURITY;

ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS transactions_select_participant ON transactions;
-- Participants (client or worker) and admins can read a transaction.
-- Inserts/updates go through SECURITY DEFINER RPCs / service role only — no
-- direct client write policy, so balances can't be tampered with from the app.
CREATE POLICY transactions_select_participant ON transactions
  FOR SELECT USING (
    is_admin() OR auth.uid() = client_id OR auth.uid() = worker_id
  );

DROP POLICY IF EXISTS payment_methods_owner ON payment_methods;
CREATE POLICY payment_methods_owner ON payment_methods
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- 5a. create_escrow_transaction() — client initiates payment for an assigned
--     job. Computes fee/payout (integer math), inserts a pending transaction.
--     Caller must be the job's client; job must be assigned/in_progress.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION create_escrow_transaction(
  p_job_id      UUID,
  p_amount      INTEGER,
  p_fee_percent INTEGER DEFAULT 10
)
RETURNS transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid    UUID := auth.uid();
  v_client UUID;
  v_worker UUID;
  v_status job_status;
  v_fee    INTEGER;
  v_txn    transactions;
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
  IF v_uid <> v_client THEN
    RAISE EXCEPTION 'Hanya klien yang dapat memulai pembayaran'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_worker IS NULL OR v_status NOT IN ('assigned', 'in_progress') THEN
    RAISE EXCEPTION 'Pembayaran hanya untuk pekerjaan yang sudah ditugaskan'
      USING ERRCODE = 'check_violation';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Jumlah pembayaran tidak valid' USING ERRCODE = 'check_violation';
  END IF;

  v_fee := (p_amount * p_fee_percent) / 100;  -- integer floor

  INSERT INTO transactions (job_id, client_id, worker_id, amount, platform_fee, worker_payout)
  VALUES (p_job_id, v_client, v_worker, p_amount, v_fee, p_amount - v_fee)
  ON CONFLICT (job_id) DO UPDATE
    SET amount = EXCLUDED.amount,
        platform_fee = EXCLUDED.platform_fee,
        worker_payout = EXCLUDED.worker_payout,
        status = 'pending_payment'
  RETURNING * INTO v_txn;

  RETURN v_txn;
END;
$$;

COMMENT ON FUNCTION create_escrow_transaction IS 'T27: create/refresh a pending escrow transaction for a job.';

GRANT EXECUTE ON FUNCTION create_escrow_transaction(UUID, INTEGER, INTEGER) TO authenticated;


-- ============================ 20260318000001_organizations.sql ============================
-- ============================================================================
-- GaweanID — T35 B2B Organization Accounts & Multi-User Access
--   1. organizations + org_members tables; jobs.org_id column
--   2. Role hierarchy helper (org_role_rank, has_org_role)
--   3. RLS: owner CRUD org; members SELECT; owner/admin manage members;
--      org admin/manager create org jobs
-- No billing / no email invite (Phase 3 scope per the plan).
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Tables
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS organizations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,
  business_type     TEXT NOT NULL
                      CHECK (business_type IN ('cleaning_service', 'construction', 'maintenance', 'catering', 'other')),
  address           TEXT,
  logo_url          TEXT,
  owner_id          UUID NOT NULL REFERENCES profiles(id),
  subscription_plan TEXT NOT NULL DEFAULT 'free'
                      CHECK (subscription_plan IN ('free', 'basic', 'premium')),
  max_workers       INTEGER NOT NULL DEFAULT 10,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE organizations IS 'T35: B2B organization accounts.';

CREATE TABLE IF NOT EXISTS org_members (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id),
  role        TEXT NOT NULL DEFAULT 'viewer'
                CHECK (role IN ('owner', 'admin', 'manager', 'viewer')),
  invited_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  joined_at   TIMESTAMPTZ,
  UNIQUE (org_id, user_id)
);

COMMENT ON TABLE org_members IS 'T35: organization membership + role.';

CREATE INDEX IF NOT EXISTS idx_org_members_org ON org_members(org_id);

CREATE INDEX IF NOT EXISTS idx_org_members_user ON org_members(user_id);

-- jobs gain an optional org_id for B2B postings.
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES organizations(id);

CREATE INDEX IF NOT EXISTS idx_jobs_org ON jobs(org_id);

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 2. Role hierarchy helpers
--    owner(4) > admin(3) > manager(2) > viewer(1)
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION org_role_rank(p_role TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_role
    WHEN 'owner'   THEN 4
    WHEN 'admin'   THEN 3
    WHEN 'manager' THEN 2
    WHEN 'viewer'  THEN 1
    ELSE 0
  END;
$$;

-- True if the current user has at least the given role in the org.
CREATE OR REPLACE FUNCTION has_org_role(p_org_id UUID, p_min_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM org_members m
    WHERE m.org_id = p_org_id
      AND m.user_id = auth.uid()
      AND org_role_rank(m.role) >= org_role_rank(p_min_role)
  );
$$;

-- True if the current user is a member (any role) of the org.
CREATE OR REPLACE FUNCTION is_org_member(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM org_members m
    WHERE m.org_id = p_org_id AND m.user_id = auth.uid()
  );
$$;

-- ─────────────────────────────────────────────────────────────
-- 3. RLS
-- ─────────────────────────────────────────────────────────────
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

ALTER TABLE org_members   ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS organizations_select_member ON organizations;
-- organizations: members (or platform admin) can read; owner can update/delete;
-- any authenticated user can create (must set themselves as owner).
CREATE POLICY organizations_select_member ON organizations
  FOR SELECT USING (is_admin() OR is_org_member(id) OR owner_id = auth.uid());

DROP POLICY IF EXISTS organizations_insert_owner ON organizations;
CREATE POLICY organizations_insert_owner ON organizations
  FOR INSERT WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS organizations_update_owner ON organizations;
CREATE POLICY organizations_update_owner ON organizations
  FOR UPDATE USING (owner_id = auth.uid() OR has_org_role(id, 'admin'))
  WITH CHECK (owner_id = auth.uid() OR has_org_role(id, 'admin'));

DROP POLICY IF EXISTS organizations_delete_owner ON organizations;
CREATE POLICY organizations_delete_owner ON organizations
  FOR DELETE USING (owner_id = auth.uid());

DROP POLICY IF EXISTS org_members_select ON org_members;
-- org_members: members can read the roster; owner/admin manage rows.
CREATE POLICY org_members_select ON org_members
  FOR SELECT USING (is_admin() OR is_org_member(org_id));

DROP POLICY IF EXISTS org_members_insert_admin ON org_members;
CREATE POLICY org_members_insert_admin ON org_members
  FOR INSERT WITH CHECK (has_org_role(org_id, 'admin'));

DROP POLICY IF EXISTS org_members_update_admin ON org_members;
CREATE POLICY org_members_update_admin ON org_members
  FOR UPDATE USING (has_org_role(org_id, 'admin'))
  WITH CHECK (has_org_role(org_id, 'admin'));

DROP POLICY IF EXISTS org_members_delete_admin ON org_members;
CREATE POLICY org_members_delete_admin ON org_members
  FOR DELETE USING (has_org_role(org_id, 'admin'));

-- ─────────────────────────────────────────────────────────────
-- 4. create_organization() — create org + owner membership atomically.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION create_organization(
  p_name          TEXT,
  p_business_type TEXT,
  p_address       TEXT DEFAULT NULL,
  p_logo_url      TEXT DEFAULT NULL
)
RETURNS organizations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_org organizations;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;

  INSERT INTO organizations (name, business_type, address, logo_url, owner_id)
  VALUES (p_name, p_business_type, p_address, p_logo_url, v_uid)
  RETURNING * INTO v_org;

  INSERT INTO org_members (org_id, user_id, role, joined_at)
  VALUES (v_org.id, v_uid, 'owner', now());

  RETURN v_org;
END;
$$;

COMMENT ON FUNCTION create_organization IS 'T35: create org + owner membership in one transaction.';

GRANT EXECUTE ON FUNCTION org_role_rank(TEXT) TO authenticated;

GRANT EXECUTE ON FUNCTION has_org_role(UUID, TEXT) TO authenticated;

GRANT EXECUTE ON FUNCTION is_org_member(UUID) TO authenticated;

GRANT EXECUTE ON FUNCTION create_organization(TEXT, TEXT, TEXT, TEXT) TO authenticated;

