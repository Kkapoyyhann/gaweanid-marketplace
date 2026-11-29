import { VerificationQueueQuerySchema, type PaginatedResponse } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

/**
 * GET /api/verification/queue — Admin verification queue (T28). Admin only.
 * Defaults to pending, sorted FIFO (submitted_at ASC). Returns worker name +
 * masked KTP only (no image URLs here — those come from the detail endpoint).
 */
export async function GET(req: Request) {
  try {
    await requireAdminApi(await getServerSupabase());

    const url = new URL(req.url);
    const q = VerificationQueueQuerySchema.parse(Object.fromEntries(url.searchParams));

    const admin = getAdminSupabase();
    let query = admin
      .from('worker_verifications')
      .select(
        'id, worker_id, ktp_number_masked, full_name_ktp, status, rejection_reason, submitted_at, reviewed_at',
        { count: 'exact' },
      );

    // Default to the pending queue when no status filter is given.
    query = query.eq('status', q.status ?? 'pending');
    query = query.order('submitted_at', { ascending: true });

    const from = (q.page - 1) * q.limit;
    query = query.range(from, from + q.limit - 1);

    const { data, count, error } = await query;
    if (error) return toErrorResponse(error);

    const rows = data ?? [];

    // Attach worker display names (separate lookup; avoids embedded-join typing).
    const workerIds = [...new Set(rows.map((r) => r.worker_id))];
    const nameById = new Map<string, string>();
    if (workerIds.length > 0) {
      const { data: profiles } = await admin
        .from('profiles')
        .select('id, full_name')
        .in('id', workerIds);
      for (const p of profiles ?? []) nameById.set(p.id, p.full_name);
    }

    const enriched = rows.map((r) => ({ ...r, worker_name: nameById.get(r.worker_id) ?? '' }));

    const total = count ?? 0;
    const body: PaginatedResponse<(typeof enriched)[number]> = {
      data: enriched,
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
