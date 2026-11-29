'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';

import { ChatBubble, ChatInput, TypingIndicator, Badge, cn } from '@gaweanid/ui';
import type { MessageResponse } from '@gaweanid/types';
import {
  createBrowserSupabaseClient,
  subscribeToConversation,
  trackTyping,
} from '@gaweanid/db';

interface ConversationClientProps {
  conversationId: string;
  currentUserId: string;
  counterpartName: string;
  counterpartAvatarUrl: string | null;
  jobTitle: string | null;
  jobStatus: string | null;
  initialMessages: MessageResponse[];
}

function jobStatusLabel(status: string | null): string {
  if (!status) return '';
  const map: Record<string, string> = {
    open: 'Terbuka',
    matching: 'Mencari',
    assigned: 'Ditugaskan',
    in_progress: 'Berjalan',
    completed: 'Selesai',
    reviewed: 'Direview',
    cancelled: 'Dibatalkan',
  };
  return map[status] ?? status;
}

function jobStatusVariant(
  status: string | null
): 'default' | 'secondary' | 'outline' | 'destructive' {
  if (!status) return 'outline';
  if (status === 'completed' || status === 'reviewed') return 'default';
  if (status === 'cancelled') return 'destructive';
  if (status === 'in_progress' || status === 'assigned') return 'secondary';
  return 'outline';
}

export function ConversationClient({
  conversationId,
  currentUserId,
  counterpartName,
  jobTitle,
  jobStatus,
  initialMessages,
}: ConversationClientProps) {
  const router = useRouter();
  const [messages, setMessages] = useState<MessageResponse[]>(
    // Guard against any null/undefined entries that could slip through from the server
    (initialMessages ?? []).filter((m): m is MessageResponse => m != null && typeof m.message_type === 'string'),
  );
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const setTypingRef = useRef<((typing: boolean) => void) | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Realtime: subscribe to new messages and typing presence
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();

    // Subscribe to new messages in the conversation
    const msgChannel = subscribeToConversation(
      supabase,
      conversationId,
      (newMsg) => {
        // Guard: Realtime can emit malformed payloads during reconnection
        if (!newMsg || typeof newMsg.message_type !== 'string') return;

        setMessages((prev) => {
          // Avoid duplicates: Realtime might send the message before or after our API request.
          // If the real DB id is already in the list, skip.
          if (prev.some((m) => m.id === newMsg.id)) return prev;

          // If there is an optimistic message (starts with temp-) with the same content
          // from the same sender, it means Realtime arrived before the API response.
          // We should remove the optimistic one and append the real one.
          const filtered = prev.filter(
            (m) => !(m.id.startsWith('temp-') && m.content === newMsg.content && m.sender_id === newMsg.sender_id)
          );

          return [
            ...filtered,
            {
              id: newMsg.id,
              conversation_id: newMsg.conversation_id,
              sender_id: newMsg.sender_id,
              content: newMsg.content,
              message_type: newMsg.message_type as MessageResponse['message_type'],
              is_read: newMsg.is_read,
              created_at: newMsg.created_at,
            },
          ];
        });
      }
    );

    // Track typing presence
    const { channel: typingChannel, setTyping } = trackTyping(
      supabase,
      conversationId,
      currentUserId,
      (typingIds) => {
        // Only show typing for others, not the current user
        setTypingUserIds(typingIds.filter((id) => id !== currentUserId));
      }
    );
    setTypingRef.current = setTyping;

    return () => {
      msgChannel.unsubscribe();
      typingChannel.unsubscribe();
      setTypingRef.current = null;
    };
  }, [conversationId, currentUserId]);

  const handleTyping = useCallback(() => {
    // Signal that user is typing
    setTypingRef.current?.(true);

    // Auto-clear typing state after 3 seconds of inactivity
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setTypingRef.current?.(false);
    }, 3000);
  }, []);

  const handleSend = useCallback(async () => {
    const content = inputValue.trim();
    if (!content || sending) return;

    setInputValue('');
    setSending(true);
    setError(null);

    // Clear typing state on send
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setTypingRef.current?.(false);

    // Optimistic UI — add a temporary message immediately
    const tempId = `temp-${Date.now()}`;
    const optimistic: MessageResponse = {
      id: tempId,
      conversation_id: conversationId,
      sender_id: currentUserId,
      content,
      message_type: 'text',
      is_read: false,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await fetch(
        `/api/chat/conversations/${conversationId}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, message_type: 'text' }),
        }
      );

      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as Record<string, unknown>;
        throw new Error(typeof body.error === 'string' ? body.error : 'Gagal mengirim pesan');
      }

      // The POST route returns ok(toMessageResponse(data), 201) which is a
      // FLAT MessageResponse — NOT wrapped in { data: ... }.
      const savedMsg = await res.json() as MessageResponse;

      if (!savedMsg || typeof savedMsg.message_type !== 'string') {
        // Unexpected shape — leave the optimistic message in place and warn
        console.warn('[chat] Unexpected POST response shape:', savedMsg);
        setSending(false);
        return;
      }

      // Replace optimistic message with the persisted one, unless the Realtime
      // event already appended the real message. If the real message is already
      // in the list, just remove the temp message.
      setMessages((prev) => {
        if (prev.some((m) => m.id === savedMsg.id)) {
          return prev.filter((m) => m.id !== tempId);
        }
        return prev.map((m) => (m.id === tempId ? savedMsg : m));
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pesan');
      // Remove the failed optimistic message
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInputValue(content); // Restore input so user can retry
    } finally {
      setSending(false);
    }
  }, [inputValue, sending, conversationId, currentUserId]);

  const isCounterpartTyping = typingUserIds.length > 0;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => router.push('/chat')}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent/10 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Kembali ke daftar pesan"
        >
          {/* Back arrow icon */}
          <svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5" />
            <path d="M12 5l-7 7 7 7" />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{counterpartName}</p>
          {jobTitle ? (
            <div className="flex items-center gap-2">
              <span className="truncate text-xs text-muted-foreground">{jobTitle}</span>
              {jobStatus ? (
                <Badge
                  variant={jobStatusVariant(jobStatus)}
                  className="shrink-0 text-[10px]"
                >
                  {jobStatusLabel(jobStatus)}
                </Badge>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto py-4">
        <div className="flex flex-col gap-3">
          {messages.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">
              Belum ada pesan. Kirim pesan pertama Anda!
            </p>
          ) : null}

          {messages
            // Defensive filter: skip any null/undefined/malformed entries so a
            // bad item can never crash the entire message list.
            .filter((msg): msg is MessageResponse => msg != null && typeof msg.message_type === 'string')
            .map((msg) => {
              const isSystem = msg.message_type === 'system';
              const mine = msg.sender_id === currentUserId;
              return (
                <ChatBubble
                  key={msg.id}
                  content={msg.content}
                  mine={mine}
                  createdAt={msg.created_at}
                  senderName={!mine && !isSystem ? counterpartName : undefined}
                  isSystem={isSystem}
                />
              );
            })}

          {isCounterpartTyping ? <TypingIndicator name={counterpartName} /> : null}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Error alert */}
      {error ? (
        <div
          role="alert"
          className="mb-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {/* Chat input */}
      <div className={cn('border-t border-border pt-3', 'chat-input')}>
        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSend={handleSend}
          disabled={sending}
          onTyping={handleTyping}
        />
      </div>
    </div>
  );
}
