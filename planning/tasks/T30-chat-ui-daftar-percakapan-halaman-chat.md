# T30: Chat UI — Daftar Percakapan & Halaman Chat


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Chat UI harus real-time, responsif, dan familiar (mirip WhatsApp). Ini fitur yang paling sering dipakai setelah matching.

Diagram:  
![Diagram untuk T30][image34]  
Apa yang harus dilakukan:

* Implement the real-time chat interface consuming T26 APIs and following T29 Stitch design prompts:  
* **Chat List Page** (apps/web/app/(dashboard)/chat/page.tsx):  
* Fetch conversations via GET /api/chat/conversations  
* Render conversation cards: avatar (first letter fallback), participant name, last message preview (truncated 50 chars), unread count badge (red circle), relative timestamp ("2 menit lalu", "kemarin")  
* Empty state: illustration + "Belum ada percakapan" + "Percakapan akan muncul saat Anda menerima atau memposting pekerjaan"  
* Filter tabs at top: "Semua" | "Belum Dibaca"  
* Tapping a conversation navigates to /chat/\[conversationId\]  
* Sort by last_message_at DESC  
* **Chat Conversation Page** (apps/web/app/(dashboard)/chat/\[conversationId\]/page.tsx):  
* Header: back arrow, participant name + avatar, job reference chip (job title + status badge)  
* Message list: scrollable container, auto-scroll to bottom on new messages  
* Message bubbles: sent \= right-aligned blue (\#1E40AF), received \= left-aligned gray (\#F3F4F6), system messages \= centered italic gray  
* Each bubble shows: message text, timestamp (HH:mm), sent/read indicator  
* Typing indicator: "sedang mengetik..." with animated dots when other user is typing  
* Message input bar: text input with placeholder "Ketik pesan...", send button (orange \#F97316), disabled when empty  
* On send: call POST /api/chat/conversations/{id}/messages, optimistic UI update  
* **Real-time subscriptions** (packages/db/src/realtime.ts):  
* Use subscribeToConversation(conversationId) from T26 for live message streaming  
* Subscribe to conversation list for unread count updates  
* Handle connection drops: show "Menghubungkan ulang..." banner, auto-reconnect  
* **Shared components** (packages/ui/src/chat/):  
* ChatBubble.tsx — Message bubble with sent/received variants  
* ConversationCard.tsx — Chat list item card  
* TypingIndicator.tsx — Animated typing dots  
* ChatInput.tsx — Message input with send button  
* All text in Bahasa Indonesia  
* Mobile-first responsive: chat list full width on mobile, side panel on desktop (\>1024px)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement file/image sharing in chat (Phase 3+)  
* Do NOT add voice messages or video calls  
* Do NOT implement message deletion or editing  
* Do NOT add read receipts beyond simple sent indicator  
* Do NOT build group chat — only 1-to-1 conversations

Dependensi:  
Depends On: T26, T29  
Blocks: T34  
Referensi:

* apps/web/app/(dashboard)/pekerjaan/page.tsx — Dashboard page layout pattern with tabs, loading states, empty states (from T15)  
* packages/ui/src/components/ — Shared component structure: how to export from packages/ui barrel (from T5)  
* apps/web/app/(dashboard)/layout.tsx — Dashboard layout with sidebar navigation (from T15) **API/Type References** (contracts to implement against):  
* packages/types/src/chat.ts — Conversation, Message, MessageInput Zod schemas (from T26)  
* apps/web/app/api/chat/conversations/route.ts — GET conversations list endpoint (from T26)  
* apps/web/app/api/chat/conversations/\[id\]/messages/route.ts — GET/POST messages endpoint (from T26)  
* packages/db/src/realtime.ts — subscribeToConversation() function for Supabase Realtime (from T26) **External References** (libraries and frameworks):  
* Supabase Realtime client: https://supabase.com/docs/guides/realtime/concepts — Channel subscription patterns  
* Tailwind CSS scroll utilities: overflow-y-auto, scroll-smooth, snap-end  
* date-fns/locale/id: Indonesian locale for relative time formatting ("2 menit lalu", "kemarin")

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Chat list loads and displays conversations  
    Tool: Playwright  
    Preconditions: User authenticated as CLIENT with 3 existing conversations (1 unread)  
    Steps:  
      1\. Navigate to /chat  
      2\. Wait for selector '.conversation-card' (timeout: 10s)  
      3\. Assert: 3 conversation cards visible  
      4\. Assert: first card shows last message preview (max 50 chars)  
      5\. Assert: unread conversation shows red badge with count  
      6\. Click 'Belum Dibaca' filter tab  
      7\. Assert: only 1 conversation card visible (the unread one)  
      8\. Screenshot: .sisyphus/evidence/task-30-chat-list.png  
    Expected Result: Chat list renders with correct data, filter works  
    Failure Indicators: No cards rendered, unread badge missing, filter shows wrong count  
    Evidence: .sisyphus/evidence/task-30-chat-list.png

  Scenario: Send and receive messages in real-time  
    Tool: Playwright  
    Preconditions: Two browser contexts (Client A and Worker B) both authenticated, existing conversation between them  
    Steps:  
      1\. Context A: Navigate to /chat/{conversationId}  
      2\. Assert: message history loads with existing messages  
      3\. Context A: Type 'Halo, kapan bisa mulai kerja?' into '.chat-input textarea'  
      4\. Context A: Click '.chat-send-button'  
      5\. Assert (Context A): New message appears as blue bubble on right side (optimistic)  
      6\. Assert (Context B): Within 3s, new message appears as gray bubble on left side (real-time)  
      7\. Context B: Type 'Besok pagi bisa, Pak' and send  
      8\. Assert (Context A): Within 3s, Worker B's reply appears as gray bubble  
      9\. Screenshot both contexts: .sisyphus/evidence/task-30-realtime-chat.png  
    Expected Result: Messages sent and received in real-time across two browser sessions  
    Failure Indicators: Message not appearing in other context, \>5s delay, wrong bubble alignment  
    Evidence: .sisyphus/evidence/task-30-realtime-chat.png

  Scenario: Empty state and mobile responsiveness  
    Tool: Playwright  
    Preconditions: User authenticated as new CLIENT with zero conversations  
    Steps:  
      1\. Navigate to /chat  
      2\. Assert: empty state visible with text 'Belum ada percakapan'  
      3\. Assert: sub-text 'Percakapan akan muncul saat Anda menerima atau memposting pekerjaan' visible  
      4\. Set viewport to 375x812 (iPhone)  
      5\. Assert: chat list takes full width, no sidebar visible  
      6\. Set viewport to 1440x900 (desktop)  
      7\. Assert: split-panel layout visible (list on left, placeholder on right)  
      8\. Screenshot both viewports: .sisyphus/evidence/task-30-responsive.png  
    Expected Result: Empty state displays correctly, responsive layout switches between mobile and desktop  
    Failure Indicators: Empty state text missing, layout broken on mobile, no split-panel on desktop  
    Evidence: .sisyphus/evidence/task-30-responsive.png  
Pesan Commit:  
feat(chat-ui): implement chat list and conversation pages with real-time messaging
