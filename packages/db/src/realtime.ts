/**
 * Supabase Realtime helpers for the chat system (T26).
 *
 * - subscribeToConversation: stream new messages for one conversation.
 * - trackTyping: presence-based typing indicator.
 *
 * RLS still applies to Realtime postgres_changes, so a subscriber only
 * receives message rows for conversations they participate in.
 *
 * Usage (client component):
 *   const supabase = createBrowserSupabaseClient();
 *   const channel = subscribeToConversation(supabase, convId, (msg) => {...});
 *   // later: channel.unsubscribe();
 */
import type {
  RealtimeChannel,
  RealtimePostgresInsertPayload,
  SupabaseClient,
} from '@supabase/supabase-js';

import type { Database } from './database.types';

type MessageRow = Database['public']['Tables']['messages']['Row'];

export interface TypingState {
  user_id: string;
  typing: boolean;
}

/**
 * Subscribe to INSERTs on `messages` for a single conversation.
 * Returns the channel so the caller can `.unsubscribe()` on cleanup.
 */
export function subscribeToConversation(
  supabase: SupabaseClient<Database>,
  conversationId: string,
  onMessage: (message: MessageRow) => void,
): RealtimeChannel {
  return supabase
    .channel(`conversation:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload: RealtimePostgresInsertPayload<MessageRow>) => {
        onMessage(payload.new);
      },
    )
    .subscribe();
}

/**
 * Presence-based typing indicator for a conversation.
 *
 * Returns the channel plus a `setTyping(boolean)` function. `onChange` is
 * called with the list of currently-typing user ids whenever presence syncs.
 */
export function trackTyping(
  supabase: SupabaseClient<Database>,
  conversationId: string,
  selfUserId: string,
  onChange: (typingUserIds: string[]) => void,
): { channel: RealtimeChannel; setTyping: (typing: boolean) => void } {
  const channel = supabase.channel(`typing:${conversationId}`, {
    config: { presence: { key: selfUserId } },
  });

  const computeTyping = (): void => {
    const state = channel.presenceState<TypingState>();
    const typing: string[] = [];
    for (const key of Object.keys(state)) {
      const entries = state[key];
      if (entries?.some((e) => e.typing)) typing.push(key);
    }
    onChange(typing);
  };

  channel
    .on('presence', { event: 'sync' }, computeTyping)
    .on('presence', { event: 'join' }, computeTyping)
    .on('presence', { event: 'leave' }, computeTyping)
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel.track({ user_id: selfUserId, typing: false } satisfies TypingState);
      }
    });

  const setTyping = (typing: boolean): void => {
    void channel.track({ user_id: selfUserId, typing } satisfies TypingState);
  };

  return { channel, setTyping };
}
