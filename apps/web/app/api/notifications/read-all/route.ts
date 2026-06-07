import { requireAuth } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * PUT /api/notifications/read-all — Mark all unread notifications as read.
 */
export async function PUT() {
  try {
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    return ok({ updated: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
