-- ============================================================================
-- GaweanID — T27 Escrow Payment System (Xendit)
--   1. Enums: transaction_status, payment_method
--   2. Tables: transactions (1 per job), payment_methods (saved, masked)
--   3. Indexes + RLS (client/worker see own; admin all)
--   4. Helper RPCs called by the escrow module (service-role / system flows)
--
-- Money is IDR integers (no decimals). Platform fee = floor(amount * 10%).
-- Real money NEVER in dev — Xendit TEST keys only.
-- ============================================================================

-- ─────────────────────────────────────────────────────────────
-- 1. Enums
-- ─────────────────────────────────────────────────────────────
CREATE TYPE transaction_status AS ENUM (
  'pending_payment',
  'paid',
  'held_in_escrow',
  'released',
  'refunded',
  'disputed'
);

CREATE TYPE payment_method AS ENUM ('bank_transfer', 'ewallet', 'qris');

-- ─────────────────────────────────────────────────────────────
-- 2. Tables
-- ─────────────────────────────────────────────────────────────
CREATE TABLE transactions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id            UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  client_id         UUID NOT NULL REFERENCES profiles(id),
  worker_id         UUID NOT NULL REFERENCES profiles(id),
  amount            INTEGER NOT NULL CHECK (amount >= 0),       -- IDR
  platform_fee      INTEGER NOT NULL DEFAULT 0 CHECK (platform_fee >= 0),
  worker_payout     INTEGER NOT NULL DEFAULT 0 CHECK (worker_payout >= 0),
  status            transaction_status NOT NULL DEFAULT 'pending_payment',
  payment_method    payment_method,
  xendit_invoice_id TEXT,
  xendit_payment_id TEXT,
  paid_at           TIMESTAMPTZ,
  released_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id)
);

COMMENT ON TABLE transactions IS 'T27: one escrow transaction per job (IDR integers).';

CREATE TABLE payment_methods (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type                  payment_method NOT NULL,
  provider              TEXT NOT NULL,
  account_number_masked TEXT NOT NULL,  -- masked only — never store full numbers
  is_default            BOOLEAN NOT NULL DEFAULT false,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE payment_methods IS 'T27: saved payment methods (masked account numbers only).';

-- ─────────────────────────────────────────────────────────────
-- 3. Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX idx_transactions_job ON transactions(job_id);
CREATE INDEX idx_transactions_client ON transactions(client_id);
CREATE INDEX idx_transactions_worker ON transactions(worker_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_invoice ON transactions(xendit_invoice_id);
CREATE INDEX idx_payment_methods_user ON payment_methods(user_id);

CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 4. RLS
-- ─────────────────────────────────────────────────────────────
ALTER TABLE transactions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;

-- Participants (client or worker) and admins can read a transaction.
-- Inserts/updates go through SECURITY DEFINER RPCs / service role only — no
-- direct client write policy, so balances can't be tampered with from the app.
CREATE POLICY transactions_select_participant ON transactions
  FOR SELECT USING (
    is_admin() OR auth.uid() = client_id OR auth.uid() = worker_id
  );

CREATE POLICY payment_methods_owner ON payment_methods
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- 5a. create_escrow_transaction() — client initiates payment for an assigned
--     job. Computes fee/payout (integer math), inserts a pending transaction.
--     Caller must be the job's client; job must be assigned/in_progress.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION create_escrow_transaction(
  p_job_id      UUID,
  p_amount      INTEGER,
  p_fee_percent INTEGER DEFAULT 10
)
RETURNS transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid    UUID := auth.uid();
  v_client UUID;
  v_worker UUID;
  v_status job_status;
  v_fee    INTEGER;
  v_txn    transactions;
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
  IF v_uid <> v_client THEN
    RAISE EXCEPTION 'Hanya klien yang dapat memulai pembayaran'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_worker IS NULL OR v_status NOT IN ('assigned', 'in_progress') THEN
    RAISE EXCEPTION 'Pembayaran hanya untuk pekerjaan yang sudah ditugaskan'
      USING ERRCODE = 'check_violation';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Jumlah pembayaran tidak valid' USING ERRCODE = 'check_violation';
  END IF;

  v_fee := (p_amount * p_fee_percent) / 100;  -- integer floor

  INSERT INTO transactions (job_id, client_id, worker_id, amount, platform_fee, worker_payout)
  VALUES (p_job_id, v_client, v_worker, p_amount, v_fee, p_amount - v_fee)
  ON CONFLICT (job_id) DO UPDATE
    SET amount = EXCLUDED.amount,
        platform_fee = EXCLUDED.platform_fee,
        worker_payout = EXCLUDED.worker_payout,
        status = 'pending_payment'
  RETURNING * INTO v_txn;

  RETURN v_txn;
END;
$$;

COMMENT ON FUNCTION create_escrow_transaction IS 'T27: create/refresh a pending escrow transaction for a job.';

GRANT EXECUTE ON FUNCTION create_escrow_transaction(UUID, INTEGER, INTEGER) TO authenticated;
