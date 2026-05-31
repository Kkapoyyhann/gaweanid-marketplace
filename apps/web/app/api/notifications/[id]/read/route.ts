import type { Notification } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** PUT /api/notifications/[id]/read — mark one notification read (T39). */
export async function PUT(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAuth();
    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .select('id, is_read')
      .maybeSingle<Pick<Notification, 'id' | 'is_read'>>();

    if (error) return fail(400, 'Gagal memperbarui notifikasi', error.message);
    if (!data) return fail(404, 'Notifikasi tidak ditemukan');

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
