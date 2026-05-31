import { AdminJobListQuerySchema, type PaginatedResponse } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

/**
 * GET /api/admin/jobs — Paginated job list (T23). Admin only.
 * Filters: search (title/description), status, category. Reads from the
 * jobs_with_coords view to include decoded location + category/client info.
 */
export async function GET(req: Request) {
  try {
    await requireAdminApi(await getServerSupabase());

    const url = new URL(req.url);
    const q = AdminJobListQuerySchema.parse(Object.fromEntries(url.searchParams));

    const admin = getAdminSupabase();
    let query = admin.from('jobs_with_coords').select('*', { count: 'exact' });

    if (q.search) {
      query = query.or(`title.ilike.%${q.search}%,description.ilike.%${q.search}%`);
    }
    if (q.status) {
      query = query.eq('status', q.status);
    }
    if (q.category) {
      query = query.eq('category_id', q.category);
    }

    query = query.order('created_at', { ascending: q.sort === 'created_at_asc' });

    const from = (q.page - 1) * q.limit;
    query = query.range(from, from + q.limit - 1);

    const { data, count, error } = await query;
    if (error) return toErrorResponse(error);

    const total = count ?? 0;
    const body: PaginatedResponse<Record<string, unknown>> = {
      data: (data ?? []) as Record<string, unknown>[],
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
