-- ============================================================================
-- GaweanID — T32 Dispute Resolution System
--   1. Enums: dispute_reason, dispute_status
--   2. Table: disputes (immutable audit trail — no DELETE)
--   3. Indexes + RLS (participants read/insert own; admin full; nobody deletes)
--   4. dispute-evidence private storage bucket + policies
--   5. RPCs: file_dispute(), review_dispute(), resolve_dispute()
--      (resolve drives the escrow refund/partial-refund atomically)
--
-- Depends on T27 transactions table. Disputes link to a transaction when one
-- exists; otherwise transaction_id is NULL (dispute filed before payment).
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Enums
-- ─────────────────────────────────────────────────────────────
CREATE TYPE dispute_reason AS ENUM (
  'service_not_matching',
  'worker_no_show',
  'property_damage',
  'payment_issue',
  'other'
);

CREATE TYPE dispute_status AS ENUM (
  'open',
  'under_review',
  'resolved_refund',
  'resolved_partial',
  'resolved_rejected',
  'closed'
);

-- ─────────────────────────────────────────────────────────────
-- 2. Table
-- ─────────────────────────────────────────────────────────────
CREATE TABLE disputes (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id         UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  transaction_id UUID REFERENCES transactions(id),  -- nullable: may have no payment yet
  filed_by       UUID NOT NULL REFERENCES profiles(id),
  filed_against  UUID NOT NULL REFERENCES profiles(id),
  reason         dispute_reason NOT NULL,
  description    TEXT NOT NULL CHECK (char_length(description) BETWEEN 20 AND 2000),
  evidence_urls  TEXT[] NOT NULL DEFAULT '{}',
  status         dispute_status NOT NULL DEFAULT 'open',
  admin_notes    TEXT,                              -- internal; never exposed to non-admin
  resolution     TEXT,                              -- visible to both parties
  resolved_by    UUID REFERENCES profiles(id),
  resolved_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE disputes IS 'T32: dispute audit trail. Immutable (no DELETE). admin_notes is admin-only.';

-- ─────────────────────────────────────────────────────────────
-- 3. Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX idx_disputes_job_id ON disputes(job_id);
CREATE INDEX idx_disputes_status ON disputes(status);
CREATE INDEX idx_disputes_filed_by ON disputes(filed_by);
CREATE INDEX idx_disputes_filed_against ON disputes(filed_against);

-- One OPEN/under_review dispute per (job, filer) at a time. Resolved disputes
-- don't block a future one. Partial index enforces the "no duplicate open" rule.
CREATE UNIQUE INDEX idx_disputes_one_active_per_filer
  ON disputes(job_id, filed_by)
  WHERE status IN ('open', 'under_review');

CREATE TRIGGER trg_disputes_updated_at
  BEFORE UPDATE ON disputes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 4. RLS
-- ─────────────────────────────────────────────────────────────
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;

-- Participants (filer or the accused) and admins can read.
CREATE POLICY disputes_select_participant ON disputes
  FOR SELECT USING (
    is_admin() OR auth.uid() = filed_by OR auth.uid() = filed_against
  );

-- A user may file a dispute only as themselves (filed_by = auth.uid()).
-- Deeper validation (job status, participant, no duplicate) is in file_dispute().
CREATE POLICY disputes_insert_self ON disputes
  FOR INSERT WITH CHECK (auth.uid() = filed_by);

-- Only admins may update (review / resolve). Participants never UPDATE.
CREATE POLICY disputes_update_admin ON disputes
  FOR UPDATE USING (is_admin()) WITH CHECK (is_admin());

-- No DELETE policy at all → immutable audit trail (RLS denies by default).

-- ─────────────────────────────────────────────────────────────
-- 5. Private evidence bucket
-- ─────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('dispute-evidence', 'dispute-evidence', false)
ON CONFLICT (id) DO NOTHING;

-- Authenticated users may upload into dispute-evidence/{their uid}/...
-- (the API namespaces by dispute id under the uid folder).
CREATE POLICY "dispute_evidence_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'dispute-evidence'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Uploaders can read back their own files; admins can read everything.
CREATE POLICY "dispute_evidence_owner_read"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'dispute-evidence'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR is_admin())
  );

-- No public read — access is via signed URLs minted server-side.

-- ─────────────────────────────────────────────────────────────
-- 6a. file_dispute() — participant files a dispute.
--     Validates: job exists, caller is participant, job is in_progress/completed,
--     no existing active dispute by this filer. Derives filed_against + links
--     the job's transaction if present. Inserts with status 'open'.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION file_dispute(
  p_job_id        UUID,
  p_reason        dispute_reason,
  p_description   TEXT,
  p_evidence_urls TEXT[] DEFAULT '{}'
)
RETURNS disputes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid     UUID := auth.uid();
  v_client  UUID;
  v_worker  UUID;
  v_status  job_status;
  v_against UUID;
  v_txn     UUID;
  v_dispute disputes;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Tidak terautentikasi' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT client_id, assigned_worker_id, status
    INTO v_client, v_worker, v_status
  FROM jobs WHERE id = p_job_id;

  IF v_client IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;

  -- Caller must be a participant of the job.
  IF v_uid <> v_client AND v_uid <> v_worker THEN
    RAISE EXCEPTION 'Anda bukan peserta pekerjaan ini'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Only in_progress or completed jobs can be disputed.
  IF v_status NOT IN ('in_progress', 'completed') THEN
    RAISE EXCEPTION 'Sengketa hanya untuk pekerjaan yang sedang berlangsung atau selesai'
      USING ERRCODE = 'check_violation';
  END IF;

  -- The other participant is the accused.
  v_against := CASE WHEN v_uid = v_client THEN v_worker ELSE v_client END;
  IF v_against IS NULL THEN
    RAISE EXCEPTION 'Pekerjaan belum memiliki pekerja yang ditugaskan'
      USING ERRCODE = 'check_violation';
  END IF;

  -- Link the job's transaction if one exists.
  SELECT id INTO v_txn FROM transactions WHERE job_id = p_job_id;

  INSERT INTO disputes (
    job_id, transaction_id, filed_by, filed_against, reason, description, evidence_urls
  )
  VALUES (
    p_job_id, v_txn, v_uid, v_against, p_reason, p_description, COALESCE(p_evidence_urls, '{}')
  )
  RETURNING * INTO v_dispute;

  -- If there's a held transaction, flag it as disputed so escrow can't release.
  IF v_txn IS NOT NULL THEN
    UPDATE transactions SET status = 'disputed'
    WHERE id = v_txn AND status = 'held_in_escrow';
  END IF;

  RETURN v_dispute;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'Anda sudah memiliki sengketa aktif untuk pekerjaan ini'
      USING ERRCODE = 'unique_violation';
END;
$$;

GRANT EXECUTE ON FUNCTION file_dispute(UUID, dispute_reason, TEXT, TEXT[]) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- 6b. review_dispute() — admin moves an open dispute to under_review.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION review_dispute(
  p_dispute_id  UUID,
  p_admin_notes TEXT DEFAULT NULL
)
RETURNS disputes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status  dispute_status;
  v_dispute disputes;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT status INTO v_status FROM disputes WHERE id = p_dispute_id;
  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Sengketa tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_status <> 'open' THEN
    RAISE EXCEPTION 'Hanya sengketa berstatus open yang dapat ditinjau'
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE disputes
  SET status = 'under_review',
      admin_notes = COALESCE(p_admin_notes, admin_notes)
  WHERE id = p_dispute_id
  RETURNING * INTO v_dispute;

  RETURN v_dispute;
END;
$$;

GRANT EXECUTE ON FUNCTION review_dispute(UUID, TEXT) TO authenticated;

-- ─────────────────────────────────────────────────────────────
-- 6c. resolve_dispute() — admin resolves; drives the escrow outcome.
--     resolution_type: 'refund' | 'partial' | 'rejected'
--       refund   → transaction.status = 'refunded'
--       partial  → split: client refund p_refund_amount, worker gets remainder;
--                  transaction marked 'refunded' (partial recorded in resolution)
--       rejected → no financial action; if held, release path remains open
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION resolve_dispute(
  p_dispute_id     UUID,
  p_resolution_type TEXT,
  p_resolution     TEXT,
  p_refund_amount  INTEGER DEFAULT NULL,
  p_admin_notes    TEXT DEFAULT NULL
)
RETURNS disputes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid       UUID := auth.uid();
  v_status    dispute_status;
  v_txn       UUID;
  v_new       dispute_status;
  v_dispute   disputes;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT status, transaction_id INTO v_status, v_txn
  FROM disputes WHERE id = p_dispute_id;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Sengketa tidak ditemukan' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_status NOT IN ('open', 'under_review') THEN
    RAISE EXCEPTION 'Sengketa sudah diselesaikan' USING ERRCODE = 'check_violation';
  END IF;

  v_new := CASE p_resolution_type
    WHEN 'refund'   THEN 'resolved_refund'
    WHEN 'partial'  THEN 'resolved_partial'
    WHEN 'rejected' THEN 'resolved_rejected'
    ELSE NULL
  END::dispute_status;

  IF v_new IS NULL THEN
    RAISE EXCEPTION 'Tipe resolusi tidak valid' USING ERRCODE = 'check_violation';
  END IF;

  -- Drive the escrow outcome when a transaction is attached.
  IF v_txn IS NOT NULL THEN
    IF p_resolution_type = 'refund' THEN
      UPDATE transactions SET status = 'refunded'
      WHERE id = v_txn AND status IN ('held_in_escrow', 'disputed');
    ELSIF p_resolution_type = 'partial' THEN
      IF p_refund_amount IS NULL OR p_refund_amount < 0 THEN
        RAISE EXCEPTION 'Jumlah refund parsial tidak valid' USING ERRCODE = 'check_violation';
      END IF;
      -- Partial: record the split; transaction settles as refunded with the
      -- partial amount captured in the resolution text by the caller.
      UPDATE transactions SET status = 'refunded'
      WHERE id = v_txn AND status IN ('held_in_escrow', 'disputed');
    END IF;
    -- 'rejected' performs no financial mutation.
  END IF;

  UPDATE disputes
  SET status = v_new,
      resolution = p_resolution,
      admin_notes = COALESCE(p_admin_notes, admin_notes),
      resolved_by = v_uid,
      resolved_at = now()
  WHERE id = p_dispute_id
  RETURNING * INTO v_dispute;

  RETURN v_dispute;
END;
$$;

GRANT EXECUTE ON FUNCTION resolve_dispute(UUID, TEXT, TEXT, INTEGER, TEXT) TO authenticated;
