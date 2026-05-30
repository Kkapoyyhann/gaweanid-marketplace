import { z } from 'zod';

import {
  SendMessageSchema,
  MessageListQuerySchema,
  type MessageResponse,
} from '@gaweanid/types';
import type { Conversation, Message } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const IdParamSchema = z.object({ id: z.string().uuid() });

interface RouteContext {
  params: Promise<{ id: string }>;
}

function toMessageResponse(m: Message): MessageResponse {
  return {
    id: m.id,
    conversation_id: m.conversation_id,
    sender_id: m.sender_id,
    content: m.content,
    message_type: m.message_type,
    is_read: m.is_read,
    created_at: m.created_at,
  };
}

/**
 * GET /api/chat/conversations/[id]/messages — messages for a conversation.
 *
 * Cursor pagination on created_at (back-scroll: returns messages strictly
 * older than `cursor`). RLS guarantees only participants can read; we still
 * return 403 explicitly when the conversation isn't visible to the caller so
 * the contract is unambiguous.
 */
export async function GET(req: Request, { params }: RouteContext) {
  try {
    await requireAuth();
    const { id } = IdParamSchema.parse(await params);
    const url = new URL(req.url);
    const { cursor, limit } = MessageListQuerySchema.parse(
      Object.fromEntries(url.searchParams),
    );

    const supabase = await getServerSupabase();

    // Participant check (RLS would also hide it, but be explicit → 403).
    const { data: conv, error: convError } = await supabase
      .from('conversations')
      .select('id')
      .eq('id', id)
      .maybeSingle<Pick<Conversation, 'id'>>();

    if (convError) return fail(400, 'Gagal memuat percakapan', convError.message);
    if (!conv) return fail(403, 'Anda tidak memiliki akses ke percakapan ini');

    let query = supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query.returns<Message[]>();
    if (error) return fail(400, 'Gagal memuat pesan', error.message);

    const rows = data ?? [];
    // Return chronological (oldest → newest) for rendering; cursor is the
    // oldest item so the client can fetch the previous page.
    const ordered = [...rows].reverse();
    const nextCursor = rows.length === limit ? rows[rows.length - 1]?.created_at ?? null : null;

    return ok({
      data: ordered.map(toMessageResponse),
      nextCursor,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/chat/conversations/[id]/messages — send a text message.
 *
 * RLS (messages_insert_participant) enforces: sender = caller, type = 'text',
 * caller is a participant, conversation is 'active'. We surface a friendly 403
 * when the insert is rejected.
 */
export async function POST(req: Request, { params }: RouteContext) {
  try {
    const user = await requireAuth();
    const { id } = IdParamSchema.parse(await params);
    const body = await readJson(req);
    const input = SendMessageSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: id,
        sender_id: user.id,
        content: input.content,
        message_type: 'text',
      } as never)
      .select('*')
      .single<Message>();

    if (error) {
      // RLS rejection (not a participant / conversation not active) → 403.
      if (error.code === '42501' || error.code === 'PGRST301') {
        return fail(403, 'Anda tidak dapat mengirim pesan ke percakapan ini');
      }
      return fail(400, 'Gagal mengirim pesan', error.message);
    }
    if (!data) return fail(500, 'Pesan tidak terbaca setelah disimpan');

    return ok(toMessageResponse(data), 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
