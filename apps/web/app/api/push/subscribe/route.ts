import { PushSubscribeSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/push/subscribe — Register or update a Web Push subscription.
 * Uses upsert on `endpoint` (unique) to handle re-subscriptions gracefully.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const input = PushSubscribeSchema.parse(body);

    const supabase = await getServerSupabase();

    await supabase.from('push_subscriptions').upsert(
      { user_id: user.id, ...input },
      { onConflict: 'endpoint' },
    );

    return ok({ subscribed: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
