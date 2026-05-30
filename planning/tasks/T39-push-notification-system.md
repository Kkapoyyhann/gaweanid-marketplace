# T39: Push Notification System


Penanggung Jawab:  
Backend Dev A (Auth + Users)

**Mengapa task ini penting:** Push notification memastikan pekerja tidak ketinggalan job baru dan klien dapat update status. Tanpa notif, user harus buka app terus-menerus.

Diagram:  
![Diagram untuk T39][image43]  
Apa yang harus dilakukan:

* Create Supabase migration for notifications: \`\`sql CREATE TABLE notifications ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL, type TEXT NOT NULL, -- 'job_match', 'job_status', 'chat_message', 'payment', 'verification', 'shift_reminder', 'attendance' title TEXT NOT NULL, body TEXT NOT NULL, data JSONB DEFAULT '{}', -- additional payload (job_id, conversation_id, etc.) is_read BOOLEAN DEFAULT false, created_at TIMESTAMPTZ DEFAULT now() ); CREATE INDEX idx_notifications_user ON notifications(user_id); CREATE INDEX idx_notifications_unread ON notifications(user_id) WHERE is_read \= false; \`\`  
* Write RLS policies:  
* Users can SELECT own notifications only  
* Users can UPDATE own notifications (mark as read)  
* System/service role can INSERT for any user  
* Create notification API routes in apps/web/app/api/notifications/:  
* GET /api/notifications — list user's notifications (paginated, newest first)  
* Query params: ?unread_only=true&limit=20&offset=0  
* PUT /api/notifications/\[id\]/read — mark single notification as read  
* PUT /api/notifications/read-all — mark all as read  
* GET /api/notifications/count — get unread count (for badge)  
* Create notification sender service in packages/db/src/notifications.ts: \`\`typescript export async function sendNotification( supabase: SupabaseClient, userId: string, notification: { type: NotificationType; title: string; body: string; data?: Record\<string, unknown\>; } ): Promise\<Notification\>; export async function sendBulkNotifications( supabase: SupabaseClient, userIds: string\[\], notification: Omit\<NotificationInput, 'user_id'\> ): Promise\<void\>; \`\`  
* Integrate notification triggers into existing flows:  
* Job matching (T15/T19): When workers are matched → sendBulkNotifications to matched workers  
* Type: job_match, Title: "Pekerjaan Baru di Dekat Anda", Body: job title + category + distance  
* Job status change (T19): When job status changes → notify relevant party  
* Type: job_status, Title: status-specific ("Pekerja Ditemukan", "Pekerjaan Dimulai", "Pekerjaan Selesai")  
* Chat message (T26): When new message received → notify recipient  
* Type: chat_message, Title: sender name, Body: message preview (first 50 chars)  
* Payment (T27): When payment status changes → notify both parties  
* Type: payment, Title: "Pembayaran Diterima" / "Pembayaran Gagal"  
* Shift reminder (T37): Before shift starts → notify worker  
* Type: shift_reminder, Title: "Pengingat Shift", Body: shift title + time + location  
* Set up Web Push (browser notifications):  
* Register service worker for push in apps/web/public/sw.js  
* Use Web Push API (VAPID keys) — NOT Firebase/FCM to keep it simple  
* Create apps/web/app/api/push/subscribe endpoint to store push subscriptions  
* Create push_subscriptions table: id, user_id, endpoint, p256dh, auth, created_at  
* When sendNotification fires → also send web push if subscription exists  
* Add Zod schemas in packages/types/src/notification.ts:  
* NotificationSchema, NotificationFilterSchema  
* NotificationTypeEnum \= z.enum(\['job_match', 'job_status', 'chat_message', 'payment', 'verification', 'shift_reminder', 'attendance'\])  
* Create notification preferences in profiles table:  
* ALTER TABLE profiles ADD COLUMN notification_prefs JSONB DEFAULT '{"job_match": true, "job_status": true, "chat_message": true, "payment": true, "shift_reminder": true}'  
* Check preferences before sending — skip if type is disabled

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT use Firebase Cloud Messaging (FCM) — use Web Push API with VAPID keys for simplicity  
* Do NOT implement email notifications — web push + in-app only  
* Do NOT build a notification center UI — that's part of T41/T42 frontend tasks  
* Do NOT implement real-time notification streaming — use polling (GET /count every 30s) or Supabase Realtime on notifications table  
* Do NOT implement SMS notifications — too expensive for MVP

Dependensi:  
Depends On: T34  
Blocks: T43  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(notifications): add in-app notifications with web push and preference management
