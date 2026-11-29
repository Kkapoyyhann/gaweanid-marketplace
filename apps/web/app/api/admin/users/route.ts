import { AdminUserListQuerySchema, type PaginatedResponse } from '@gaweanid/types';
import type { Profile } from '@gaweanid/db';

import { requireAdminApi } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

/**
 * GET /api/admin/users — Paginated user list (T23). Admin only.
 * Filters: search (name/phone), role. Sort: created_at (desc/asc) or name.
 */
export async function GET(req: Request) {
  try {
    await requireAdminApi(await getServerSupabase());

    const url = new URL(req.url);
    const q = AdminUserListQuerySchema.parse(Object.fromEntries(url.searchParams));

    const admin = getAdminSupabase();
    let query = admin.from('profiles').select('*', { count: 'exact' });

    if (q.search) {
      query = query.or(`full_name.ilike.%${q.search}%,phone.ilike.%${q.search}%`);
    }
    if (q.role) {
      query = query.eq('role', q.role);
    }

    if (q.sort === 'name') {
      query = query.order('full_name', { ascending: true });
    } else if (q.sort === 'created_at_asc') {
      query = query.order('created_at', { ascending: true });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const from = (q.page - 1) * q.limit;
    query = query.range(from, from + q.limit - 1);

    const { data, count, error } = await query;
    if (error) {
      return toErrorResponse(error);
    }

    const total = count ?? 0;
    const body: PaginatedResponse<Profile> = {
      data: (data ?? []) as Profile[],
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
