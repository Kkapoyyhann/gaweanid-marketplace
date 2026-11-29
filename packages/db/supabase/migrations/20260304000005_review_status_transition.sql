-- ============================================================================
-- GaweanID — T11 review-driven job status transition
--
-- Rule: when both participants of a job (client + assigned worker) have
-- submitted reviews, the job auto-transitions from `completed` to `reviewed`.
-- This is enforced at the database layer (alongside the existing
-- update_worker_rating trigger) so the API layer can stay declarative.
-- ============================================================================

CREATE OR REPLACE FUNCTION transition_job_to_reviewed()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id UUID;
  v_worker_id UUID;
  v_status    job_status;
  v_have_client_review BOOLEAN;
  v_have_worker_review BOOLEAN;
BEGIN
  SELECT client_id, assigned_worker_id, status
    INTO v_client_id, v_worker_id, v_status
  FROM jobs WHERE id = NEW.job_id;

  -- Only flip when the job is currently 'completed' and both sides exist.
  IF v_status <> 'completed' OR v_worker_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT
    EXISTS (
      SELECT 1 FROM reviews
      WHERE job_id = NEW.job_id
        AND reviewer_id = v_client_id
        AND reviewee_id = v_worker_id
    ),
    EXISTS (
      SELECT 1 FROM reviews
      WHERE job_id = NEW.job_id
        AND reviewer_id = v_worker_id
        AND reviewee_id = v_client_id
    )
  INTO v_have_client_review, v_have_worker_review;

  IF v_have_client_review AND v_have_worker_review THEN
    UPDATE jobs SET status = 'reviewed' WHERE id = NEW.job_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_review_transition_job ON reviews;
CREATE TRIGGER on_review_transition_job
  AFTER INSERT ON reviews
  FOR EACH ROW EXECUTE FUNCTION transition_job_to_reviewed();
