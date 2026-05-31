import { PushSubscribeSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * POST /api/push/subscribe — Store a Web Push subscription for the user (T39).
 * Body: the browser PushManager subscription { endpoint, keys: { p256dh, auth } }.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const sub = PushSubscribeSchema.parse(body);

    const supabase = await getServerSupabase();
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: user.id,
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
      },
      { onConflict: 'user_id,endpoint' }
    );

    if (error) return fail(400, 'Gagal menyimpan langganan push', error.message);

    return ok({ subscribed: true }, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
