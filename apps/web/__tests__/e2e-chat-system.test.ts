import { describe, it, expect } from 'vitest';
import {
  CreateConversationSchema,
  SendMessageSchema,
  MarkReadSchema,
  ConversationListQuerySchema,
  MessageListQuerySchema,
  ConversationStatusSchema,
  MessageTypeSchema,
} from '@gaweanid/types';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 2: Chat System', () => {
  describe('CreateConversationSchema', () => {
    it('accepts valid job_id', () => {
      const r = CreateConversationSchema.safeParse({ job_id: VALID_ID });
      expect(r.success).toBe(true);
    });

    it('rejects invalid job_id', () => {
      expect(CreateConversationSchema.safeParse({ job_id: 'not-uuid' }).success).toBe(false);
    });

    it('rejects missing job_id', () => {
      expect(CreateConversationSchema.safeParse({}).success).toBe(false);
    });
  });

  describe('SendMessageSchema', () => {
    it('accepts valid text message', () => {
      const r = SendMessageSchema.safeParse({ content: 'Halo, apakah pekerjaan ini masih tersedia?' });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.message_type).toBe('text');
    });

    it('accepts message with exactly 2000 chars', () => {
      const r = SendMessageSchema.safeParse({ content: 'x'.repeat(2000) });
      expect(r.success).toBe(true);
    });

    it('rejects empty content', () => {
      expect(SendMessageSchema.safeParse({ content: '' }).success).toBe(false);
    });

    it('rejects message exceeding 2000 chars', () => {
      expect(SendMessageSchema.safeParse({ content: 'x'.repeat(2001) }).success).toBe(false);
    });

    it('defaults message_type to text', () => {
      const r = SendMessageSchema.safeParse({ content: 'Hi' });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.message_type).toBe('text');
    });

    it('rejects sending system message via client API', () => {
      const r = SendMessageSchema.safeParse({ content: 'System', message_type: 'system' });
      expect(r.success).toBe(false);
    });
  });

  describe('MarkReadSchema', () => {
    it('accepts valid up_to timestamp', () => {
      const r = MarkReadSchema.safeParse({ up_to: '2026-06-01T12:00:00Z' });
      expect(r.success).toBe(true);
    });

    it('accepts empty body', () => {
      const r = MarkReadSchema.safeParse({});
      expect(r.success).toBe(true);
    });
  });

  describe('ConversationListQuerySchema', () => {
    it('uses defaults', () => {
      const r = ConversationListQuerySchema.safeParse({});
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(20);
        expect(r.data.offset).toBe(0);
      }
    });
  });

  describe('MessageListQuerySchema', () => {
    it('uses defaults', () => {
      const r = MessageListQuerySchema.safeParse({});
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.limit).toBe(30);
    });

    it('accepts cursor for pagination', () => {
      const r = MessageListQuerySchema.safeParse({ cursor: '2026-06-01T12:00:00Z', limit: '50' });
      expect(r.success).toBe(true);
    });
  });

  describe('ConversationStatusSchema', () => {
    it('validates all statuses', () => {
      ['active', 'archived', 'closed'].forEach((s) => {
        expect(ConversationStatusSchema.safeParse(s).success).toBe(true);
      });
    });
  });

  describe('MessageTypeSchema', () => {
    it('validates all message types', () => {
      ['text', 'system', 'image'].forEach((t) => {
        expect(MessageTypeSchema.safeParse(t).success).toBe(true);
      });
    });
  });
});
