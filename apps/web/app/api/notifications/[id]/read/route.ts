import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * PUT /api/notifications/[id]/read — Mark a single notification as read.
 * Scoped to the current user (cannot mark others' notifications).
 */
export async function PUT(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = await getServerSupabase();

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) return fail(400, 'Gagal menandai notifikasi sebagai dibaca', error.message);

    return ok({ updated: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
