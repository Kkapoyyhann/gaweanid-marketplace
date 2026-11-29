import { PaymentHistoryQuerySchema, type PaginatedResponse } from '@gaweanid/types';
import type { Transaction } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/payments/history — Current user's transactions (T27).
 * RLS scopes rows to the caller (client or worker). Paginated, newest first.
 */
export async function GET(req: Request) {
  try {
    await requireAuth();
    const url = new URL(req.url);
    const q = PaymentHistoryQuerySchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();
    let query = supabase.from('transactions').select('*', { count: 'exact' });

    if (q.status) {
      query = query.eq('status', q.status);
    }

    query = query.order('created_at', { ascending: false });
    const from = (q.page - 1) * q.limit;
    query = query.range(from, from + q.limit - 1);

    const { data, count, error } = await query.returns<Transaction[]>();
    if (error) return toErrorResponse(error);

    const total = count ?? 0;
    const body: PaginatedResponse<Transaction> = {
      data: data ?? [],
      meta: {
        total,
        page: q.page,
        limit: q.limit,
        totalPages: Math.max(1, Math.ceil(total / q.limit)),
      },
    };
    return ok(body);
  } catch (err) {
    return toErrorResponse(err);
  }
}
