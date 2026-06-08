import { CreatePaymentSchema } from '@gaweanid/types';
import { createEscrowPayment } from '@gaweanid/db/escrow';

import { requireRole } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * POST /api/payments/create — Client initiates escrow payment for an assigned
 * job (T27). Body: { job_id, amount? }. Creates a Xendit invoice and a pending
 * transaction; returns the payment URL.
 */
export async function POST(req: Request) {
  try {
    const user = await requireRole('CLIENT');
    const body = await readJson(req);
    const input = CreatePaymentSchema.parse(body);

    const supabase = await getServerSupabase();

    // Resolve amount: explicit input, else the job's budget_max.
    let amount = input.amount;
    if (amount == null) {
      const { data: job } = await supabase
        .from('jobs')
        .select('budget_max')
        .eq('id', input.job_id)
        .maybeSingle<{ budget_max: number | null }>();
      amount = job?.budget_max ?? undefined;
    }
    if (!amount || amount <= 0) {
      return fail(400, 'Jumlah pembayaran tidak valid — tentukan anggaran pekerjaan');
    }

    const { transaction, paymentUrl } = await createEscrowPayment(
      supabase,
      input.job_id,
      amount,
      user.email ?? undefined,
      input.payment_method
    );

    return ok(
      {
        transaction_id: transaction.id,
        payment_url: paymentUrl,
        status: transaction.status,
        amount: transaction.amount,
        platform_fee: transaction.platform_fee,
        worker_payout: transaction.worker_payout,
      },
      201
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
