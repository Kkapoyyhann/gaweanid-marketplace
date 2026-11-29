/**
 * Escrow business logic (T27). Pure functions over a Supabase client so both
 * API routes (cookie client) and system/cron flows (service role) can call them.
 *
 * Status lifecycle: pending_payment → held_in_escrow → released
 *                   (refunded / disputed are dispute outcomes — Phase 2 T32)
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database, Transaction } from './index';
import { XenditClient } from './xendit';

type Supa = SupabaseClient<Database>;

const FEE_PERCENT = Number(process.env.PLATFORM_FEE_PERCENT ?? 10);

/**
 * Create (or refresh) a pending escrow transaction for a job and a Xendit
 * invoice. The DB function create_escrow_transaction enforces that the caller
 * is the job's client and computes fee/payout with integer math.
 */
export async function createEscrowPayment(
  supabase: Supa,
  jobId: string,
  amount: number,
  payerEmail?: string,
  paymentMethod?: Database['public']['Tables']['transactions']['Row']['payment_method']
): Promise<{ transaction: Transaction; paymentUrl: string }> {
  const { data: txn, error } = await supabase.rpc('create_escrow_transaction', {
    p_job_id: jobId,
    p_amount: amount,
    p_fee_percent: FEE_PERCENT,
  });
  if (error || !txn) {
    throw new Error(error?.message ?? 'Gagal membuat transaksi');
  }

  const invoice = await XenditClient.createInvoice({
    externalId: txn.id,
    amount: txn.amount,
    payerEmail,
    description: `Pembayaran pekerjaan GaweanID (${jobId})`,
  });

  // Persist the invoice id so the webhook can match it back.
  const { error: updErr } = await supabase
    .from('transactions')
    .update({ xendit_invoice_id: invoice.id, payment_method: paymentMethod ?? null })
    .eq('id', txn.id);
  if (updErr) throw new Error(updErr.message);

  return {
    transaction: { ...txn, xendit_invoice_id: invoice.id, payment_method: paymentMethod ?? null },
    paymentUrl: invoice.invoice_url,
  };
}

/**
 * Mark a transaction as held_in_escrow on a successful payment.
 * Idempotent: a transaction already past pending_payment is left unchanged.
 */
export async function handlePaymentSuccess(
  supabase: Supa,
  xenditInvoiceId: string,
  paymentId?: string,
  paymentMethod?: Database['public']['Tables']['transactions']['Row']['payment_method']
): Promise<Transaction | null> {
  const { data: txn } = await supabase
    .from('transactions')
    .select('*')
    .eq('xendit_invoice_id', xenditInvoiceId)
    .maybeSingle<Transaction>();

  if (!txn) return null;
  if (txn.status !== 'pending_payment') return txn; // idempotent

  const { data: updated, error } = await supabase
    .from('transactions')
    .update({
      status: 'held_in_escrow',
      paid_at: new Date().toISOString(),
      xendit_payment_id: paymentId ?? null,
      payment_method: paymentMethod ?? null,
    })
    .eq('id', txn.id)
    .select('*')
    .single<Transaction>();

  if (error) throw new Error(error.message);
  return updated;
}

/** Mark a failed payment back to pending_payment (allow retry). */
export async function handlePaymentFailure(
  supabase: Supa,
  xenditInvoiceId: string
): Promise<void> {
  await supabase
    .from('transactions')
    .update({ status: 'pending_payment' })
    .eq('xendit_invoice_id', xenditInvoiceId)
    .eq('status', 'pending_payment');
}

/**
 * Release escrow to the worker: create a Xendit disbursement, then mark the
 * transaction released. Only valid from held_in_escrow.
 */
export async function releaseEscrowToWorker(
  supabase: Supa,
  transactionId: string,
  payout?: { bankCode: string; accountHolderName: string; accountNumber: string }
): Promise<Transaction> {
  const { data: txn } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', transactionId)
    .maybeSingle<Transaction>();

  if (!txn) throw new Error('Transaksi tidak ditemukan');
  if (txn.status !== 'held_in_escrow') {
    throw new Error('Hanya dana yang ditahan (held_in_escrow) yang dapat dilepaskan');
  }

  // Job must be completed (or reviewed) before release.
  const { data: job } = await supabase
    .from('jobs')
    .select('status')
    .eq('id', txn.job_id)
    .maybeSingle<{ status: string }>();
  if (!job || !['completed', 'reviewed'].includes(job.status)) {
    throw new Error('Pekerjaan belum selesai — escrow tidak dapat dilepaskan');
  }

  if (payout) {
    await XenditClient.createDisbursement({
      externalId: `payout-${txn.id}`,
      amount: txn.worker_payout,
      bankCode: payout.bankCode,
      accountHolderName: payout.accountHolderName,
      accountNumber: payout.accountNumber,
    });
  }

  const { data: updated, error } = await supabase
    .from('transactions')
    .update({ status: 'released', released_at: new Date().toISOString() })
    .eq('id', transactionId)
    .select('*')
    .single<Transaction>();

  if (error) throw new Error(error.message);
  return updated;
}

/** Refund a held transaction back to the client (dispute resolution, T32). */
export async function refundToClient(supabase: Supa, transactionId: string): Promise<Transaction> {
  const { data: txn } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', transactionId)
    .maybeSingle<Transaction>();

  if (!txn) throw new Error('Transaksi tidak ditemukan');
  if (!['held_in_escrow', 'disputed'].includes(txn.status)) {
    throw new Error('Hanya dana yang ditahan yang dapat dikembalikan');
  }

  const { data: updated, error } = await supabase
    .from('transactions')
    .update({ status: 'refunded' })
    .eq('id', transactionId)
    .select('*')
    .single<Transaction>();

  if (error) throw new Error(error.message);
  return updated;
}

/** Find the escrow transaction for a job, if any (T32 dispute linking). */
export async function getTransactionByJobId(
  supabase: Supa,
  jobId: string
): Promise<Transaction | null> {
  const { data } = await supabase
    .from('transactions')
    .select('*')
    .eq('job_id', jobId)
    .maybeSingle<Transaction>();
  return data ?? null;
}

/**
 * Partial refund (dispute resolution, T32): return `refundAmount` (IDR) to the
 * client and leave the remainder for the worker. The transaction settles as
 * 'refunded'; the split is recorded by the caller in the dispute resolution
 * text. `refundAmount` must be between 0 and the transaction amount.
 *
 * Real money movement (Xendit partial refund + reduced disbursement) is wired
 * when the live payment provider is connected; here we validate + settle status.
 */
export async function partialRefund(
  supabase: Supa,
  transactionId: string,
  refundAmount: number
): Promise<Transaction> {
  const { data: txn } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', transactionId)
    .maybeSingle<Transaction>();

  if (!txn) throw new Error('Transaksi tidak ditemukan');
  if (!['held_in_escrow', 'disputed'].includes(txn.status)) {
    throw new Error('Hanya dana yang ditahan yang dapat dikembalikan sebagian');
  }
  if (!Number.isInteger(refundAmount) || refundAmount < 0 || refundAmount > txn.amount) {
    throw new Error('Jumlah refund parsial tidak valid');
  }

  const { data: updated, error } = await supabase
    .from('transactions')
    .update({ status: 'refunded' })
    .eq('id', transactionId)
    .select('*')
    .single<Transaction>();

  if (error) throw new Error(error.message);
  return updated;
}

/**
 * Find transactions eligible for 48h auto-release: held_in_escrow where the
 * job has been completed for > 48 hours. Returns the transaction ids.
 */
export async function findAutoReleasable(supabase: Supa): Promise<string[]> {
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const { data } = await supabase
    .from('transactions')
    .select('id, job_id, status, jobs!inner(status, updated_at)')
    .eq('status', 'held_in_escrow')
    .eq('jobs.status', 'completed')
    .lte('jobs.updated_at', cutoff);

  return (data ?? []).map((t) => (t as { id: string }).id);
}
