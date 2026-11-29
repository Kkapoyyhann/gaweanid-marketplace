-- ============================================================================
-- GaweanID — T40 Automated Payroll Calculation
--   1. payroll_records table + indexes + RLS (org owner/admin CRUD; manager
--      calculate; workers read own; viewers read org)
--   2. calculate_payroll() — compute hours/overtime from attendance_logs and
--      upsert a 'calculated' record (8h/day threshold, 1.5x overtime)
-- IDR amounts. No tax, no real transfer, manual trigger only.
-- ============================================================================

CREATE TABLE payroll_records (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id           UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  worker_id        UUID NOT NULL REFERENCES profiles(id),
  pay_period_start DATE NOT NULL,
  pay_period_end   DATE NOT NULL,
  total_hours      NUMERIC(8, 2) NOT NULL DEFAULT 0,
  hourly_rate      NUMERIC(12, 2) NOT NULL,
  overtime_hours   NUMERIC(8, 2) NOT NULL DEFAULT 0,
  overtime_rate    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount     NUMERIC(14, 2) NOT NULL DEFAULT 0,
  deductions       NUMERIC(14, 2) NOT NULL DEFAULT 0,
  net_amount       NUMERIC(14, 2) NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'draft'
                     CHECK (status IN ('draft', 'calculated', 'approved', 'paid')),
  approved_by      UUID REFERENCES profiles(id),
  approved_at      TIMESTAMPTZ,
  paid_at          TIMESTAMPTZ,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT valid_period CHECK (pay_period_end >= pay_period_start),
  CONSTRAINT valid_amounts CHECK (net_amount >= 0),
  UNIQUE (org_id, worker_id, pay_period_start, pay_period_end)
);

CREATE INDEX idx_payroll_org ON payroll_records(org_id);
CREATE INDEX idx_payroll_worker ON payroll_records(worker_id);
CREATE INDEX idx_payroll_period ON payroll_records(pay_period_start, pay_period_end);
CREATE INDEX idx_payroll_status ON payroll_records(status);

COMMENT ON TABLE payroll_records IS 'T40: per-worker payroll per pay period (IDR).';

CREATE TRIGGER trg_payroll_updated_at
  BEFORE UPDATE ON payroll_records
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE payroll_records ENABLE ROW LEVEL SECURITY;

-- Org members (any role) read org payroll; workers always see own. Writes go
-- through SECURITY DEFINER RPCs that re-check org role, so no direct write
-- policy is exposed (prevents tampering with amounts).
CREATE POLICY payroll_select ON payroll_records
  FOR SELECT USING (
    is_admin()
    OR worker_id = auth.uid()
    OR is_org_member(org_id)
  );

-- ─────────────────────────────────────────────────────────────
-- calculate_payroll() — sum complete attendance logs in the period for one
-- worker; split normal vs overtime per day at the threshold; upsert a
-- 'calculated' record. Caller must have >= manager role in the org.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION calculate_payroll(
  p_org_id        UUID,
  p_worker_id     UUID,
  p_period_start  DATE,
  p_period_end    DATE,
  p_hourly_rate   NUMERIC,
  p_ot_threshold  NUMERIC DEFAULT 8,
  p_ot_multiplier NUMERIC DEFAULT 1.5
)
RETURNS payroll_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_normal   NUMERIC(8,2) := 0;
  v_overtime NUMERIC(8,2) := 0;
  v_ot_rate  NUMERIC(12,2) := ROUND(p_hourly_rate * p_ot_multiplier, 2);
  v_total    NUMERIC(14,2);
  v_rec      payroll_records;
  r          RECORD;
  v_hours    NUMERIC(8,2);
BEGIN
  IF NOT has_org_role(p_org_id, 'manager') THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin menghitung gaji'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Per complete attendance log (clock_out present) within the period.
  FOR r IN
    SELECT clock_in, clock_out
    FROM attendance_logs
    WHERE worker_id = p_worker_id
      AND org_id = p_org_id
      AND clock_out IS NOT NULL
      AND clock_in::date >= p_period_start
      AND clock_in::date <= p_period_end
  LOOP
    v_hours := ROUND(EXTRACT(EPOCH FROM (r.clock_out - r.clock_in)) / 3600.0, 2);
    IF v_hours > p_ot_threshold THEN
      v_normal := v_normal + p_ot_threshold;
      v_overtime := v_overtime + (v_hours - p_ot_threshold);
    ELSE
      v_normal := v_normal + v_hours;
    END IF;
  END LOOP;

  v_total := ROUND((v_normal * p_hourly_rate) + (v_overtime * v_ot_rate), 2);

  INSERT INTO payroll_records (
    org_id, worker_id, pay_period_start, pay_period_end,
    total_hours, hourly_rate, overtime_hours, overtime_rate,
    total_amount, deductions, net_amount, status
  )
  VALUES (
    p_org_id, p_worker_id, p_period_start, p_period_end,
    v_normal + v_overtime, p_hourly_rate, v_overtime, v_ot_rate,
    v_total, 0, v_total, 'calculated'
  )
  ON CONFLICT (org_id, worker_id, pay_period_start, pay_period_end) DO UPDATE
    SET total_hours = EXCLUDED.total_hours,
        hourly_rate = EXCLUDED.hourly_rate,
        overtime_hours = EXCLUDED.overtime_hours,
        overtime_rate = EXCLUDED.overtime_rate,
        total_amount = EXCLUDED.total_amount,
        net_amount = EXCLUDED.total_amount - payroll_records.deductions,
        status = 'calculated'
  RETURNING * INTO v_rec;

  RETURN v_rec;
END;
$$;

COMMENT ON FUNCTION calculate_payroll IS 'T40: compute + upsert a calculated payroll record from attendance.';

GRANT EXECUTE ON FUNCTION calculate_payroll(UUID, UUID, DATE, DATE, NUMERIC, NUMERIC, NUMERIC) TO authenticated;
