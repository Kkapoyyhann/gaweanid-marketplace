import { notFound } from 'next/navigation';

import type { MessageResponse } from '@gaweanid/types';
import type { Conversation } from '@gaweanid/db';

import { getProfile } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { ConversationClient } from './_components/conversation-client';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ conversationId: string }>;
}

export default async function ConversationPage({ params }: PageProps) {
  const { conversationId } = await params;
  const supabase = await getServerSupabase();
  const profile = await getProfile();

  if (!profile) {
    notFound();
  }

  // Fetch the conversation (RLS ensures only participants can read)
  const { data: conv } = await supabase
    .from('conversations')
    .select('*')
    .eq('id', conversationId)
    .maybeSingle<Conversation>();

  if (!conv) {
    notFound();
  }

  // Determine counterpart id
  const counterpartId =
    conv.client_id === profile.id ? conv.worker_id : conv.client_id;

  // Fetch counterpart profile
  const { data: counterpartProfile } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .eq('id', counterpartId)
    .maybeSingle<{ id: string; full_name: string; avatar_url: string | null }>();

  // Fetch job info
  const { data: job } = await supabase
    .from('jobs')
    .select('id, title, status')
    .eq('id', conv.job_id)
    .maybeSingle<{ id: string; title: string; status: string }>();

  // Fetch initial messages (newest 30, returned chronological)
  const { data: msgRows } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(30)
    .returns<MessageResponse[]>();

  const initialMessages: MessageResponse[] = [...(msgRows ?? [])].reverse();

  return (
    <ConversationClient
      conversationId={conversationId}
      currentUserId={profile.id}
      counterpartName={counterpartProfile?.full_name ?? 'Pengguna'}
      counterpartAvatarUrl={counterpartProfile?.avatar_url ?? null}
      jobTitle={job?.title ?? null}
      jobStatus={job?.status ?? null}
      initialMessages={initialMessages}
    />
  );
}
