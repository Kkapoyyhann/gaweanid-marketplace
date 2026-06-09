import Link from 'next/link';
import { redirect } from 'next/navigation';

import { cn, ConversationCard } from '@gaweanid/ui';
import type { ConversationListItem } from '@gaweanid/types';

import { getProfile, requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface SearchParams {
  filter?: string;
}

interface ConversationRpcClient {
  rpc(
    fn: 'get_conversations_for_user',
    args: { p_user_id: string }
  ): Promise<{ data: ConversationListItem[] | null; error: unknown }>;
}

export default async function ChatListPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAuth();
  const profile = await getProfile();

  if (!profile) {
    redirect('/masuk');
  }

  const sp = await searchParams;
  const filter = sp.filter === 'unread' ? 'unread' : 'all';

  const supabase = await getServerSupabase();

  // Try RPC first, fall back to manual query
  let conversations: ConversationListItem[] = [];

  const rpcResult = await (supabase as unknown as ConversationRpcClient).rpc('get_conversations_for_user', {
    p_user_id: profile.id,
  });
  const rpcData = rpcResult?.data as ConversationListItem[] | null;
  const rpcError = rpcResult?.error;

  if (!rpcError && rpcData) {
    conversations = rpcData;
  } else {
    // Fallback: manual enriched query
    const { data: convRows } = await supabase
      .from('conversations')
      .select('*')
      .or(`client_id.eq.${profile.id},worker_id.eq.${profile.id}`)
      .order('updated_at', { ascending: false });

    const convList = convRows ?? [];

    if (convList.length > 0) {
      const convIds = convList.map((c) => c.id);
      const jobIds = Array.from(new Set(convList.map((c) => c.job_id)));
      const counterpartIds = Array.from(
        new Set(
          convList.map((c) =>
            c.client_id === profile.id ? c.worker_id : c.client_id
          )
        )
      );

      const [messagesResult, jobsResult, profilesResult] = await Promise.all([
        supabase
          .from('messages')
          .select('id, conversation_id, sender_id, content, is_read, created_at')
          .in('conversation_id', convIds)
          .order('created_at', { ascending: false }),
        supabase
          .from('jobs')
          .select('id, title')
          .in('id', jobIds),
        supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .in('id', counterpartIds),
      ]);

      const messages = (messagesResult.data ?? []) as {
        id: string;
        conversation_id: string;
        sender_id: string | null;
        content: string;
        is_read: boolean;
        created_at: string;
      }[];
      const jobMap = new Map(
        ((jobsResult.data ?? []) as { id: string; title: string }[]).map((j) => [j.id, j.title])
      );
      const profileMap = new Map(
        ((profilesResult.data ?? []) as { id: string; full_name: string; avatar_url: string | null }[]).map(
          (p) => [p.id, p]
        )
      );

      // Compute last message + unread count per conversation
      const lastByConv = new Map<string, (typeof messages)[number]>();
      const unreadByConv = new Map<string, number>();
      for (const m of messages) {
        if (!lastByConv.has(m.conversation_id)) lastByConv.set(m.conversation_id, m);
        if (!m.is_read && m.sender_id !== profile.id) {
          unreadByConv.set(m.conversation_id, (unreadByConv.get(m.conversation_id) ?? 0) + 1);
        }
      }

      conversations = convList.map((c) => {
        const counterpartId =
          c.client_id === profile.id ? c.worker_id : c.client_id;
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
        } satisfies ConversationListItem;
      });
    }
  }

  // Apply filter
  const displayed =
    filter === 'unread'
      ? conversations.filter((c) => c.unread_count > 0)
      : conversations;

  const tabs = [
    { value: 'all', label: 'Semua', href: '/chat' },
    { value: 'unread', label: 'Belum Dibaca', href: '/chat?filter=unread' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-ink-soft mb-1 flex items-center gap-2">
          <span className="w-5 h-[2px] bg-indigo inline-block" />
          Pesan
        </p>
        <h1 className="font-serif text-ink text-3xl md:text-4xl mb-2">
          Percakapan <span className="brush text-ink">Anda</span>
        </h1>
        <p className="text-[clamp(0.9rem,1.1vw,1rem)] font-medium text-ink-soft">
          Riwayat pesan dengan klien dan pekerja.
        </p>
      </header>

      {/* Filter tabs */}
      <div className="flex gap-2 border-b-2 border-ink pb-6 mb-4">
        {tabs.map((tab) => {
          const active = tab.value === filter;
          return (
            <Link
              key={tab.value}
              href={tab.href}
              className={cn(
                'border-2 border-ink px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all shadow-thin',
                active
                  ? 'bg-terracotta text-cream shadow-mid'
                  : 'bg-paper text-ink hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid'
              )}
              aria-current={active ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Conversation list */}
      {displayed.length === 0 ? (
        <div className="bg-paper border-2 border-dashed border-ink/30 p-12 text-center mb-8">
          <p className="font-serif italic text-2xl text-ink-soft mb-2">Belum ada percakapan</p>
          <div className="w-12 h-[2px] bg-ink/20 mx-auto my-4" />
          <p className="text-sm font-medium text-ink-soft max-w-xs mx-auto">
            Percakapan akan muncul saat Anda menerima atau memposting pekerjaan
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {displayed.map((conv) => {
            const name = conv.counterpart_name ?? 'Pengguna';
            const lastMsg = conv.last_message
              ? conv.last_message.length > 50
                ? conv.last_message.slice(0, 50) + '…'
                : conv.last_message
              : undefined;

            return (
              <Link
                key={conv.id}
                href={`/chat/${conv.id}`}
                className="conversation-card block rounded-xl focus:outline-none"
                aria-label={`Percakapan dengan ${name}`}
              >
                <ConversationCard
                  name={name}
                  lastMessage={lastMsg}
                  lastMessageAt={conv.last_message_at ?? undefined}
                  unreadCount={conv.unread_count}
                  avatarUrl={conv.counterpart_avatar_url ?? undefined}
                  contextLabel={conv.job_title ?? undefined}
                />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
