import { requireAuth } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/notifications/count — Get the count of unread notifications.
 * Lightweight endpoint suitable for polling from the navbar/header.
 */
export async function GET() {
  try {
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    return ok({ unread_count: count ?? 0 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
