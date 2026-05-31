import { NotificationFilterSchema, type NotificationResponse } from '@gaweanid/types';
import type { Notification } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/notifications — List the current user's notifications (T39).
 * Query: ?unread_only=true&limit=20&offset=0. Newest first. RLS scopes to user.
 */
export async function GET(req: Request) {
  try {
    await requireAuth();
    const url = new URL(req.url);
    const q = NotificationFilterSchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();
    let query = supabase
      .from('notifications')
      .select('id, type, title, body, data, is_read, created_at')
      .order('created_at', { ascending: false })
      .range(q.offset, q.offset + q.limit - 1);

    if (q.unread_only) query = query.eq('is_read', false);

    const { data, error } = await query.returns<NotificationResponse[]>();
    if (error) return fail(400, 'Gagal memuat notifikasi', error.message);

    return ok({ data: (data ?? []) as NotificationResponse[] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
