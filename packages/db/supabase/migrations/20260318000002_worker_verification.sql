-- ============================================================================
-- GaweanID — T28 Worker Identity Verification (KTP Upload)
--   1. worker_verifications table (KTP number hashed, image paths, status)
--   2. is_verified flag on worker_profiles
--   3. RLS: worker sees own; admin sees all; clients NEVER see KTP details
--   4. private Storage bucket 'verifications' + policies (no public access)
--   5. helper: set_worker_verified() to flip the flag on approval
-- KTP images are referenced by storage PATH only; the API serves them via
-- short-lived signed URLs (admins only).
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Verification status enum + table
-- ─────────────────────────────────────────────────────────────
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE worker_verifications (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id         UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  ktp_number_hash   TEXT NOT NULL,            -- SHA-256 hash, never plaintext
  ktp_number_masked TEXT NOT NULL,            -- e.g. 3578********8901 for display
  full_name_ktp     TEXT NOT NULL,
  ktp_image_path    TEXT NOT NULL,            -- storage path in 'verifications' bucket
  selfie_image_path TEXT NOT NULL,
  status            verification_status NOT NULL DEFAULT 'pending',
  rejection_reason  TEXT,
  reviewed_by       UUID REFERENCES profiles(id),
  reviewed_at       TIMESTAMPTZ,
  submitted_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_verifications_status ON worker_verifications(status, submitted_at);

COMMENT ON TABLE worker_verifications IS 'T28: KTP identity verification. KTP number stored hashed; images via signed URLs only.';

CREATE TRIGGER trg_worker_verifications_updated_at
  BEFORE UPDATE ON worker_verifications
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 2. is_verified flag on worker_profiles (public-safe boolean)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE worker_profiles
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN worker_profiles.is_verified IS 'T28: true once KTP verification approved by admin.';

-- ─────────────────────────────────────────────────────────────
-- 3. RLS — worker sees own; admin sees all; NO client access to KTP details.
-- ─────────────────────────────────────────────────────────────
ALTER TABLE worker_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY verifications_select_own_or_admin ON worker_verifications
  FOR SELECT USING (auth.uid() = worker_id OR is_admin());

CREATE POLICY verifications_insert_own ON worker_verifications
  FOR INSERT WITH CHECK (auth.uid() = worker_id);

-- Worker may re-submit (update) their own record while not yet approved;
-- admin may update (review) any record.
CREATE POLICY verifications_update_own_or_admin ON worker_verifications
  FOR UPDATE USING (
    (auth.uid() = worker_id AND status <> 'approved') OR is_admin()
  )
  WITH CHECK (
    (auth.uid() = worker_id AND status <> 'approved') OR is_admin()
  );

-- ─────────────────────────────────────────────────────────────
-- 4. Private Storage bucket + policies (KTP/selfie images).
--    NOT public — access only via signed URLs generated server-side.
-- ─────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('verifications', 'verifications', false, 5242880, ARRAY['image/jpeg', 'image/png'])
ON CONFLICT (id) DO NOTHING;

-- Worker can upload/manage files under verifications/{their uid}/...
CREATE POLICY verifications_storage_owner ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'verifications'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'verifications'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins can read any verification image.
CREATE POLICY verifications_storage_admin_read ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'verifications' AND is_admin());

-- ─────────────────────────────────────────────────────────────
-- 5. Flip worker_profiles.is_verified (admin only). SECURITY DEFINER.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_worker_verified(
  p_worker_id UUID,
  p_verified  BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE worker_profiles SET is_verified = p_verified WHERE user_id = p_worker_id;
END;
$$;

COMMENT ON FUNCTION set_worker_verified IS 'T28: admin sets a worker''s is_verified flag.';

GRANT EXECUTE ON FUNCTION set_worker_verified(UUID, BOOLEAN) TO authenticated;


-- ─────────────────────────────────────────────────────────────
-- 6. Extend get_worker_public() (T14) to expose is_verified (T28).
--    CREATE OR REPLACE so the public worker profile shows the badge.
--    Keeps the original column order and appends is_verified at the end.
-- ─────────────────────────────────────────────────────────────
-- Drop first: CREATE OR REPLACE cannot change a function's return-type row
-- shape, and get_worker_public already exists (13 cols) from migration 04.
-- Adding is_verified changes the shape, so the old definition must be dropped.
DROP FUNCTION IF EXISTS get_worker_public(UUID);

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
  categories        JSONB,
  is_verified       BOOLEAN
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
    ) AS categories,
    wp.is_verified
  FROM profiles p
  JOIN worker_profiles wp ON wp.user_id = p.id
  WHERE p.id = p_user_id;
$$;
