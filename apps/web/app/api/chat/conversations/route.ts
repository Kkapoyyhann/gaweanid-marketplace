import {
  CreateConversationSchema,
  ConversationListQuerySchema,
  type ConversationListItem,
  type ConversationResponse,
} from '@gaweanid/types';
import type { Conversation } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { failFromPgError } from '@/lib/api/pg-error';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/chat/conversations — open (or reuse) a job's conversation.
 *
 * Body: { job_id }. The get_or_create_conversation() RPC enforces that the
 * caller is a participant and the job is 'assigned' or 'in_progress'
 * (never 'open'/'matching'), and is idempotent (one conversation per job).
 */
export async function POST(req: Request) {
  try {
    await requireAuth();
    const body = await readJson(req);
    const { job_id } = CreateConversationSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('get_or_create_conversation', {
      p_job_id: job_id,
    });

    if (error) return failFromPgError(error, 'Gagal membuat percakapan');
    if (!data) return fail(500, 'Percakapan tidak terbaca setelah dibuat');

    const conv = data as Conversation;
    const payload: ConversationResponse = {
      id: conv.id,
      job_id: conv.job_id,
      client_id: conv.client_id,
      worker_id: conv.worker_id,
      status: conv.status,
      created_at: conv.created_at,
      updated_at: conv.updated_at,
    };

    return ok(payload, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * GET /api/chat/conversations — list the caller's conversations with last
 * message preview + unread count, newest activity first. Offset paginated.
 *
 * RLS restricts the base rows to conversations the caller participates in, so
 * no explicit user filter is needed for correctness.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const { limit, offset } = ConversationListQuerySchema.parse(
      Object.fromEntries(url.searchParams),
    );

    const supabase = await getServerSupabase();

    const { data: convRows, error } = await supabase
      .from('conversations')
      .select('*')
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1)
      .returns<Conversation[]>();

    if (error) return fail(400, 'Gagal memuat percakapan', error.message);

    const conversations = convRows ?? [];
    if (conversations.length === 0) {
      return ok({ data: [] as ConversationListItem[], limit, offset });
    }

    const convIds = conversations.map((c) => c.id);
    const jobIds = Array.from(new Set(conversations.map((c) => c.job_id)));
    const counterpartIds = Array.from(
      new Set(
        conversations.map((c) => (c.client_id === user.id ? c.worker_id : c.client_id)),
      ),
    );

    // Fetch the supporting data in parallel.
    const [messagesResult, jobsResult, profilesResult] = await Promise.all([
      supabase
        .from('messages')
        .select('*')
        .in('conversation_id', convIds)
        .order('created_at', { ascending: false })
        .returns<
          {
            id: string;
            conversation_id: string;
            sender_id: string | null;
            content: string;
            is_read: boolean;
            created_at: string;
          }[]
        >(),
      supabase
        .from('jobs')
        .select('id, title')
        .in('id', jobIds)
        .returns<{ id: string; title: string }[]>(),
      supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', counterpartIds)
        .returns<{ id: string; full_name: string; avatar_url: string | null }[]>(),
    ]);

    if (messagesResult.error) return fail(400, 'Gagal memuat pesan', messagesResult.error.message);
    if (jobsResult.error) return fail(400, 'Gagal memuat pekerjaan', jobsResult.error.message);
    if (profilesResult.error)
      return fail(400, 'Gagal memuat profil', profilesResult.error.message);

    const messages = messagesResult.data ?? [];
    const jobMap = new Map((jobsResult.data ?? []).map((j) => [j.id, j.title]));
    const profileMap = new Map((profilesResult.data ?? []).map((p) => [p.id, p]));

    // Last message + unread count per conversation (messages are newest-first).
    const lastByConv = new Map<string, (typeof messages)[number]>();
    const unreadByConv = new Map<string, number>();
    for (const m of messages) {
      if (!lastByConv.has(m.conversation_id)) lastByConv.set(m.conversation_id, m);
      if (!m.is_read && m.sender_id !== user.id) {
        unreadByConv.set(m.conversation_id, (unreadByConv.get(m.conversation_id) ?? 0) + 1);
      }
    }

    const data: ConversationListItem[] = conversations.map((c) => {
      const counterpartId = c.client_id === user.id ? c.worker_id : c.client_id;
      const cp = profileMap.get(counterpartId);
      const last = lastByConv.get(c.id);
      return {
        id: c.id,
        job_id: c.job_id,
        client_id: c.client_id,
        worker_id: c.worker_id,
        status: c.status,
        created_at: c.created_at,
        updated_at: c.updated_at,
        job_title: jobMap.get(c.job_id) ?? null,
        counterpart_id: counterpartId,
        counterpart_name: cp?.full_name ?? null,
        counterpart_avatar_url: cp?.avatar_url ?? null,
        last_message: last?.content ?? null,
        last_message_at: last?.created_at ?? null,
        unread_count: unreadByConv.get(c.id) ?? 0,
      };
    });

    return ok({ data, limit, offset });
  } catch (err) {
    return toErrorResponse(err);
  }
}
