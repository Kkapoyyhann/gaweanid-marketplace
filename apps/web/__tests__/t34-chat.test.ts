import { describe, it, expect } from 'vitest';
import { CreateConversationSchema, SendMessageSchema, ConversationStatusSchema, MessageTypeSchema } from '@gaweanid/types';

describe('T34 — Phase 2 Integration Tests: Chat', () => {
  const validJobId = '550e8400-e29b-41d4-a716-446655440000';

  describe('CreateConversationSchema', () => {
    it('accepts valid job_id', () => {
      const r = CreateConversationSchema.safeParse({ job_id: validJobId });
      expect(r.success).toBe(true);
    });

    it('rejects invalid job_id', () => {
      expect(CreateConversationSchema.safeParse({ job_id: 'not-uuid' }).success).toBe(false);
    });
  });

  describe('SendMessageSchema', () => {
    it('accepts valid text message', () => {
      const r = SendMessageSchema.safeParse({ content: 'Halo, apakah pekerjaan ini masih tersedia?' });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.message_type).toBe('text');
    });

    it('rejects empty content', () => {
      const r = SendMessageSchema.safeParse({ content: '' });
      expect(r.success).toBe(false);
    });

    it('rejects message exceeding 2000 chars', () => {
      const r = SendMessageSchema.safeParse({ content: 'x'.repeat(2001) });
      expect(r.success).toBe(false);
    });

    it('defaults message_type to text', () => {
      const r = SendMessageSchema.safeParse({ content: 'Hi' });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.message_type).toBe('text');
    });

    it('rejects sending system message directly via API payload', () => {
      const r = SendMessageSchema.safeParse({ content: 'System Note', message_type: 'system' });
      // SendMessageSchema has z.literal('text') so 'system' fails schema validation for clients
      expect(r.success).toBe(false);
    });
  });

  describe('Enums', () => {
    it('validates conversation statuses', () => {
      ['active', 'archived', 'closed'].forEach(s => {
        expect(ConversationStatusSchema.safeParse(s).success).toBe(true);
      });
    });

    it('validates message types', () => {
      ['text', 'system', 'image'].forEach(t => {
        expect(MessageTypeSchema.safeParse(t).success).toBe(true);
      });
    });
  });
});
