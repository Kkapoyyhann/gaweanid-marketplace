# T33: Admin Disputes Panel + Worker Verification Queue


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Admin harus bisa melihat dan menangani dispute + antrian verifikasi. Ini 'customer service' internal platform.

Diagram:  
![Diagram untuk T33][image37]  
Apa yang harus dilakukan:

* Build admin-facing pages for dispute management and worker verification using T29 Stitch design prompts:  
* **Dispute Management Pages** (apps/admin/app/disputes/):  
* **Disputes List Page** (apps/admin/app/disputes/page.tsx):  
* Table view with columns: ID (truncated UUID), Pelapor (filed_by name), Terlapor (filed_against name), Pekerjaan (job title), Alasan (reason badge), Status (color-coded badge), Tanggal (date)  
* Status badge colors: open → yellow, under_review → blue, resolved_refund → green, resolved_partial → orange, resolved_rejected → red, closed → gray  
* Filter by status dropdown + search by job title or user name  
* Sort by date (newest first default)  
* Click row navigates to dispute detail  
* **Dispute Detail Page** (apps/admin/app/disputes/\[id\]/page.tsx):  
* Header: dispute ID, status badge, date filed  
* Two-column layout:  
* Left: Dispute info (reason, description, evidence gallery with lightbox), job summary card, transaction summary card  
* Right: Action panel  
* Evidence gallery: thumbnails that expand to full-size in lightbox/modal (using signed URLs from T32 API)  
* Admin notes textarea (private, not visible to users)  
* Action buttons based on current status:  
* If 'open': "Mulai Review" button → sets status to 'under_review'  
* If 'under_review': Resolution form with:  
* Radio buttons: "Refund Penuh" | "Refund Sebagian" | "Tolak Laporan"  
* If partial: amount input field  
* Resolution description textarea (required, visible to both parties)  
* "Selesaikan Sengketa" submit button  
* Timeline/activity log at bottom showing status changes with timestamps  
* **Worker Verification Queue** (apps/admin/app/verifikasi/):  
* **Verification Queue Page** (apps/admin/app/verifikasi/page.tsx):  
* Card grid or table of pending verifications  
* Each card shows: worker name, submission date, status badge (Menunggu/Disetujui/Ditolak)  
* Count badge in sidebar nav: number of pending verifications  
* Filter tabs: "Menunggu Review" | "Disetujui" | "Ditolak" | "Semua"  
* **Verification Detail Page** (apps/admin/app/verifikasi/\[id\]/page.tsx):  
* Side-by-side viewer: KTP image (left) + Selfie image (right) using signed URLs from T28  
* Worker information: name, email, phone, registration date  
* KTP details: number (masked: 3578****8901), full name on KTP  
* Previous submission history (if re-submitted after rejection)  
* Action buttons:  
* "Setujui" (green) → approves verification, sets worker_profiles.is_verified \= true  
* "Tolak" (red) → opens modal with rejection reason textarea (required)  
* **Admin sidebar navigation update** (apps/admin/app/layout.tsx):  
* Add "Sengketa" nav item with pending count badge  
* Add "Verifikasi" nav item with pending count badge  
* All text in Bahasa Indonesia  
* Responsive but desktop-first (admin panels primarily used on desktop)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement automated dispute resolution logic in frontend  
* Do NOT show admin_notes to non-admin users (only used in admin panel)  
* Do NOT allow batch operations on disputes (one at a time for Phase 2)  
* Do NOT implement email notifications for dispute status changes (future enhancement)  
* Do NOT show unmasked KTP numbers in the admin panel (mask middle digits)

Dependensi:  
Depends On: T28, T29, T32  
Blocks: T34  
Referensi:

* apps/admin/app/users/page.tsx — Admin table page pattern with filters, badges, row click navigation (from T24)  
* apps/admin/app/layout.tsx — Admin sidebar navigation layout for adding new nav items (from T24)  
* apps/admin/app/jobs/page.tsx — Admin list page with status filtering (from T24) **API/Type References** (contracts to implement against):  
* packages/types/src/dispute.ts — Dispute, DisputeReason, DisputeStatus, ResolveDisputeInput schemas (from T32)  
* apps/web/app/api/disputes/\[id\]/review/route.ts — PATCH start review endpoint (from T32)  
* apps/web/app/api/disputes/\[id\]/resolve/route.ts — PATCH resolve dispute endpoint (from T32)  
* apps/web/app/api/verification/queue/route.ts — GET verification queue endpoint (from T28)  
* apps/web/app/api/verification/\[id\]/review/route.ts — PATCH approve/reject verification (from T28) **External References** (libraries and frameworks):  
* @tanstack/react-table: https://tanstack.com/table/latest — For sortable, filterable dispute table  
* Lucide icons: https://lucide.dev/icons — Status icons (AlertTriangle for disputes, Shield for verification)  
* Supabase signed URLs: client-side fetch of signed image URLs for KTP/evidence viewer

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Admin resolves a dispute via the disputes panel  
    Tool: Playwright  
    Preconditions: Admin authenticated, 3 disputes exist (1 open, 1 under_review, 1 resolved), admin panel running  
    Steps:  
      1\. Navigate to /disputes  
      2\. Wait for selector 'table tbody tr' (timeout: 10s)  
      3\. Assert: 3 rows in disputes table  
      4\. Assert: status badges show correct colors (yellow for open, blue for under_review, green for resolved)  
      5\. Click status filter dropdown, select 'open'  
      6\. Assert: 1 row visible  
      7\. Click the open dispute row  
      8\. Assert: navigated to /disputes/{id}  
      9\. Assert: dispute detail shows reason, description, and evidence thumbnails  
      10\. Click evidence thumbnail → assert lightbox/modal opens with full-size image  
      11\. Close lightbox  
      12\. Click 'Mulai Review' button  
      13\. Assert: status badge changes to 'under_review' (blue)  
      14\. Select 'Refund Penuh' radio button  
      15\. Type 'Pekerjaan tidak sesuai deskripsi, refund penuh diberikan.' in resolution textarea  
      16\. Click 'Selesaikan Sengketa'  
      17\. Assert: status changes to 'resolved_refund' (green)  
      18\. Assert: action buttons no longer visible (dispute resolved)  
      19\. Screenshot: .sisyphus/evidence/task-33-dispute-resolve.png  
    Expected Result: Full dispute resolution flow works from list → detail → review → resolve  
    Failure Indicators: Table not loading, status not updating, lightbox broken, form submission fails  
    Evidence: .sisyphus/evidence/task-33-dispute-resolve.png

  Scenario: Admin approves worker verification  
    Tool: Playwright  
    Preconditions: Admin authenticated, 2 pending verifications exist, admin panel running  
    Steps:  
      1\. Navigate to /verifikasi  
      2\. Assert: sidebar 'Verifikasi' nav item shows badge with count '2'  
      3\. Assert: 2 verification cards/rows visible with status 'Menunggu Review'  
      4\. Click first verification card  
      5\. Assert: navigated to /verifikasi/{id}  
      6\. Assert: KTP image visible on left, selfie on right (side-by-side)  
      7\. Assert: KTP number is masked (e.g., '3578****8901')  
      8\. Assert: worker name, email, phone displayed  
      9\. Click 'Setujui' button  
      10\. Assert: success notification shown  
      11\. Navigate back to /verifikasi  
      12\. Assert: only 1 pending verification remaining, badge updated to '1'  
      13\. Screenshot: .sisyphus/evidence/task-33-verify-approve.png  
    Expected Result: Verification approval flow works, verified status propagated, queue count updated  
    Failure Indicators: Images not loading (signed URL issue), KTP number unmasked, count badge not updated  
    Evidence: .sisyphus/evidence/task-33-verify-approve.png

  Scenario: Admin rejects verification with reason  
    Tool: Playwright  
    Preconditions: Admin authenticated, 1 pending verification exists  
    Steps:  
      1\. Navigate to /verifikasi/{id}  
      2\. Click 'Tolak' button  
      3\. Assert: rejection reason modal appears  
      4\. Try submitting without reason → assert form validation prevents submission  
      5\. Type 'Foto KTP buram dan tidak terbaca. Silakan upload ulang foto yang lebih jelas.'  
      6\. Click 'Kirim Penolakan' in modal  
      7\. Assert: verification status changes to 'Ditolak'  
      8\. Assert: rejection reason visible in detail page  
      9\. Navigate to /verifikasi, click 'Ditolak' filter tab  
      10\. Assert: rejected verification appears in filtered list  
      11\. Screenshot: .sisyphus/evidence/task-33-verify-reject.png  
    Expected Result: Rejection requires reason, modal validation works, status updated in queue  
    Failure Indicators: Can reject without reason, modal doesn't appear, status not updated  
    Evidence: .sisyphus/evidence/task-33-verify-reject.png  
Pesan Commit:  
feat(admin): add dispute management panel and worker verification queue with evidence viewer
