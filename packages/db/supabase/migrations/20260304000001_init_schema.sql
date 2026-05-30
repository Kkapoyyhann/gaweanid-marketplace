-- ============================================================================
-- GaweanID — Phase 1 schema
-- Tables: profiles, worker_profiles, categories, jobs, job_applications,
--         reviews, worker_categories
-- Geo standard: GEOGRAPHY(POINT, 4326) + GiST index (see Bagian 1 / Appendix A)
-- ============================================================================

-- Enable PostGIS for geo queries (worker matching).
CREATE EXTENSION IF NOT EXISTS postgis;

-- ─────────────────────────────────────────────────────────────
-- Enums
-- ─────────────────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('CLIENT', 'WORKER', 'ADMIN');

CREATE TYPE job_status AS ENUM (
  'open',
  'matching',
  'assigned',
  'in_progress',
  'completed',
  'reviewed',
  'cancelled'
);

-- ─────────────────────────────────────────────────────────────
-- profiles — extends Supabase auth.users
-- ─────────────────────────────────────────────────────────────
CREATE TABLE profiles (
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
CREATE TABLE worker_profiles (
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
CREATE TABLE categories (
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
CREATE TABLE jobs (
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
CREATE TABLE job_applications (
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
CREATE TABLE reviews (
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
CREATE TABLE worker_categories (
  worker_id    UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  category_id  UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (worker_id, category_id)
);

COMMENT ON TABLE worker_categories IS 'Workers can serve multiple categories.';

-- ─────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX idx_worker_location ON worker_profiles USING GIST (location);
CREATE INDEX idx_job_location ON jobs USING GIST (location);
CREATE INDEX idx_jobs_status ON jobs (status);
CREATE INDEX idx_jobs_client ON jobs (client_id);
CREATE INDEX idx_jobs_category ON jobs (category_id);
CREATE INDEX idx_applications_job ON job_applications (job_id);
CREATE INDEX idx_applications_worker ON job_applications (worker_id);
CREATE INDEX idx_reviews_reviewee ON reviews (reviewee_id);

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

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
