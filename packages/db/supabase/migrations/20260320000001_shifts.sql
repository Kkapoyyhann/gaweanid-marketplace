-- ============================================================================
-- GaweanID — T37 Shift Scheduling Engine
--   1. shifts table (org-scoped, optional recurrence)
--   2. Indexes
--   3. RLS: org admin/manager CRUD; workers SELECT own; viewers SELECT org
--   4. detect_shift_conflict() RPC (overlap check for a worker)
--
-- Depends on T35 organizations/org_members + has_org_role()/is_org_member().
-- Recurrence is stored as an RFC 5545 RRULE subset string; expansion happens
-- in the API layer (packages/db/src/rrule.ts) — NO external RRULE library.
-- ============================================================================

CREATE TABLE shifts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  worker_id       UUID NOT NULL REFERENCES profiles(id),
  title           TEXT NOT NULL,
  start_time      TIMESTAMPTZ NOT NULL,
  end_time        TIMESTAMPTZ NOT NULL,
  location        GEOGRAPHY(POINT, 4326),
  location_name   TEXT,
  is_recurring    BOOLEAN NOT NULL DEFAULT false,
  recurrence_rule TEXT,
  status          TEXT NOT NULL DEFAULT 'scheduled'
                    CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
  created_by      UUID NOT NULL REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT valid_time CHECK (end_time > start_time)
);

COMMENT ON TABLE shifts IS 'T37: org-scheduled worker shifts (optional RRULE recurrence).';

CREATE INDEX idx_shifts_org ON shifts(org_id);
CREATE INDEX idx_shifts_worker ON shifts(worker_id);
CREATE INDEX idx_shifts_time ON shifts(start_time, end_time);

CREATE TRIGGER trg_shifts_updated_at
  BEFORE UPDATE ON shifts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────────────────────
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;

-- Read: org members (any role, incl. viewer) OR the assigned worker OR admin.
CREATE POLICY shifts_select ON shifts
  FOR SELECT USING (
    is_admin()
    OR is_org_member(org_id)
    OR worker_id = auth.uid()
  );

-- Write: org admin/manager (rank >= manager). Inserts also verify the row's
-- org matches the role being checked.
CREATE POLICY shifts_insert_manager ON shifts
  FOR INSERT WITH CHECK (has_org_role(org_id, 'manager'));

CREATE POLICY shifts_update_manager ON shifts
  FOR UPDATE USING (has_org_role(org_id, 'manager'))
  WITH CHECK (has_org_role(org_id, 'manager'));

CREATE POLICY shifts_delete_manager ON shifts
  FOR DELETE USING (has_org_role(org_id, 'manager'));

-- ─────────────────────────────────────────────────────────────
-- detect_shift_conflict() — overlap check for a worker.
-- Two shifts overlap when start_time < otherEnd AND end_time > otherStart.
-- Cancelled shifts never conflict. excludeShiftId skips the row being updated.
-- Returns the conflicting shift id (NULL when none).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION detect_shift_conflict(
  p_worker_id  UUID,
  p_start      TIMESTAMPTZ,
  p_end        TIMESTAMPTZ,
  p_exclude_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id
  FROM shifts s
  WHERE s.worker_id = p_worker_id
    AND s.status <> 'cancelled'
    AND (p_exclude_id IS NULL OR s.id <> p_exclude_id)
    AND s.start_time < p_end
    AND s.end_time > p_start
  ORDER BY s.start_time
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION detect_shift_conflict(UUID, TIMESTAMPTZ, TIMESTAMPTZ, UUID) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- update_shift_location() — set a shift's GEOGRAPHY point from lat/lng.
-- Restricted to org admin/manager via has_org_role on the shift's org.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_shift_location(
  p_shift_id UUID,
  p_lng      DOUBLE PRECISION,
  p_lat      DOUBLE PRECISION
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
BEGIN
  SELECT org_id INTO v_org FROM shifts WHERE id = p_shift_id;
  IF v_org IS NULL THEN
    RAISE EXCEPTION 'Shift tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;
  IF NOT has_org_role(v_org, 'manager') THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin untuk shift ini'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE shifts
  SET location = ST_MakePoint(p_lng, p_lat)::geography
  WHERE id = p_shift_id;
END;
$$;

GRANT EXECUTE ON FUNCTION update_shift_location(UUID, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;
