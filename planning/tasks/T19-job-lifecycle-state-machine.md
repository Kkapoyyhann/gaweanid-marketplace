# T19: Job Lifecycle State Machine


Penanggung Jawab:  
Backend Dev B (Jobs + Matching)

**Mengapa task ini penting:** State machine memastikan alur job (open → assigned → in_progress → completed → reviewed) tidak bisa 'loncat' — mencegah bug seperti review sebelum job selesai.

Diagram:  
![Diagram untuk T19][image23]  
Apa yang harus dilakukan:

* Implement job status transition engine in apps/web/app/api/jobs/\[id\]/status/route.ts:  
* Valid transitions:  
* open → matching (client triggers matching via POST /api/matches)  
* open → cancelled (client cancels before matching)  
* matching → assigned (client accepts a worker from applicant list)  
* matching → open (no workers found / client retries)  
* assigned → in_progress (worker starts work)  
* assigned → cancelled (client cancels after assignment)  
* in_progress → completed (worker marks done)  
* completed → reviewed (after both parties submit reviews)  
* Create transition validation function in packages/db/src/job-transitions.ts:  
* validateTransition(currentStatus: JobStatus, newStatus: JobStatus, userRole: UserRole): { valid: boolean; error?: string }  
* Export TRANSITION_MAP constant defining allowed transitions per role  
* Create API endpoint: PATCH /api/jobs/\[id\]/status  
* Request body: { status: JobStatus }  
* Validates: user is participant (job creator or assigned worker), transition is valid for role  
* Updates jobs.status and jobs.updated_at  
* Logs transition in job_status_log table  
* Role-based transition permissions:  
* CLIENT can: trigger matching (open→matching), cancel (open/assigned), confirm completion  
* WORKER can: start work (assigned→in_progress), mark complete (in_progress→completed)  
* SYSTEM: auto-transition completed→reviewed after both reviews submitted (trigger in T11 review API)  
* Reject invalid transitions with 400: { error: "Transisi status tidak valid: \[current\] → \[requested\]" }  
* Reject unauthorized transitions with 403: { error: "Anda tidak memiliki izin untuk mengubah status pekerjaan ini" }  
* Create job_status_log migration (add to T5 schema): \`\`sql CREATE TABLE job_status_log ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), job_id UUID REFERENCES jobs(id) ON DELETE CASCADE, from_status job_status, to_status job_status NOT NULL, changed_by UUID REFERENCES profiles(id), note TEXT, created_at TIMESTAMPTZ DEFAULT now() ); CREATE INDEX idx_status_log_job ON job_status_log(job_id); \`\`  
* Create completion flow endpoints:  
* POST /api/jobs/\[id\]/complete — Worker marks job complete (in_progress→completed)  
* POST /api/jobs/\[id\]/confirm — Client confirms completion (auto-close if both reviewed)  
* Add RLS policy: only job.client_id and job.assigned_worker_id can update status

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add dispute/escalation states (Phase 2)  
* Do NOT add auto-timeout transitions (keep manual for Phase 1)  
* Do NOT add payment triggers on completion (Phase 2 escrow)  
* Do NOT implement undo/rollback for transitions  
* Do NOT add WebSocket/Realtime notifications for status changes (Phase 2)

Dependensi:  
Depends On: T10, T11, T14, T15  
Blocks: T20, T21, T23  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Complete job lifecycle (happy path)  
    Tool: Bash (curl)  
    Preconditions: Client user, worker user, job in 'open' status, worker matched via T15  
    Steps:  
      1\. POST /api/matches (as client) → trigger matching → assert job status \= 'matching'  
      2\. PATCH /api/jobs/{id}/status body={"status":"assigned"} + accept worker → assert 200, status \= 'assigned'  
      3\. PATCH /api/jobs/{id}/status body={"status":"in_progress"} (as worker) → assert 200, status \= 'in_progress'  
      4\. POST /api/jobs/{id}/complete (as worker) → assert 200, status \= 'completed'  
      5\. Query job_status_log WHERE job_id={id} → assert 4 transition entries in correct order  
    Expected Result: Job transitions through all states, each logged with correct changed_by  
    Evidence: .sisyphus/evidence/task-19-lifecycle-happy.txt

  Scenario: Invalid transitions rejected  
    Tool: Bash (curl)  
    Preconditions: Job in 'open' status  
    Steps:  
      1\. PATCH /api/jobs/{id}/status body={"status":"completed"} → assert 400, error contains "Transisi status tidak valid"  
      2\. PATCH /api/jobs/{id}/status body={"status":"in_progress"} (as client) → assert 400 or 403  
      3\. Create new user (non-participant), PATCH /api/jobs/{id}/status body={"status":"cancelled"} → assert 403  
    Expected Result: All invalid transitions properly rejected with correct error messages  
    Evidence: .sisyphus/evidence/task-19-invalid-transitions.txt

  Scenario: Cancellation at various stages  
    Tool: Bash (curl)  
    Preconditions: 3 jobs — one at 'open', one at 'assigned', one at 'in_progress'  
    Steps:  
      1\. PATCH /api/jobs/{open-id}/status body={"status":"cancelled"} (as client) → assert 200  
      2\. PATCH /api/jobs/{assigned-id}/status body={"status":"cancelled"} (as client) → assert 200  
      3\. PATCH /api/jobs/{in_progress-id}/status body={"status":"cancelled"} (as client) → assert 400, error: "Tidak dapat membatalkan pekerjaan yang sedang berlangsung"  
    Expected Result: Cancellation allowed at open/assigned, blocked at in_progress  
    Evidence: .sisyphus/evidence/task-19-cancellation.txt  
Pesan Commit:  
feat(jobs): add job lifecycle state machine with role-based transitions and status logging
