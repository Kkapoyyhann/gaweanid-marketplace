import { z } from 'zod';

export const NotificationTypeEnum = z.enum([
  'job_match',
  'job_status',
  'chat_message',
  'payment',
  'verification',
  'shift_reminder',
  'attendance',
  'payroll',
]);
export type NotificationType = z.infer<typeof NotificationTypeEnum>;

export const NotificationFilterSchema = z.object({
  unread_only: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
export type NotificationFilter = z.infer<typeof NotificationFilterSchema>;

/** Payload accepted by sendNotification (user_id is supplied separately). */
export const NotificationInputSchema = z.object({
  type: NotificationTypeEnum,
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(1000),
  data: z.record(z.unknown()).optional(),
});
export type NotificationInput = z.infer<typeof NotificationInputSchema>;

/** Web Push subscription payload (from the browser PushManager). */
export const PushSubscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});
export type PushSubscribeInput = z.infer<typeof PushSubscribeSchema>;

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}
