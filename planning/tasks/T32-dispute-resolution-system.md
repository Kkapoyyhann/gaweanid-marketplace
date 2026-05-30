# T32: Dispute Resolution System


Penanggung Jawab:  
Backend Dev C (Reviews + Payments + Admin)

**Mengapa task ini penting:** Dispute resolution menangani masalah yang pasti akan terjadi — pekerja tidak datang, kualitas buruk, dll. Tanpa ini, user tidak punya jalan keluar.

Diagram:  
![Diagram untuk T32][image36]  
Apa yang harus dilakukan:

* Build the dispute submission, management, and resolution system:  
* **Database migration** (packages/db/supabase/migrations/XXX_disputes.sql):  
* Create disputes table:  
* id UUID PRIMARY KEY DEFAULT gen_random_uuid()  
* job_id UUID REFERENCES jobs(id) NOT NULL  
* transaction_id UUID REFERENCES transactions(id) — nullable if no payment yet  
* filed_by UUID REFERENCES profiles(id) NOT NULL  
* filed_against UUID REFERENCES profiles(id) NOT NULL  
* reason TEXT NOT NULL CHECK (reason IN ('service_not_matching', 'worker_no_show', 'property_damage', 'payment_issue', 'other'))  
* description TEXT NOT NULL (min 20 chars, max 2000 chars)  
* evidence_urls TEXT\[\] DEFAULT '{}' — URLs to uploaded evidence images in Supabase Storage  
* status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved_refund', 'resolved_partial', 'resolved_rejected', 'closed'))  
* admin_notes TEXT — internal admin notes  
* resolution TEXT — final resolution description visible to both parties  
* resolved_by UUID REFERENCES profiles(id) — admin who resolved  
* resolved_at TIMESTAMPTZ  
* created_at TIMESTAMPTZ DEFAULT now()  
* updated_at TIMESTAMPTZ DEFAULT now()  
* Add RLS policies:  
* Client/Worker: Can SELECT own disputes (filed_by \= auth.uid() OR filed_against \= auth.uid())  
* Client/Worker: Can INSERT disputes only where filed_by \= auth.uid()  
* Admin: Full SELECT/UPDATE access on all disputes  
* Nobody can DELETE disputes (immutable audit trail)  
* Add indexes: idx_disputes_job_id, idx_disputes_status, idx_disputes_filed_by  
* **Supabase Storage bucket** dispute-evidence:  
* Private bucket — only authenticated users can upload  
* Max 5MB per image, JPEG/PNG only  
* Path pattern: dispute-evidence/{dispute_id}/{filename}  
* Signed URLs for admin access (1 hour expiry)  
* **API endpoints**:  
* POST /api/disputes — Submit a dispute:  
* Body: { job_id, reason, description, evidence_files\[\] }  
* Validate: job must exist, caller must be participant (client or worker on this job)  
* Validate: job status must be 'in_progress' or 'completed' (can't dispute open/cancelled jobs)  
* Validate: no existing open dispute for same job by same user  
* Upload evidence files to Supabase Storage  
* Create dispute with status 'open'  
* Response: 201 with dispute object  
* GET /api/disputes — List user's disputes:  
* Returns disputes where filed_by \= user OR filed_against \= user  
* Include pagination (limit/offset)  
* Include related job title and counterparty name  
* Filter by status query param  
* GET /api/disputes/\[id\] — Get dispute detail:  
* Include full dispute data, job info, evidence signed URLs  
* If admin: include admin_notes  
* If not participant or admin: 403  
* PATCH /api/disputes/\[id\]/review — Admin starts review:  
* Admin only — sets status to 'under_review'  
* Body: { admin_notes? }  
* PATCH /api/disputes/\[id\]/resolve — Admin resolves dispute:  
* Admin only  
* Body: { resolution_type: 'refund' | 'partial' | 'rejected', resolution: string, admin_notes? }  
* If 'refund': call refundToClient(transaction_id) from T27 escrow module  
* If 'partial': call partialRefund(transaction_id, amount) — new function in escrow.ts  
* If 'rejected': update status to 'resolved_rejected', no financial action  
* Set resolved_by, resolved_at, resolution text  
* **Zod schemas** (packages/types/src/dispute.ts):  
* DisputeReason enum: 'service_not_matching' | 'worker_no_show' | 'property_damage' | 'payment_issue' | 'other'  
* DisputeStatus enum: 'open' | 'under_review' | 'resolved_refund' | 'resolved_partial' | 'resolved_rejected' | 'closed'  
* CreateDisputeInput: job_id, reason, description (20-2000 chars)  
* ResolveDisputeInput: resolution_type, resolution text, admin_notes?  
* Dispute: full dispute object with relations  
* **Escrow extension** (packages/db/src/escrow.ts):  
* Add partialRefund(transactionId: string, refundAmount: number) — releases partial amount to client, remainder to worker  
* Add getTransactionByJobId(jobId: string) — helper to find transaction for a job

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT allow users to resolve their own disputes (admin-only resolution)  
* Do NOT implement automated dispute resolution or AI mediation  
* Do NOT allow disputes on cancelled or open jobs  
* Do NOT delete disputes — they are an immutable audit trail  
* Do NOT expose admin_notes to non-admin users

Dependensi:  
Depends On: T27  
Blocks: T33  
Referensi:

* apps/web/app/api/reviews/route.ts — Review submission pattern: validation, auth check, insert with relations (from T11)  
* packages/db/src/escrow.ts — Existing escrow functions: createEscrowPayment(), releaseEscrowToWorker(), refundToClient() (from T27) — extend with partialRefund()  
* packages/db/src/job-transitions.ts — State machine pattern: validateTransition() + TRANSITION_MAP (from T19) — reference for dispute status transitions  
* apps/web/app/api/verification/submit/route.ts — File upload pattern with Supabase Storage (from T28) **API/Type References** (contracts to implement against):  
* packages/types/src/job.ts — Job type with job_status for validation (from T10)  
* packages/types/src/payment.ts — Transaction type for linking disputes to payments (from T27)  
* packages/db/src/auth-helpers.ts — requireAuth(), requireAdmin(), getUser() (from T9) **External References** (libraries and frameworks):  
* Supabase Storage upload: https://supabase.com/docs/guides/storage/uploads — For evidence file handling  
* Supabase signed URLs: https://supabase.com/docs/reference/javascript/storage-from-createsignedurl

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Client submits dispute with evidence  
    Tool: Bash (curl)  
    Preconditions: Client authenticated, job in 'completed' status, transaction exists with status 'held'  
    Steps:  
      1\. curl -X POST /api/disputes -H 'Authorization: Bearer {client_token}' -F 'job_id={job_id}' -F 'reason=service_not_matching' -F 'description=Pekerjaan tidak sesuai dengan deskripsi. Teknisi AC hanya membersihkan filter, tidak melakukan servis penuh seperti yang dijanjikan.' -F 'evidence=@test-evidence.jpg'  
      2\. Assert: 201 response with dispute_id, status \= 'open'  
      3\. Assert: evidence file uploaded to dispute-evidence/{dispute_id}/  
      4\. curl -X GET /api/disputes -H 'Authorization: Bearer {client_token}'  
      5\. Assert: dispute appears in list with job title and counterparty name  
      6\. curl -X GET /api/disputes/{id} -H 'Authorization: Bearer {client_token}'  
      7\. Assert: full dispute detail returned with evidence signed URLs  
    Expected Result: Dispute created successfully with evidence uploaded  
    Failure Indicators: 400/500 response, file not uploaded, dispute not in list  
    Evidence: .sisyphus/evidence/task-32-submit-dispute.txt

  Scenario: Admin resolves dispute with full refund  
    Tool: Bash (curl)  
    Preconditions: Open dispute exists linked to transaction with 'held' status  
    Steps:  
      1\. curl -X PATCH /api/disputes/{id}/review -H 'Authorization: Bearer {admin_token}' -d '{"admin_notes": "Checking evidence photos"}'  
      2\. Assert: status changes to 'under_review'  
      3\. curl -X PATCH /api/disputes/{id}/resolve -H 'Authorization: Bearer {admin_token}' -d '{"resolution_type": "refund", "resolution": "Refund penuh diberikan karena pekerjaan tidak sesuai deskripsi.", "admin_notes": "Evidence confirms incomplete service"}'  
      4\. Assert: dispute status \= 'resolved_refund', resolved_by \= admin_id, resolved_at set  
      5\. Assert: transaction status changed to 'refunded' (via refundToClient())  
      6\. curl -X GET /api/disputes/{id} -H 'Authorization: Bearer {client_token}'  
      7\. Assert: resolution text visible, admin_notes NOT visible  
    Expected Result: Admin resolution triggers refund, resolution visible to user without internal notes  
    Failure Indicators: Refund not triggered, admin_notes leaked to non-admin, status not updated  
    Evidence: .sisyphus/evidence/task-32-admin-resolve.txt

  Scenario: Duplicate dispute and invalid job status rejection  
    Tool: Bash (curl)  
    Preconditions: Client with existing open dispute on job_A, job_B in 'open' status  
    Steps:  
      1\. curl -X POST /api/disputes -d '{"job_id": "{job_A_id}", "reason": "worker_no_show", "description": "Duplicate dispute attempt on same job"}'  
      2\. Assert: 409 or 400 — duplicate dispute rejected with message  
      3\. curl -X POST /api/disputes -d '{"job_id": "{job_B_id}", "reason": "other", "description": "Dispute on job that is still open and not yet assigned"}'  
      4\. Assert: 400 — cannot dispute open/cancelled job  
      5\. curl -X POST /api/disputes -d '{"job_id": "{job_A_id}", "reason": "other", "description": "Short"}'  
      6\. Assert: 400 — description too short (min 20 chars)  
    Expected Result: All invalid dispute attempts rejected with clear error messages  
    Failure Indicators: Duplicate dispute created, dispute created on open job, short description accepted  
    Evidence: .sisyphus/evidence/task-32-validation.txt  
Pesan Commit:  
feat(disputes): add dispute resolution system with evidence upload, admin review, and escrow refund integration
