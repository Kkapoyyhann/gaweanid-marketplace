'use client';

import * as React from 'react';
import { Send } from 'lucide-react';

import { cn } from '../lib/utils';
import { Textarea } from '../components/textarea';
import { Button } from '../components/button';

export interface ChatInputProps {
  /** Controlled value. */
  value: string;
  onChange: (value: string) => void;
  /** Called when user submits (Enter without Shift, or Send button). */
  onSend: () => void;
  /** Disable input + button (e.g. while sending). */
  disabled?: boolean;
  /** Max chars; enforce maxLength and show subtle counter when near limit. Default 2000. */
  maxLength?: number;
  /** Fired whenever the user is actively typing, for realtime typing presence. Optional. */
  onTyping?: () => void;
}

/**
 * Presentational chat composer. Controlled textarea + send button. Enter sends,
 * Shift+Enter inserts a newline. Trim-empty values do not submit. Calls
 * `onTyping` on each non-empty change for realtime presence. All text in
 * Bahasa Indonesia.
 */
export function ChatInput({
  value,
  onChange,
  onSend,
  disabled,
  maxLength = 2000,
  onTyping,
}: ChatInputProps) {
  const canSend = value.trim().length > 0 && !disabled;
  const nearLimit = value.length >= maxLength - 100;

  function submit() {
    if (!canSend) return;
    onSend();
  }

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const next = e.target.value;
    onChange(next);
    if (next.length > 0) onTyping?.();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="flex items-end gap-2" data-testid="chat-input">
      <div className="relative min-w-0 flex-1">
        <Textarea
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          maxLength={maxLength}
          placeholder="Tulis pesan…"
          rows={1}
          className="max-h-32 min-h-[40px] resize-none pr-1"
        />
        {nearLimit ? (
          <span
            className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-muted-foreground"
            data-testid="chat-input-counter"
          >
            {value.length}/{maxLength}
          </span>
        ) : null}
      </div>

      <Button
        type="button"
        onClick={submit}
        disabled={!canSend}
        className={cn('shrink-0')}
        aria-label="Kirim"
        data-testid="chat-input-send"
      >
        <Send size={16} aria-hidden="true" />
        Kirim
      </Button>
    </div>
  );
}
