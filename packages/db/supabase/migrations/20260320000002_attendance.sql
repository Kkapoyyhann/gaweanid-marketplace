-- GaweanID T36: GPS Attendance Tracking
CREATE TYPE attendance_status AS ENUM ('on_time','late','early_leave','absent');

CREATE TABLE attendance_logs (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  org_id             UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  shift_id           UUID,
  clock_in           TIMESTAMPTZ NOT NULL,
  clock_out          TIMESTAMPTZ,
  clock_in_location  GEOGRAPHY(POINT,4326) NOT NULL,
  clock_out_location GEOGRAPHY(POINT,4326),
  status             attendance_status NOT NULL DEFAULT 'on_time',
  notes              TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_attendance_worker ON attendance_logs(worker_id);
CREATE INDEX idx_attendance_org ON attendance_logs(org_id);
CREATE INDEX idx_attendance_date ON attendance_logs(clock_in);

ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY attendance_insert ON attendance_logs FOR INSERT WITH CHECK (auth.uid()=worker_id);
CREATE POLICY attendance_update ON attendance_logs FOR UPDATE USING (auth.uid()=worker_id AND clock_out IS NULL);
CREATE POLICY attendance_select ON attendance_logs FOR SELECT USING (auth.uid()=worker_id OR is_org_member(org_id));

COMMENT ON TABLE attendance_logs IS 'T36: GPS clock-in/clock-out attendance tracking.';
