-- ============================================================================
-- GaweanID — T36 GPS Attendance Tracking System
--
-- attendance_logs FKs to organizations (T35) and shifts (T37). Those tasks are
-- not implemented yet, so this migration BOOTSTRAPS the tables it needs with
-- CREATE TABLE IF NOT EXISTS (matching the T35/T37 specs). When T35/T37 land,
-- their migrations should also use IF NOT EXISTS / guarded policies so whichever
-- runs first wins. Attendance-specific objects (table, RLS, RPCs) are owned here.
-- GPS captured only at clock-in/clock-out moments (no continuous tracking).
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- Bootstrap: organizations + org_members (owned by T35)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS organizations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,
  business_type     TEXT NOT NULL,
  address           TEXT,
  logo_url          TEXT,
  owner_id          UUID NOT NULL REFERENCES profiles(id),
  subscription_plan TEXT NOT NULL DEFAULT 'free',
  max_workers       INTEGER NOT NULL DEFAULT 10,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS org_members (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id     UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id),
  role       TEXT NOT NULL DEFAULT 'viewer',  -- owner | admin | manager | viewer
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  joined_at  TIMESTAMPTZ,
  UNIQUE (org_id, user_id)
);

-- ─────────────────────────────────────────────────────────────
-- Bootstrap: shifts (owned by T37). Only the columns attendance needs.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shifts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  worker_id     UUID NOT NULL REFERENCES profiles(id),
  title         TEXT NOT NULL,
  start_time    TIMESTAMPTZ NOT NULL,
  end_time      TIMESTAMPTZ NOT NULL,
  location      GEOGRAPHY(POINT, 4326),
  location_name TEXT,
  is_recurring  BOOLEAN NOT NULL DEFAULT false,
  recurrence_rule TEXT,
  status        TEXT NOT NULL DEFAULT 'scheduled',
  created_by    UUID REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────────────────────
-- Helper: is the current user a member of an org (optionally min role)?
-- Role order: owner(3) > admin(2) > manager(1) > viewer(0).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION is_org_member(p_org_id UUID, p_min_role TEXT DEFAULT 'viewer')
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
      AND CASE m.role
            WHEN 'owner' THEN 3 WHEN 'admin' THEN 2 WHEN 'manager' THEN 1 ELSE 0
          END >=
          CASE p_min_role
            WHEN 'owner' THEN 3 WHEN 'admin' THEN 2 WHEN 'manager' THEN 1 ELSE 0
          END
  );
$$;

COMMENT ON FUNCTION is_org_member IS 'T36: true if auth.uid() is a member of the org with at least the given role.';

-- ─────────────────────────────────────────────────────────────
-- attendance_logs (T36)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE attendance_logs (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id          UUID NOT NULL REFERENCES profiles(id),
  org_id             UUID NOT NULL REFERENCES organizations(id),
  shift_id           UUID REFERENCES shifts(id),
  clock_in           TIMESTAMPTZ NOT NULL,
  clock_out          TIMESTAMPTZ,
  clock_in_location  GEOGRAPHY(POINT, 4326) NOT NULL,
  clock_out_location GEOGRAPHY(POINT, 4326),
  status             TEXT NOT NULL DEFAULT 'on_time'
                       CHECK (status IN ('on_time', 'late', 'early_leave', 'absent')),
  notes              TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_attendance_worker ON attendance_logs(worker_id);
CREATE INDEX idx_attendance_org ON attendance_logs(org_id);
CREATE INDEX idx_attendance_date ON attendance_logs(clock_in);

COMMENT ON TABLE attendance_logs IS 'T36: GPS clock-in/out records for org workers.';

-- ─────────────────────────────────────────────────────────────
-- RLS for attendance_logs
--   Worker: INSERT own clock-in, UPDATE own (clock-out), SELECT own.
--   Org admin/manager: SELECT all org attendance.
-- ─────────────────────────────────────────────────────────────
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY attendance_select_own_or_orgmgr ON attendance_logs
  FOR SELECT USING (
    auth.uid() = worker_id
    OR is_org_member(org_id, 'manager')
    OR is_admin()
  );

CREATE POLICY attendance_insert_own ON attendance_logs
  FOR INSERT WITH CHECK (auth.uid() = worker_id);

CREATE POLICY attendance_update_own ON attendance_logs
  FOR UPDATE USING (auth.uid() = worker_id)
  WITH CHECK (auth.uid() = worker_id);

-- ─────────────────────────────────────────────────────────────
-- clock_in(): create an attendance record from GPS coords.
--   Validates org membership, no open session, optional shift + geofence,
--   and computes on_time/late vs the shift start (15-min tolerance).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION attendance_clock_in(
  p_org_id   UUID,
  p_lng      DOUBLE PRECISION,
  p_lat      DOUBLE PRECISION,
  p_shift_id UUID DEFAULT NULL,
  p_notes    TEXT DEFAULT NULL
)
RETURNS attendance_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid      UUID := auth.uid();
  v_now      TIMESTAMPTZ := now();
  v_status   TEXT := 'on_time';
  v_point    GEOGRAPHY := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
  v_shift    shifts;
  v_row      attendance_logs;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NOT is_org_member(p_org_id, 'viewer') THEN
    RAISE EXCEPTION 'Anda bukan anggota organisasi ini' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Reject if there is an open session (clocked in, not out) for this worker/org.
  IF EXISTS (
    SELECT 1 FROM attendance_logs
    WHERE worker_id = v_uid AND org_id = p_org_id AND clock_out IS NULL
  ) THEN
    RAISE EXCEPTION 'Anda masih dalam sesi absensi yang aktif' USING ERRCODE = 'check_violation';
  END IF;

  IF p_shift_id IS NOT NULL THEN
    SELECT * INTO v_shift FROM shifts WHERE id = p_shift_id;
    IF v_shift.id IS NULL THEN
      RAISE EXCEPTION 'Shift tidak ditemukan' USING ERRCODE = 'no_data_found';
    END IF;
    IF v_shift.worker_id <> v_uid THEN
      RAISE EXCEPTION 'Shift ini bukan milik Anda' USING ERRCODE = 'insufficient_privilege';
    END IF;

    -- Geofence: clock-in must be within 500m of the shift location (if set).
    IF v_shift.location IS NOT NULL
       AND NOT ST_DWithin(v_point, v_shift.location, 500) THEN
      RAISE EXCEPTION 'Anda berada di luar radius lokasi shift (500m)'
        USING ERRCODE = 'check_violation';
    END IF;

    -- Late if clocking in more than 15 minutes after the shift start.
    IF v_now > v_shift.start_time + INTERVAL '15 minutes' THEN
      v_status := 'late';
    END IF;
  END IF;

  INSERT INTO attendance_logs (worker_id, org_id, shift_id, clock_in, clock_in_location, status, notes)
  VALUES (v_uid, p_org_id, p_shift_id, v_now, v_point, v_status, p_notes)
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

COMMENT ON FUNCTION attendance_clock_in IS 'T36: clock in with GPS; validates membership, geofence, and lateness.';

GRANT EXECUTE ON FUNCTION attendance_clock_in(UUID, DOUBLE PRECISION, DOUBLE PRECISION, UUID, TEXT) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- clock_out(): close the worker's open session with GPS coords.
--   If linked to a shift, flag early_leave when leaving >15min early.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION attendance_clock_out(
  p_org_id UUID,
  p_lng    DOUBLE PRECISION,
  p_lat    DOUBLE PRECISION
)
RETURNS attendance_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid    UUID := auth.uid();
  v_now    TIMESTAMPTZ := now();
  v_point  GEOGRAPHY := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
  v_row    attendance_logs;
  v_shift  shifts;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_row
  FROM attendance_logs
  WHERE worker_id = v_uid AND org_id = p_org_id AND clock_out IS NULL
  ORDER BY clock_in DESC
  LIMIT 1;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Tidak ada sesi absensi aktif' USING ERRCODE = 'no_data_found';
  END IF;

  IF v_row.shift_id IS NOT NULL THEN
    SELECT * INTO v_shift FROM shifts WHERE id = v_row.shift_id;
    IF v_shift.id IS NOT NULL
       AND v_now < v_shift.end_time - INTERVAL '15 minutes'
       AND v_row.status <> 'late' THEN
      v_row.status := 'early_leave';
    END IF;
  END IF;

  UPDATE attendance_logs
  SET clock_out = v_now,
      clock_out_location = v_point,
      status = v_row.status
  WHERE id = v_row.id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

COMMENT ON FUNCTION attendance_clock_out IS 'T36: clock out with GPS; flags early_leave vs shift end.';

GRANT EXECUTE ON FUNCTION attendance_clock_out(UUID, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- Monthly summary per worker for an org (admin/manager).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION attendance_summary(
  p_org_id UUID,
  p_month  TEXT  -- 'YYYY-MM'
)
RETURNS TABLE (
  worker_id        UUID,
  full_name        TEXT,
  total_days       BIGINT,
  total_hours      NUMERIC,
  on_time_count    BIGINT,
  late_count       BIGINT,
  early_leave_count BIGINT,
  absent_count     BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.worker_id,
    p.full_name,
    count(*) FILTER (WHERE a.clock_out IS NOT NULL) AS total_days,
    COALESCE(ROUND(SUM(EXTRACT(EPOCH FROM (a.clock_out - a.clock_in)) / 3600.0)
      FILTER (WHERE a.clock_out IS NOT NULL)::numeric, 2), 0) AS total_hours,
    count(*) FILTER (WHERE a.status = 'on_time') AS on_time_count,
    count(*) FILTER (WHERE a.status = 'late') AS late_count,
    count(*) FILTER (WHERE a.status = 'early_leave') AS early_leave_count,
    count(*) FILTER (WHERE a.status = 'absent') AS absent_count
  FROM attendance_logs a
  JOIN profiles p ON p.id = a.worker_id
  WHERE a.org_id = p_org_id
    AND to_char(a.clock_in, 'YYYY-MM') = p_month
    AND (is_org_member(p_org_id, 'manager') OR is_admin())
  GROUP BY a.worker_id, p.full_name;
$$;

COMMENT ON FUNCTION attendance_summary IS 'T36: monthly per-worker attendance summary (org manager/admin).';

GRANT EXECUTE ON FUNCTION attendance_summary(UUID, TEXT) TO authenticated;
