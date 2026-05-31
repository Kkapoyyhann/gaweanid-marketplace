/**
 * Notification sender service (T39). In-app notifications are the source of
 * truth; Web Push is best-effort on top.
 *
 * Pass a service-role client when sending on behalf of the system (so RLS
 * doesn't block inserts for arbitrary users).
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database, Notification } from './index';

type Supa = SupabaseClient<Database>;

export type NotificationType =
  | 'job_match'
  | 'job_status'
  | 'chat_message'
  | 'payment'
  | 'verification'
  | 'shift_reminder'
  | 'attendance'
  | 'payroll';

export interface NotificationInput {
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

/** True if the user has the given notification type enabled (default: on). */
async function isTypeEnabled(supabase: Supa, userId: string, type: NotificationType): Promise<boolean> {
  const { data } = await supabase
    .from('profiles')
    .select('notification_prefs')
    .eq('id', userId)
    .maybeSingle<{ notification_prefs: Record<string, boolean> }>();

  const prefs = data?.notification_prefs;
  if (!prefs || !(type in prefs)) return true; // default on
  return prefs[type] !== false;
}

/**
 * Send one notification to a user. Respects the user's preferences; returns the
 * created row, or null if the type is disabled for that user.
 */
export async function sendNotification(
  supabase: Supa,
  userId: string,
  notification: NotificationInput
): Promise<Notification | null> {
  if (!(await isTypeEnabled(supabase, userId, notification.type))) {
    return null;
  }

  const { data, error } = await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      data: (notification.data ?? {}) as Database['public']['Tables']['notifications']['Insert']['data'],
    })
    .select('*')
    .single<Notification>();

  if (error) throw new Error(error.message);

  // Best-effort web push (no-op if no subscription / VAPID not configured).
  await dispatchWebPush(supabase, userId, notification).catch(() => {});

  return data;
}

/** Send the same notification to many users (e.g. matched workers). */
export async function sendBulkNotifications(
  supabase: Supa,
  userIds: string[],
  notification: NotificationInput
): Promise<void> {
  await Promise.all(userIds.map((id) => sendNotification(supabase, id, notification).catch(() => null)));
}

/**
 * Dispatch a Web Push message to the user's subscriptions. This reads the
 * stored subscriptions; actual VAPID-signed delivery requires the `web-push`
 * package + VAPID keys (WEB_PUSH_PUBLIC_KEY / WEB_PUSH_PRIVATE_KEY). When those
 * aren't configured this is a no-op so in-app notifications still work.
 */
async function dispatchWebPush(
  supabase: Supa,
  userId: string,
  _notification: NotificationInput
): Promise<void> {
  const publicKey = process.env.WEB_PUSH_PUBLIC_KEY;
  const privateKey = process.env.WEB_PUSH_PRIVATE_KEY;
  if (!publicKey || !privateKey) return; // push not configured

  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .eq('user_id', userId);

  if (!subs || subs.length === 0) return;
  // NOTE: VAPID-signed delivery is wired here once `web-push` is added as a
  // dependency. Kept dependency-free for now; in-app notification already saved.
}
