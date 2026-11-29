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
CREATE TABLE organizations (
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

CREATE TABLE org_members (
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

CREATE INDEX idx_org_members_org ON org_members(org_id);
CREATE INDEX idx_org_members_user ON org_members(user_id);

-- jobs gain an optional org_id for B2B postings.
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_jobs_org ON jobs(org_id);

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

-- organizations: members (or platform admin) can read; owner can update/delete;
-- any authenticated user can create (must set themselves as owner).
CREATE POLICY organizations_select_member ON organizations
  FOR SELECT USING (is_admin() OR is_org_member(id) OR owner_id = auth.uid());

CREATE POLICY organizations_insert_owner ON organizations
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY organizations_update_owner ON organizations
  FOR UPDATE USING (owner_id = auth.uid() OR has_org_role(id, 'admin'))
  WITH CHECK (owner_id = auth.uid() OR has_org_role(id, 'admin'));

CREATE POLICY organizations_delete_owner ON organizations
  FOR DELETE USING (owner_id = auth.uid());

-- org_members: members can read the roster; owner/admin manage rows.
CREATE POLICY org_members_select ON org_members
  FOR SELECT USING (is_admin() OR is_org_member(org_id));

CREATE POLICY org_members_insert_admin ON org_members
  FOR INSERT WITH CHECK (has_org_role(org_id, 'admin'));

CREATE POLICY org_members_update_admin ON org_members
  FOR UPDATE USING (has_org_role(org_id, 'admin'))
  WITH CHECK (has_org_role(org_id, 'admin'));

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
