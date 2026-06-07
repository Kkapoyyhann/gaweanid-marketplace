import type { SupabaseClient } from '@supabase/supabase-js';

type NotificationType = 'job_match' | 'job_status' | 'chat_message' | 'payment' | 'verification' | 'shift_reminder' | 'attendance' | 'payroll';
type NotificationResponse = { id: string; user_id: string; type: NotificationType; title: string; body: string; data: Record<string, unknown>; is_read: boolean; created_at: string };

/**
 * Insert a single in-app notification for one user.
 * Returns the created row or null on failure (logs the error).
 */
export async function sendNotification(
  supabase: SupabaseClient,
  userId: string,
  notification: {
    type: NotificationType;
    title: string;
    body: string;
    data?: Record<string, unknown>;
  },
): Promise<NotificationResponse | null> {
  const { data, error } = await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      data: notification.data ?? {},
    })
    .select()
    .single();

  if (error) {
    console.error('[notifications] Failed to send notification:', error);
    return null;
  }

  return data as NotificationResponse;
}

/**
 * Insert in-app notifications for multiple users at once.
 * Silently ignores empty userIds arrays.
 */
export async function sendBulkNotifications(
  supabase: SupabaseClient,
  userIds: string[],
  notification: {
    type: NotificationType;
    title: string;
    body: string;
    data?: Record<string, unknown>;
  },
): Promise<void> {
  if (!userIds.length) return;

  const { error } = await supabase.from('notifications').insert(
    userIds.map((user_id) => ({
      user_id,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      data: notification.data ?? {},
    })),
  );

  if (error) {
    console.error('[notifications] Failed to send bulk notifications:', error);
  }
}
