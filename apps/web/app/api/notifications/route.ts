import { NotificationFilterSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/notifications — List notifications for the current user.
 * Supports unread_only filter and pagination.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const { unread_only, limit, offset } = NotificationFilterSchema.parse(
      Object.fromEntries(url.searchParams),
    );

    const supabase = await getServerSupabase();

    let q = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (unread_only) {
      q = q.eq('is_read', false);
    }

    const { data, error } = await q;
    if (error) return fail(400, 'Gagal memuat notifikasi', error.message);

    return ok({ data: data ?? [], limit, offset });
  } catch (err) {
    return toErrorResponse(err);
  }
}
