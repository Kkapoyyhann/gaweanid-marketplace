import { WebhookPayloadSchema } from '@gaweanid/types';
import { verifyWebhookToken } from '@gaweanid/db/xendit';
import { handlePaymentSuccess, handlePaymentFailure } from '@gaweanid/db/escrow';

import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getAdminSupabase } from '@/lib/supabase/admin';

/**
 * POST /api/payments/webhook — Xendit invoice callback (T27).
 *
 * Security: verify the x-callback-token header BEFORE any state mutation.
 * Invalid/missing token → 401 with no DB change. Uses the service-role client
 * because the caller is Xendit (no user session) and RLS would otherwise block.
 */
export async function POST(req: Request) {
  try {
    const token = req.headers.get('x-callback-token');
    if (!verifyWebhookToken(token)) {
      return fail(401, 'Invalid webhook token');
    }

    const body = await readJson(req);
    const payload = WebhookPayloadSchema.parse(body);

    const supabase = getAdminSupabase();
    const status = payload.status.toUpperCase();

    if (status === 'PAID' || status === 'SETTLED') {
      const txn = await handlePaymentSuccess(
        supabase,
        payload.id,
        payload.payment_id,
        normalizeMethod(payload.payment_method)
      );
      if (!txn) return fail(404, 'Transaksi tidak ditemukan');
      return ok({ received: true, status: txn.status });
    }

    if (status === 'EXPIRED' || status === 'FAILED') {
      await handlePaymentFailure(supabase, payload.id);
      return ok({ received: true, status: 'pending_payment' });
    }

    // Unknown/intermediate status — acknowledge without mutation.
    return ok({ received: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** Map Xendit channel hints to our payment_method enum. */
function normalizeMethod(
  raw?: string
): 'bank_transfer' | 'ewallet' | 'qris' | null {
  if (!raw) return null;
  const v = raw.toUpperCase();
  if (v.includes('QR')) return 'qris';
  if (['OVO', 'DANA', 'SHOPEEPAY', 'LINKAJA', 'GOPAY', 'EWALLET'].some((m) => v.includes(m))) {
    return 'ewallet';
  }
  if (['BCA', 'BNI', 'BRI', 'MANDIRI', 'PERMATA', 'BANK'].some((m) => v.includes(m))) {
    return 'bank_transfer';
  }
  return null;
}
