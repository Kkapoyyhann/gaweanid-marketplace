-- ============================================================================
-- GaweanID — T20 job status audit log
--
-- Records every job status transition so the job detail page can render a
-- timeline ("Riwayat Status"). The log is written by an AFTER UPDATE trigger
-- on `jobs` whenever `status` changes, capturing who triggered the change
-- (auth.uid()) and an optional note. Read access mirrors the jobs RLS:
-- only the client, the assigned worker, or an admin can see a job's history.
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- job_status_log — append-only audit trail of status changes
-- ─────────────────────────────────────────────────────────────
CREATE TABLE job_status_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  from_status job_status,
  to_status   job_status NOT NULL,
  changed_by  UUID REFERENCES profiles(id),
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE job_status_log IS 'T20: append-only audit log of job status transitions.';

CREATE INDEX idx_job_status_log_job ON job_status_log (job_id, created_at);

-- ─────────────────────────────────────────────────────────────
-- Trigger: log status changes on jobs UPDATE.
-- Captures the acting user via auth.uid() (NULL for system actions).
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION log_job_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO job_status_log (job_id, from_status, to_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_job_status_change ON jobs;
CREATE TRIGGER on_job_status_change
  AFTER UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION log_job_status_change();

-- ─────────────────────────────────────────────────────────────
-- RLS: participants of the job (client / assigned worker) + admin read.
-- No client-side writes; only the trigger inserts (SECURITY DEFINER).
-- ─────────────────────────────────────────────────────────────
ALTER TABLE job_status_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY job_status_log_select_participant ON job_status_log
  FOR SELECT USING (
    auth.uid() = (SELECT client_id FROM jobs WHERE jobs.id = job_id)
    OR auth.uid() = (SELECT assigned_worker_id FROM jobs WHERE jobs.id = job_id)
    OR is_admin()
  );

GRANT SELECT ON job_status_log TO authenticated;
