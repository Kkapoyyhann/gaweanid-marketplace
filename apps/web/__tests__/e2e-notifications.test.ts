import { describe, it, expect } from 'vitest';
import {
  NotificationTypeSchema,
  NotificationFilterSchema,
  PushSubscribeSchema,
} from '@gaweanid/types';

describe('E2E Feature 9: Notifications', () => {
  describe('NotificationTypeSchema', () => {
    const validTypes = [
      'job_match', 'job_status', 'chat_message', 'payment',
      'verification', 'shift_reminder', 'attendance', 'payroll',
    ];

    it('validates all notification types', () => {
      validTypes.forEach((t) => {
        expect(NotificationTypeSchema.safeParse(t).success).toBe(true);
      });
    });

    it('rejects unknown type', () => {
      expect(NotificationTypeSchema.safeParse('unknown_type').success).toBe(false);
    });
  });

  describe('NotificationFilterSchema', () => {
    it('uses defaults', () => {
      const r = NotificationFilterSchema.safeParse({});
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.unread_only).toBe(false);
        expect(r.data.limit).toBe(20);
        expect(r.data.offset).toBe(0);
      }
    });

    it('coerces unread_only string to boolean', () => {
      const r = NotificationFilterSchema.safeParse({ unread_only: 'true' });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.unread_only).toBe(true);
    });

    it('clamps limit to max 50', () => {
      const r = NotificationFilterSchema.safeParse({ limit: '100' });
      expect(r.success).toBe(false);
    });

    it('accepts valid limit', () => {
      const r = NotificationFilterSchema.safeParse({ limit: '50' });
      expect(r.success).toBe(true);
    });
  });

  describe('PushSubscribeSchema', () => {
    it('accepts valid push subscription', () => {
      const r = PushSubscribeSchema.safeParse({
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
        p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlTMcCHt4zsBCEFEfT',
        auth: 'tBHItJI5svbpez7KI4CCXg',
      });
      expect(r.success).toBe(true);
    });

    it('rejects non-URL endpoint', () => {
      const r = PushSubscribeSchema.safeParse({
        endpoint: 'not-a-url',
        p256dh: 'key',
        auth: 'auth',
      });
      expect(r.success).toBe(false);
    });

    it('rejects missing p256dh', () => {
      const r = PushSubscribeSchema.safeParse({
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
        auth: 'auth',
      });
      expect(r.success).toBe(false);
    });

    it('rejects missing auth', () => {
      const r = PushSubscribeSchema.safeParse({
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
        p256dh: 'key',
      });
      expect(r.success).toBe(false);
    });
  });
});
