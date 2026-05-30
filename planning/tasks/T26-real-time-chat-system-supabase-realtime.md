# T26: Real-Time Chat System (Supabase Realtime)


Penanggung Jawab:  
Backend Dev A (Auth + Users)

**Mengapa task ini penting:** Chat real-time memungkinkan klien dan pekerja berkomunikasi langsung tanpa WhatsApp. Ini meningkatkan kepercayaan dan mengurangi friction.

Diagram:  
![Diagram untuk T26][image30]  
Apa yang harus dilakukan:

* Create database tables for the chat system:  
* conversations table: id (uuid PK), job_id (FK → jobs), client_id (FK → profiles), worker_id (FK → profiles), created_at, updated_at, status (enum: active/archived/closed)  
* messages table: id (uuid PK), conversation_id (FK → conversations), sender_id (FK → profiles), content (text, max 2000 chars), message_type (enum: text/system/image), is_read (boolean default false), created_at  
* Add RLS policies: users can only read/write messages in conversations where they are participant (client_id or worker_id)  
* Add index on conversations(job_id) and messages(conversation_id, created_at)  
* Create Supabase migration file: supabase/migrations/YYYYMMDD_chat_tables.sql  
* Implement API route handlers in apps/web/app/api/chat/:  
* POST /api/chat/conversations — Create conversation when job is assigned (auto-create on job status → assigned). Body: { job_id }. Validate: both parties exist, job status is 'assigned' or 'in_progress'. Returns conversation object  
* GET /api/chat/conversations — List user's conversations with last message preview + unread count. Paginated (limit/offset). Sorted by last message timestamp descending  
* GET /api/chat/conversations/\[id\]/messages — Get messages for conversation. Paginated (cursor-based using message created_at). Validate participant access  
* POST /api/chat/conversations/\[id\]/messages — Send a message. Body: { content, message_type? }. Validate: sender is participant, conversation is active, content ≤ 2000 chars. Insert message + update conversation.updated_at  
* PATCH /api/chat/conversations/\[id\]/read — Mark all messages as read for current user up to a given timestamp  
* Set up Supabase Realtime channel subscription pattern:  
* Create helper packages/db/src/realtime.ts with subscribeToConversation(conversationId, onMessage) function  
* Use Supabase .channel() API to listen for INSERT events on messages table filtered by conversation_id  
* Include presence tracking: typing indicator via Supabase Realtime Presence  
* Add Zod schemas in packages/types/src/chat.ts:  
* CreateConversationSchema, SendMessageSchema, ConversationResponse, MessageResponse  
* System messages: auto-insert system messages on job status changes (e.g., "Pekerjaan dimulai", "Pekerjaan selesai")

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO file/image upload in messages (Phase 2 scope: text + system messages only)  
* NO group chats — only 1:1 between client and worker per job  
* NO message editing or deletion  
* NO push notifications for new messages (Phase 3)  
* NO end-to-end encryption  
* DO NOT create conversations for jobs in 'open' or 'matching' status

Dependensi:  
Depends On: T25  
Blocks: T30  
Referensi:

* apps/web/app/api/jobs/route.ts — API route handler pattern with Zod validation + requireAuth() + error handling (from T10)  
* packages/db/src/job-transitions.ts — State validation pattern to reference for auto-creating conversations on job transition (from T19)  
* supabase/migrations/ — Existing migration file naming convention and SQL patterns (from T5)  
* apps/web/app/api/reviews/route.ts — GET with pagination pattern (from T11) **API/Type References** (contracts to implement against):  
* packages/types/src/jobs.ts — Job status enum, job_id type reference (from T10)  
* packages/types/src/index.ts — Barrel export pattern for adding chat types (from T7)  
* packages/db/src/client.ts — Supabase client initialization pattern (from T8) **External References** (libraries and frameworks):  
* Supabase Realtime docs: https://supabase.com/docs/guides/realtime — Channel subscriptions, Presence, Broadcast  
* Supabase Realtime with RLS: https://supabase.com/docs/guides/realtime/postgres-changes — How to listen to INSERT/UPDATE with RLS enabled  
* Supabase Presence: https://supabase.com/docs/guides/realtime/presence — Typing indicators pattern

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Send and receive message in real-time  
    Tool: Bash (curl) + Playwright  
    Preconditions: Two users authenticated (client + worker), job in 'assigned' status, conversation created  
    Steps:  
      1\. curl -X POST /api/chat/conversations -H 'Authorization: Bearer {client_token}' -d '{"job_id": "{assigned_job_id}"}' — assert 201, save conversation_id  
      2\. Open Playwright browser as worker, navigate to /chat/{conversation_id}, subscribe to Realtime channel  
      3\. curl -X POST /api/chat/conversations/{id}/messages -H 'Authorization: Bearer {client_token}' -d '{"content": "Halo, kapan bisa datang?"}'  
      4\. Assert: Playwright receives the message within 2 seconds via Realtime subscription  
      5\. Assert: GET /api/chat/conversations/{id}/messages returns the message with correct sender_id and content  
    Expected Result: Message appears in real-time for the other participant, stored in database  
    Failure Indicators: Message not received via Realtime, message not persisted, wrong sender_id  
    Evidence: .sisyphus/evidence/task-26-realtime-chat.txt

  Scenario: RLS blocks unauthorized conversation access  
    Tool: Bash (curl)  
    Preconditions: Conversation between user A (client) and user B (worker), user C exists but is not a participant  
    Steps:  
      1\. curl -X GET /api/chat/conversations/{id}/messages -H 'Authorization: Bearer {user_c_token}' — assert 403 or empty result  
      2\. curl -X POST /api/chat/conversations/{id}/messages -H 'Authorization: Bearer {user_c_token}' -d '{"content": "hacked"}' — assert 403  
      3\. curl -X GET /api/chat/conversations -H 'Authorization: Bearer {user_c_token}' — assert user C's list does NOT include this conversation  
    Expected Result: Non-participant gets 403 or empty results, cannot send messages  
    Failure Indicators: User C can read or send messages in conversations they don't belong to  
    Evidence: .sisyphus/evidence/task-26-rls-block.txt

  Scenario: System message on job status change  
    Tool: Bash (curl)  
    Preconditions: Conversation exists for assigned job  
    Steps:  
      1\. curl -X PATCH /api/jobs/{id}/status -d '{"status": "in_progress"}' -H 'Authorization: Bearer {worker_token}'  
      2\. GET /api/chat/conversations/{conv_id}/messages  
      3\. Assert: last message is system type with content containing "Pekerjaan dimulai" or equivalent  
    Expected Result: System message auto-inserted when job status changes  
    Failure Indicators: No system message found, wrong message_type, missing content  
    Evidence: .sisyphus/evidence/task-26-system-message.txt  
Pesan Commit:  
feat(chat): add real-time chat system with Supabase Realtime, conversations, messages, RLS, and typing presence
