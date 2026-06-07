-- GaweanID T40: Automated Payroll
CREATE TYPE payroll_status AS ENUM ('draft','calculated','approved','paid');

CREATE TABLE payroll_records (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id           UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  worker_id        UUID NOT NULL REFERENCES profiles(id),
  pay_period_start DATE NOT NULL,
  pay_period_end   DATE NOT NULL,
  total_hours      DECIMAL(8,2) NOT NULL DEFAULT 0,
  hourly_rate      DECIMAL(12,2) NOT NULL,
  overtime_hours   DECIMAL(8,2) NOT NULL DEFAULT 0,
  overtime_rate    DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_amount     DECIMAL(14,2) NOT NULL DEFAULT 0,
  deductions       DECIMAL(14,2) NOT NULL DEFAULT 0,
  net_amount       DECIMAL(14,2) NOT NULL DEFAULT 0,
  status           payroll_status NOT NULL DEFAULT 'draft',
  approved_by      UUID REFERENCES profiles(id),
  approved_at      TIMESTAMPTZ,
  paid_at          TIMESTAMPTZ,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT valid_period CHECK (pay_period_end >= pay_period_start),
  UNIQUE(org_id, worker_id, pay_period_start, pay_period_end)
);

CREATE INDEX idx_payroll_org ON payroll_records(org_id);
CREATE INDEX idx_payroll_worker ON payroll_records(worker_id);

CREATE TRIGGER trg_payroll_updated_at
  BEFORE UPDATE ON payroll_records
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE payroll_records ENABLE ROW LEVEL SECURITY;

-- Workers can view their own payroll records
CREATE POLICY payroll_worker_select ON payroll_records FOR SELECT USING (auth.uid()=worker_id);
-- Org members can view payroll for their org
CREATE POLICY payroll_org_select ON payroll_records FOR SELECT USING (is_org_member(org_id));
-- Org admins can do all operations
CREATE POLICY payroll_admin_all ON payroll_records
  FOR ALL USING (is_org_admin(org_id)) WITH CHECK (is_org_admin(org_id));

COMMENT ON TABLE payroll_records IS 'T40: Automated payroll calculation per worker per pay period.';
