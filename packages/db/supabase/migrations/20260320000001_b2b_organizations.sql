-- GaweanID T35: B2B Organization Accounts
CREATE TYPE org_business_type AS ENUM ('cleaning_service','construction','maintenance','catering','other');
CREATE TYPE org_role AS ENUM ('owner','admin','manager','viewer');

CREATE TABLE organizations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,
  business_type     org_business_type NOT NULL DEFAULT 'other',
  address           TEXT,
  logo_url          TEXT,
  owner_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subscription_plan TEXT NOT NULL DEFAULT 'free',
  max_workers       INTEGER NOT NULL DEFAULT 10,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_organizations_owner ON organizations(owner_id);
CREATE TRIGGER trg_organizations_updated_at BEFORE UPDATE ON organizations FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE org_members (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id     UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role       org_role NOT NULL DEFAULT 'viewer',
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  joined_at  TIMESTAMPTZ,
  UNIQUE(org_id, user_id)
);
CREATE INDEX idx_org_members_org ON org_members(org_id);
CREATE INDEX idx_org_members_user ON org_members(user_id);

ALTER TABLE jobs ADD COLUMN org_id UUID REFERENCES organizations(id);
CREATE INDEX idx_jobs_org ON jobs(org_id);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_org_member(p_org_id UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(SELECT 1 FROM org_members WHERE org_id=p_org_id AND user_id=auth.uid());
$$;

CREATE OR REPLACE FUNCTION is_org_admin(p_org_id UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(SELECT 1 FROM org_members WHERE org_id=p_org_id AND user_id=auth.uid() AND role IN ('owner','admin'));
$$;

CREATE POLICY orgs_select ON organizations FOR SELECT USING (is_org_member(id) OR owner_id=auth.uid());
CREATE POLICY orgs_insert ON organizations FOR INSERT WITH CHECK (auth.uid()=owner_id);
CREATE POLICY orgs_update ON organizations FOR UPDATE USING (is_org_admin(id));
CREATE POLICY orgs_delete ON organizations FOR DELETE USING (owner_id=auth.uid());

CREATE POLICY org_members_select ON org_members FOR SELECT USING (is_org_member(org_id));
CREATE POLICY org_members_insert ON org_members FOR INSERT WITH CHECK (is_org_admin(org_id));
CREATE POLICY org_members_update ON org_members FOR UPDATE USING (is_org_admin(org_id));
CREATE POLICY org_members_delete ON org_members FOR DELETE USING (is_org_admin(org_id));

COMMENT ON TABLE organizations IS 'T35: B2B organization accounts.';
COMMENT ON TABLE org_members IS 'T35: Organization member roles.';
