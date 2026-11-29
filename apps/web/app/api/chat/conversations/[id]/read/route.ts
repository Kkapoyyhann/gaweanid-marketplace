import { z } from 'zod';

import { MarkReadSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { ok, readJson, toErrorResponse } from '@/lib/api/response';
import { failFromPgError } from '@/lib/api/pg-error';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const IdParamSchema = z.object({ id: z.string().uuid() });

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/chat/conversations/[id]/read — mark messages from the OTHER
 * participant as read, up to an optional timestamp (defaults to now).
 *
 * Delegates to mark_conversation_read() which enforces participant access and
 * never marks the caller's own messages.
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    await requireAuth();
    const { id } = IdParamSchema.parse(await params);
    const body = await readJson(req);
    const { up_to } = MarkReadSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('mark_conversation_read', {
      p_conversation_id: id,
      p_up_to: up_to ?? new Date().toISOString(),
    });

    if (error) return failFromPgError(error, 'Gagal menandai pesan dibaca');

    return ok({ conversation_id: id, marked_read: data ?? 0 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
