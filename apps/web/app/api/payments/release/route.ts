import { ReleasePaymentSchema } from '@gaweanid/types';
import { releaseEscrowToWorker } from '@gaweanid/db/escrow';
import type { Transaction } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

/**
 * POST /api/payments/release — Release escrow to the worker (T27).
 * Allowed for the job's client (confirming completion) or an admin.
 * The job must be completed/reviewed (enforced in releaseEscrowToWorker).
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const { transaction_id } = ReleasePaymentSchema.parse(body);

    const supabase = await getServerSupabase();

    // Authorize: caller must be the transaction's client or an admin.
    const { data: txn } = await supabase
      .from('transactions')
      .select('client_id')
      .eq('id', transaction_id)
      .maybeSingle<Pick<Transaction, 'client_id'>>();

    if (!txn) return fail(404, 'Transaksi tidak ditemukan');

    const { data: me } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle<{ role: string }>();
    const isAdmin = me?.role === 'ADMIN';

    if (txn.client_id !== user.id && !isAdmin) {
      return fail(403, 'Hanya klien atau admin yang dapat melepaskan pembayaran');
    }

    // Use the service-role client for the state change + disbursement.
    const released = await releaseEscrowToWorker(getAdminSupabase(), transaction_id);

    return ok({
      transaction_id: released.id,
      status: released.status,
      released_at: released.released_at,
      worker_payout: released.worker_payout,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
