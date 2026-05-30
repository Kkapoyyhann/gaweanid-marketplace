# T20: Job Detail Page + Apply/Accept Flow


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Halaman detail job + alur apply/accept adalah momen krusial di marketplace — di sinilah pekerja dan klien 'bertemu'. UX harus jelas dan tidak membingungkan.

Diagram:  
![Diagram untuk T20][image24]  
Apa yang harus dilakukan:

* Create job detail page at apps/web/app/pekerjaan/\[id\]/page.tsx:  
* Fetch job by ID from Supabase with category join and poster profile  
* Display: judul, deskripsi, kategori, lokasi (map pin via react-leaflet), budget range, tanggal dibuat, status badge  
* Dynamic action buttons based on job_status + user_role:  
* CLIENT viewing own job at open: "Edit" + "Batalkan"  
* CLIENT viewing own job at matching: "Lihat Pelamar" (shows applicant list)  
* CLIENT viewing own job at assigned/in_progress: "Selesaikan Pekerjaan" + worker info card  
* WORKER viewing open job: "Lamar Pekerjaan" button  
* WORKER who already applied: "Sudah Melamar" (disabled, with timestamp)  
* WORKER assigned to this job: status-appropriate actions ("Mulai Kerjakan", "Selesai")  
* Status timeline component showing job lifecycle progression (vertical stepper with icons)  
* Location map: read-only react-leaflet MapContainer showing job pin + 5km radius circle  
* Create applicant list component at apps/web/app/pekerjaan/\[id\]/_components/ApplicantList.tsx:  
* Only visible to job owner when status is matching  
* Fetch from /api/jobs/{id}/applications — list of matched workers  
* Each applicant card shows: nama, foto, rating (stars), jarak (km), jumlah pekerjaan selesai, tarif  
* "Terima" (accept) and "Tolak" (reject) buttons per applicant  
* Accepting triggers PATCH /api/jobs/{id}/status → assigned + sets worker_id  
* Rejecting triggers PATCH /api/jobs/{id}/applications/{app_id} → rejected  
* Create confirmation modals at apps/web/app/pekerjaan/\[id\]/_components/ConfirmModal.tsx:  
* Reusable AlertDialog component (shadcn/ui pattern from packages/ui)  
* Used for: cancel job, accept worker, mark complete, start work  
* All text in Bahasa Indonesia:  
* Cancel: "Yakin ingin membatalkan pekerjaan ini?"  
* Accept: "Terima \[nama\] untuk pekerjaan ini?"  
* Complete: "Tandai pekerjaan sebagai selesai?"  
* Loading state on confirm button, disabled during API call  
* Create status timeline at apps/web/app/pekerjaan/\[id\]/_components/StatusTimeline.tsx:  
* Fetch job_status_log entries for this job  
* Vertical stepper: each step shows status label (Bahasa), timestamp, actor name  
* Current status highlighted with accent color (\#F97316)  
* Past statuses in muted style, future statuses grayed out  
* Icons per status: 📝 open, 🔍 matching, ✅ assigned, 🔨 in_progress, ✔️ completed, ⭐ reviewed  
* Wire all mutations through the transition validation from T19:  
* Import VALID_TRANSITIONS or call /api/jobs/{id}/status which uses validateTransition()  
* Optimistic UI update on button press → revert on error  
* Toast notifications (sonner) for success/error in Bahasa Indonesia  
* After successful accept → redirect to job detail with updated status  
* After successful cancel → redirect to /pekerjaan (job listing)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO payment buttons or checkout flow (Phase 2)  
* NO chat/messaging integration (Phase 2)  
* NO direct worker-to-worker job transfers  
* NO file attachments or image uploads on job detail  
* NO real-time status updates via websocket (use manual refresh or router.refresh())  
* NO editing job details after status moves past open

Dependensi:  
Depends On: T15, T17, T19  
Blocks: T25  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Client views own job and sees applicant list  
    Tool: Playwright  
    Preconditions: Client logged in, job at 'matching' status with 3 matched workers  
    Steps:  
      1\. Navigate to /pekerjaan/{job-id}  
      2\. Assert h1 contains job title text  
      3\. Assert \[data-testid="status-badge"\] shows "Mencocokkan"  
      4\. Assert \[data-testid="applicant-list"\] is visible  
      5\. Assert \[data-testid="applicant-card"\] count \= 3  
      6\. Assert each card contains: nama, rating stars, jarak in km, "Terima" button, "Tolak" button  
      7\. Screenshot: .sisyphus/evidence/task-20-applicant-list.png  
    Expected Result: All 3 applicant cards visible with correct data and action buttons  
    Failure Indicators: Missing applicant cards, buttons not rendered, wrong status badge text  
    Evidence: .sisyphus/evidence/task-20-applicant-list.png

  Scenario: Client accepts a worker from applicant list  
    Tool: Playwright  
    Preconditions: Client logged in, job at 'matching' status with applicants  
    Steps:  
      1\. Navigate to /pekerjaan/{job-id}  
      2\. Click first \[data-testid="btn-terima"\] button  
      3\. Assert confirmation modal appears with text "Terima" and worker name  
      4\. Click \[data-testid="btn-konfirmasi"\] in modal  
      5\. Wait for navigation/page refresh (timeout: 10s)  
      6\. Assert \[data-testid="status-badge"\] now shows "Ditugaskan"  
      7\. Assert \[data-testid="worker-info-card"\] is visible with accepted worker's info  
      8\. Screenshot: .sisyphus/evidence/task-20-accept-worker.png  
    Expected Result: Job transitions to assigned, worker info card appears, applicant list hidden  
    Failure Indicators: Modal doesn't appear, status doesn't change, error toast shown  
    Evidence: .sisyphus/evidence/task-20-accept-worker.png

  Scenario: Worker applies to an open job  
    Tool: Playwright  
    Preconditions: Worker logged in, job at 'open' status, worker within 5km radius  
    Steps:  
      1\. Navigate to /pekerjaan/{job-id}  
      2\. Assert \[data-testid="btn-lamar"\] button text \= "Lamar Pekerjaan"  
      3\. Click \[data-testid="btn-lamar"\]  
      4\. Assert confirmation modal with text "Lamar pekerjaan ini?"  
      5\. Click \[data-testid="btn-konfirmasi"\]  
      6\. Wait for button state change (timeout: 5s)  
      7\. Assert button now shows "Sudah Melamar" and is disabled  
      8\. Screenshot: .sisyphus/evidence/task-20-worker-apply.png  
    Expected Result: Application submitted, button changes to disabled "Sudah Melamar" state  
    Failure Indicators: Button doesn't disable, error toast, application not created in DB  
    Evidence: .sisyphus/evidence/task-20-worker-apply.png

  Scenario: Status timeline displays correct job history  
    Tool: Playwright  
    Preconditions: Job at 'in_progress' status (has been through open → matching → assigned → in_progress)  
    Steps:  
      1\. Navigate to /pekerjaan/{job-id}  
      2\. Assert \[data-testid="status-timeline"\] is visible  
      3\. Assert timeline has 4 completed steps (open, matching, assigned, in_progress)  
      4\. Assert current step (in_progress) has accent color highlight  
      5\. Assert each step shows timestamp in Indonesian locale format  
      6\. Assert future steps (completed, reviewed) are grayed out  
      7\. Screenshot: .sisyphus/evidence/task-20-timeline.png  
    Expected Result: Timeline shows 4 completed steps with correct labels, timestamps, and styling  
    Failure Indicators: Missing steps, wrong order, no timestamps, current step not highlighted  
    Evidence: .sisyphus/evidence/task-20-timeline.png  
Pesan Commit:  
feat(ui): add job detail page with applicant list, status timeline, and apply/accept flow
