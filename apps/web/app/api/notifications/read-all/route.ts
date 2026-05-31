import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/** PUT /api/notifications/read-all — mark all of the user's notifications read (T39). */
export async function PUT() {
  try {
    await requireAuth();
    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('mark_all_notifications_read');
    if (error) return fail(400, 'Gagal memperbarui notifikasi', error.message);

    return ok({ updated: data ?? 0 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
