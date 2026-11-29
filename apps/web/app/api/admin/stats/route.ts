import type { AdminStatsResponse } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/admin/stats — Dashboard aggregate counts (T23). Admin only.
 * Uses the admin_stats() SQL function (itself guarded by is_admin()).
 */
export async function GET() {
  try {
    const supabase = await getServerSupabase();
    await requireAdminApi(supabase);

    const { data, error } = await supabase.rpc('admin_stats');
    if (error) return fail(400, 'Gagal memuat statistik', error.message);

    return ok(data as unknown as AdminStatsResponse);
  } catch (err) {
    return toErrorResponse(err);
  }
}
