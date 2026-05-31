import { z } from 'zod';

/** Conversation lifecycle status (mirrors the conversation_status enum). */
export const ConversationStatusSchema = z.enum(['active', 'archived', 'closed']);
export type ConversationStatus = z.infer<typeof ConversationStatusSchema>;

/** Message kinds (mirrors the message_type enum). Phase 2 uses text + system. */
export const MessageTypeSchema = z.enum(['text', 'system', 'image']);
export type MessageType = z.infer<typeof MessageTypeSchema>;

/** Body for POST /api/chat/conversations — open (or reuse) a job's conversation. */
export const CreateConversationSchema = z.object({
  job_id: z.string().uuid(),
});
export type CreateConversationInput = z.infer<typeof CreateConversationSchema>;

/**
 * Body for POST /api/chat/conversations/[id]/messages.
 * Only `text` is accepted from clients; `system` messages are server-generated.
 */
export const SendMessageSchema = z.object({
  content: z.string().min(1, 'Pesan tidak boleh kosong').max(2000, 'Pesan maksimal 2000 karakter'),
  message_type: z.literal('text').default('text'),
});
export type SendMessageInput = z.infer<typeof SendMessageSchema>;

/** Body for PATCH /api/chat/conversations/[id]/read. */
export const MarkReadSchema = z.object({
  /** Mark messages created at or before this ISO timestamp as read. */
  up_to: z.string().datetime().optional(),
});
export type MarkReadInput = z.infer<typeof MarkReadSchema>;

/** Query for GET /api/chat/conversations (offset pagination). */
export const ConversationListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ConversationListQuery = z.infer<typeof ConversationListQuerySchema>;

/** Query for GET /api/chat/conversations/[id]/messages (cursor pagination). */
export const MessageListQuerySchema = z.object({
  /** ISO timestamp; returns messages strictly OLDER than this (back-scroll). */
  cursor: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type MessageListQuery = z.infer<typeof MessageListQuerySchema>;

export interface MessageResponse {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  content: string;
  message_type: MessageType;
  is_read: boolean;
  created_at: string;
}

export interface ConversationResponse {
  id: string;
  job_id: string;
  client_id: string;
  worker_id: string;
  status: ConversationStatus;
  created_at: string;
  updated_at: string;
}

/** Conversation enriched for the list view (last message + unread count). */
export interface ConversationListItem extends ConversationResponse {
  job_title: string | null;
  counterpart_id: string;
  counterpart_name: string | null;
  counterpart_avatar_url: string | null;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
}
