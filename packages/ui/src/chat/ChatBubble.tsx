import * as React from 'react';

import { cn } from '../lib/utils';

export interface ChatBubbleProps {
  content: string;
  /** true => message is from the current user (align right, primary bg); false => other party (align left, muted bg). */
  mine: boolean;
  /** ISO timestamp; render as Indonesian short time e.g. "14:32". */
  createdAt: string;
  /** Optional sender display name shown above bubble for the OTHER party only (not for mine). */
  senderName?: string;
  /** When true, render as a centered system notice (e.g. "Pekerjaan telah dimulai") with subtle styling; ignore mine. */
  isSystem?: boolean;
  /** Show a small "Dibaca" (read) marker under a mine bubble when true. */
  read?: boolean;
}

/** Format an ISO timestamp as Indonesian short time "HH:mm". */
function shortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Presentational chat message bubble. Renders a single message aligned right
 * for the current user (`mine`) or left for the other party. System messages
 * render as a centered muted pill. All text in Bahasa Indonesia.
 */
export function ChatBubble({
  content,
  mine,
  createdAt,
  senderName,
  isSystem,
  read,
}: ChatBubbleProps) {
  const time = shortTime(createdAt);

  if (isSystem) {
    return (
      <div className="flex justify-center py-1" data-testid="chat-bubble-system">
        <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
          {content}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}
      data-testid="chat-bubble"
    >
      {!mine && senderName ? (
        <span className="mb-0.5 px-1 text-xs font-medium text-muted-foreground">
          {senderName}
        </span>
      ) : null}

      <div
        className={cn(
          'max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm',
          mine ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
        )}
      >
        {content}
      </div>

      <div className="mt-0.5 flex items-center gap-1 px-1 text-[10px] text-muted-foreground">
        <span>{time}</span>
        {mine && read ? <span data-testid="chat-bubble-read">Dibaca</span> : null}
      </div>
    </div>
  );
}
