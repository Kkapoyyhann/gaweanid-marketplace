import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/** GET /api/notifications/count — unread count for the badge (T39). */
export async function GET() {
  try {
    await requireAuth();
    const supabase = await getServerSupabase();

    const { count, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false);

    if (error) return fail(400, 'Gagal memuat jumlah notifikasi', error.message);

    return ok({ count: count ?? 0 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
