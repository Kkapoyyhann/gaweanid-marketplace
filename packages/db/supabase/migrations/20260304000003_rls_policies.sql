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

-- ─────────────────────────────────────────────────────────────
-- profiles: public read, users update only own, admin full.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY profiles_select_all ON profiles
  FOR SELECT USING (true);

CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY profiles_admin_all ON profiles
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- ─────────────────────────────────────────────────────────────
-- worker_profiles: public read, owner write.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY worker_profiles_select_all ON worker_profiles
  FOR SELECT USING (true);

CREATE POLICY worker_profiles_insert_own ON worker_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY worker_profiles_update_own ON worker_profiles
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- categories: public read, admin write.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY categories_select_all ON categories
  FOR SELECT USING (true);

CREATE POLICY categories_admin_write ON categories
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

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

CREATE POLICY jobs_insert_own ON jobs
  FOR INSERT WITH CHECK (auth.uid() = client_id);

CREATE POLICY jobs_update_own ON jobs
  FOR UPDATE USING (
    auth.uid() = client_id
    OR auth.uid() = assigned_worker_id
    OR is_admin()
  );

CREATE POLICY jobs_delete_own ON jobs
  FOR DELETE USING (auth.uid() = client_id OR is_admin());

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

CREATE POLICY applications_insert_worker ON job_applications
  FOR INSERT WITH CHECK (auth.uid() = worker_id);

CREATE POLICY applications_update_creator ON job_applications
  FOR UPDATE USING (
    auth.uid() = (SELECT client_id FROM jobs WHERE jobs.id = job_id)
    OR is_admin()
  );

-- ─────────────────────────────────────────────────────────────
-- reviews: public read; reviewer (a participant) inserts.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY reviews_select_all ON reviews
  FOR SELECT USING (true);

CREATE POLICY reviews_insert_reviewer ON reviews
  FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

-- ─────────────────────────────────────────────────────────────
-- worker_categories: public read; owner of the worker_profile writes.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY worker_categories_select_all ON worker_categories
  FOR SELECT USING (true);

CREATE POLICY worker_categories_write_own ON worker_categories
  FOR ALL USING (
    auth.uid() = (SELECT user_id FROM worker_profiles WHERE worker_profiles.id = worker_id)
  )
  WITH CHECK (
    auth.uid() = (SELECT user_id FROM worker_profiles WHERE worker_profiles.id = worker_id)
  );
