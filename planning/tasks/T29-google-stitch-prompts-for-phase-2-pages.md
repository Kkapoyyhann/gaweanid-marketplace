# T29: Google Stitch Prompts for Phase 2 Pages


Penanggung Jawab:  
UI/UX Designer

**Mengapa task ini penting:** Design prompt Phase 2 memastikan halaman baru (chat, payment, dispute) konsisten dengan desain Phase 1\.

Diagram:  
![Diagram untuk T29][image33]  
Apa yang harus dilakukan:

* Create detailed Google Stitch prompts for all Phase 2 UI pages in docs/stitch-prompts/phase-2/:  
* **Chat Pages** (docs/stitch-prompts/phase-2/chat.md):  
* Chat list page: conversation list with avatar, last message preview, unread badge, timestamp. Empty state: "Belum ada percakapan". Filter tabs: Semua / Belum Dibaca  
* Chat conversation page: message bubbles (left \= other, right \= self), system messages (centered, gray), typing indicator ("sedang mengetik..."), message input with send button, job reference card at top showing job title + status  
* Design specs: WhatsApp-inspired layout (familiar to Indonesian users), blue bubbles for sent, gray for received, timestamps on each bubble, scroll-to-bottom button when new message  
* **Payment Pages** (docs/stitch-prompts/phase-2/payments.md):  
* Payment initiation page: job summary card (title, worker, amount), payment method selector (Bank Transfer, E-Wallet, QRIS tabs), amount breakdown (subtotal, biaya layanan 10%, total), "Bayar Sekarang" CTA button  
* Payment status page: large status icon (pending/success/failed), transaction details, countdown timer for pending, "Kembali ke Pekerjaan" button  
* Payment history page: transaction list with status badges (Menunggu Pembayaran/Ditahan/Selesai/Dikembalikan), amount, date, worker/client name, filter by status  
* Design specs: Xendit-inspired payment flow, green for success, yellow for pending, red for failed  
* **Verification Pages** (docs/stitch-prompts/phase-2/verification.md):  
* Worker verification submission page: step-by-step form (1. Upload KTP, 2\. Upload selfie, 3\. Nomor KTP), image upload area with camera icon, preview of uploaded images, progress indicator, "Kirim Verifikasi" button  
* Verification status page: current status with icon (Menunggu Review / Disetujui / Ditolak), rejection reason display with re-upload option, estimated review time  
* Admin verification queue: table/card list of pending verifications, KTP image + selfie side-by-side viewer, worker info display, Approve/Reject buttons with rejection reason modal  
* Design specs: Clean, trust-building design with blue/green tones, verified badge (✓) prominent  
* **Dispute Pages** (docs/stitch-prompts/phase-2/disputes.md):  
* Dispute submission form: job reference, reason selector (dropdown: Pekerjaan tidak sesuai / Pekerja tidak datang / Kerusakan / Lainnya), description textarea, evidence upload (up to 3 images), "Ajukan Sengketa" button  
* Dispute status page: timeline of dispute events, current status, messages between parties + admin, resolution outcome  
* Admin dispute management: dispute queue with priority/age, detail view with evidence, three-party view (client, worker, admin notes), resolution actions (refund/partial/reject)  
* Design specs: Formal but approachable, clear status indicators, orange/yellow for pending disputes  
* Each prompt must include:  
* **Visual style**: Primary \#1E40AF (deep blue), Accent \#F97316 (warm orange), consistent with Phase 1  
* **Layout**: Mobile-first responsive, follow Phase 1 navigation patterns (sidebar on desktop, bottom nav on mobile)  
* **UI Language**: All text in Bahasa Indonesia with specific placeholder text  
* **States**: Empty state, loading state, error state, success state for each page  
* **Component specs**: Button sizes, spacing, font sizes, icon names (Lucide)  
* **Responsive**: Mobile (375px), tablet (768px), desktop (1280px) breakpoints

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* DO NOT generate designs yourself — only provide the text prompts  
* DO NOT include video call or voice chat UI (not in Phase 2 scope)  
* DO NOT include B2B-specific pages (Phase 3)  
* DO NOT deviate from the Phase 1 visual design system

Dependensi:  
Depends On: T25  
Blocks: T30, T31, T33  
Referensi:

* docs/stitch-prompts/phase-1/ — Phase 1 Stitch prompt format and structure (from T6). Follow same format exactly  
* packages/ui/src/ — Shared UI component names available (Button, Input, Card, Badge, etc.) from T8 **API/Type References** (contracts to implement against):  
* packages/types/src/chat.ts — Chat/message types for structuring chat UI prompts (from T26)  
* packages/types/src/payments.ts — Transaction types and status enums for payment page prompts (from T27)  
* packages/types/src/verification.ts — Verification types for verification page prompts (from T28) **External References** (libraries and frameworks):  
* Google Stitch: https://stitch.withgoogle.com — Target design generation tool  
* Lucide Icons: https://lucide.dev/icons — Icon names to reference in prompts  
* WhatsApp Web UI — Reference for chat interface patterns (familiar to Indonesian users)  
* Gojek app — Reference for payment flow patterns in Indonesian market

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Verify prompt files exist and contain required sections  
    Tool: Bash (node script)  
    Preconditions: T29 task completed  
    Steps:  
      1\. Check docs/stitch-prompts/phase-2/ directory contains 4 .md files: chat.md, payments.md, verification.md, disputes.md  
      2\. For each file, grep for required keywords:  
         - '\#1E40AF' and '\#F97316' (color references)  
         - 'Bahasa Indonesia' or Indonesian text like 'Bayar', 'Kirim', 'Ajukan'  
         - '375px' or 'mobile' (responsive mention)  
         - 'empty state' or 'kosong' (empty state)  
         - 'loading' (loading state)  
      3\. Assert: all 4 files exist, all contain required sections  
    Expected Result: All Phase 2 Stitch prompt files present with complete design specifications  
    Failure Indicators: Missing files, missing color references, no mobile breakpoints, no Indonesian text  
    Evidence: .sisyphus/evidence/task-29-stitch-prompts-check.txt

  Scenario: Verify consistency with Phase 1 prompts  
    Tool: Bash (diff/grep)  
    Preconditions: Phase 1 prompts (T6) and Phase 2 prompts (T29) both complete  
    Steps:  
      1\. Compare heading structure of Phase 1 vs Phase 2 prompt files — same format?  
      2\. Verify color palette matches Phase 1 prompts  
      3\. Verify component naming conventions match Phase 1  
      4\. Check that Phase 2 navigation references match Phase 1 layout patterns  
    Expected Result: Phase 2 prompts follow Phase 1 format and design system consistently  
    Failure Indicators: Different heading formats, conflicting colors, inconsistent component names  
    Evidence: .sisyphus/evidence/task-29-consistency-check.txt  
Pesan Commit:  
docs(stitch): add Google Stitch design prompts for Phase 2 pages (chat, payments, verification, disputes)
