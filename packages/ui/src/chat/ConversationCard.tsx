import * as React from 'react';

import { cn } from '../lib/utils';
import { Avatar } from '../components/avatar';
import { Badge } from '../components/badge';

export interface ConversationCardProps {
  /** Other participant display name. */
  name: string;
  /** Last message preview text (may be empty => show "Belum ada pesan"). */
  lastMessage?: string;
  /** ISO timestamp of last message; render relative-ish: today => "HH:mm", else => "dd MMM". */
  lastMessageAt?: string;
  /** Unread count; when > 0 show a Badge with the number (cap display at "99+"). */
  unreadCount?: number;
  /** Optional avatar image url; fall back to initials via the Avatar component. */
  avatarUrl?: string;
  /** Optional job/context label shown as a small muted subtitle, e.g. "Bersih rumah". */
  contextLabel?: string;
  /** Click handler for the whole card. */
  onClick?: () => void;
}

/** Today => "HH:mm", otherwise => "dd MMM" (Indonesian locale). */
function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
}

/**
 * Presentational conversation list item. Shows the other participant's avatar,
 * name, last message preview, an optional context label, the last message
 * timestamp, and an unread count badge. All text in Bahasa Indonesia.
 */
export function ConversationCard({
  name,
  lastMessage,
  lastMessageAt,
  unreadCount = 0,
  avatarUrl,
  contextLabel,
  onClick,
}: ConversationCardProps) {
  const hasUnread = unreadCount > 0;
  const preview = lastMessage && lastMessage.length > 0 ? lastMessage : 'Belum ada pesan';
  const time = lastMessageAt ? formatTimestamp(lastMessageAt) : '';
  const unreadLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid="conversation-card"
      className={cn(
        'flex w-full items-center gap-3 border-2 border-ink bg-paper p-3 text-left shadow-thin transition-all',
        'hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta'
      )}
    >
      <Avatar src={avatarUrl} name={name} className="shrink-0" />

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'truncate text-sm text-foreground',
            hasUnread ? 'font-semibold' : 'font-medium'
          )}
        >
          {name}
        </p>
        {contextLabel ? (
          <p className="truncate text-xs text-muted-foreground">{contextLabel}</p>
        ) : null}
        <p
          className={cn(
            'truncate text-sm',
            hasUnread ? 'font-medium text-foreground' : 'text-muted-foreground'
          )}
        >
          {preview}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        {time ? <span className="text-xs text-muted-foreground">{time}</span> : null}
        {hasUnread ? (
          <Badge data-testid="conversation-card-unread">{unreadLabel}</Badge>
        ) : null}
      </div>
    </button>
  );
}
