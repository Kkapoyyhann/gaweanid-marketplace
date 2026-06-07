-- GaweanID T37: Shift Scheduling
CREATE TYPE shift_status AS ENUM ('scheduled','in_progress','completed','cancelled');

CREATE TABLE shifts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  worker_id       UUID NOT NULL REFERENCES profiles(id),
  title           TEXT NOT NULL,
  start_time      TIMESTAMPTZ NOT NULL,
  end_time        TIMESTAMPTZ NOT NULL,
  location        GEOGRAPHY(POINT,4326),
  location_name   TEXT,
  is_recurring    BOOLEAN NOT NULL DEFAULT false,
  recurrence_rule TEXT,
  status          shift_status NOT NULL DEFAULT 'scheduled',
  created_by      UUID NOT NULL REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT valid_shift_time CHECK (end_time > start_time)
);

CREATE INDEX idx_shifts_org ON shifts(org_id);
CREATE INDEX idx_shifts_worker ON shifts(worker_id);
CREATE INDEX idx_shifts_time ON shifts(start_time, end_time);

CREATE TRIGGER trg_shifts_updated_at
  BEFORE UPDATE ON shifts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE attendance_logs
  ADD CONSTRAINT fk_attendance_shift
  FOREIGN KEY (shift_id) REFERENCES shifts(id);

ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY shifts_select ON shifts FOR SELECT USING (is_org_member(org_id) OR worker_id=auth.uid());
CREATE POLICY shifts_insert ON shifts FOR INSERT WITH CHECK (is_org_admin(org_id));
CREATE POLICY shifts_update ON shifts FOR UPDATE USING (is_org_admin(org_id));
CREATE POLICY shifts_delete ON shifts FOR DELETE USING (is_org_admin(org_id));

COMMENT ON TABLE shifts IS 'T37: Worker shift scheduling with optional recurrence.';
