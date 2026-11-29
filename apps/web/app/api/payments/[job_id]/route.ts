import type { Transaction } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ job_id: string }>;
}

/**
 * GET /api/payments/[job_id] — Payment status for a job (T27).
 * RLS restricts visibility to the transaction's participants + admins.
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { job_id } = await params;
    await requireAuth();
    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('transactions')
      .select(
        'id, job_id, client_id, worker_id, amount, platform_fee, worker_payout, status, payment_method, paid_at, released_at, created_at'
      )
      .eq('job_id', job_id)
      .maybeSingle<Transaction>();

    if (error) return fail(400, 'Gagal memuat transaksi', error.message);
    if (!data) return fail(404, 'Transaksi tidak ditemukan');

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
