import { z } from 'zod';

export const NotificationTypeSchema = z.enum([
  'job_match',
  'job_status',
  'chat_message',
  'payment',
  'verification',
  'shift_reminder',
  'attendance',
  'payroll',
]);
export type NotificationType = z.infer<typeof NotificationTypeSchema>;

export const NotificationFilterSchema = z.object({
  unread_only: z.coerce.boolean().default(false),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
export type NotificationFilter = z.infer<typeof NotificationFilterSchema>;

export const PushSubscribeSchema = z.object({
  endpoint: z.string().url('URL endpoint tidak valid'),
  p256dh: z.string().min(1, 'p256dh wajib diisi'),
  auth: z.string().min(1, 'auth key wajib diisi'),
});
export type PushSubscribeInput = z.infer<typeof PushSubscribeSchema>;

export interface NotificationResponse {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}
