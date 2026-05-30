# T28: Worker Identity Verification (KTP Upload)


Penanggung Jawab:  
Backend Dev A (Auth + Users)

**Mengapa task ini penting:** Verifikasi KTP meningkatkan kepercayaan di platform — klien tahu bahwa pekerja sudah diverifikasi identitasnya.

Diagram:  
![Diagram untuk T28][image32]  
Apa yang harus dilakukan:

* Create database table for verification:  
* worker_verifications table: id (uuid PK), worker_id (FK → profiles, UNIQUE), ktp_number (text, encrypted or hashed), ktp_image_url (text — Supabase Storage path), selfie_image_url (text — Supabase Storage path), full_name_ktp (text), verification_status (enum: pending/approved/rejected), rejection_reason (text, nullable), reviewed_by (FK → profiles, nullable — admin who reviewed), reviewed_at (timestamptz, nullable), submitted_at (timestamptz), created_at, updated_at  
* RLS: worker can see own verification, admin can see all, client CANNOT see KTP details (only verification_status via worker_profiles.is_verified flag)  
* Add is_verified boolean column to worker_profiles table (default false)  
* Create Supabase migration: supabase/migrations/YYYYMMDD_verification_tables.sql  
* Set up Supabase Storage bucket:  
* Create verifications bucket (private — not publicly accessible)  
* Storage policies: worker can upload to verifications/{user_id}/*, admin can read all, no public access  
* File validation: only accept image/jpeg, image/png, max 5MB per file  
* Implement API routes in apps/web/app/api/verification/:  
* POST /api/verification/submit — Worker submits KTP photo + selfie photo + KTP number. Upload images to Supabase Storage, create verification record with status 'pending'. Worker can only submit once (UNIQUE constraint on worker_id), or re-submit if rejected  
* GET /api/verification/status — Worker checks own verification status  
* GET /api/verification/queue — Admin endpoint: list all pending verifications, paginated, sorted by submitted_at ASC (FIFO)  
* PATCH /api/verification/\[id\]/review — Admin approves or rejects. Body: { status: 'approved' | 'rejected', rejection_reason?: string }. On approve: set worker_profiles.is_verified \= true. On reject: set reason, worker can re-submit  
* GET /api/verification/\[id\] — Admin views full verification details including KTP image URLs (signed URLs with expiry)  
* Use Supabase Storage signed URLs for KTP images (expire after 1 hour) — never expose permanent URLs  
* Add Zod schemas in packages/types/src/verification.ts:  
* SubmitVerificationSchema, ReviewVerificationSchema, VerificationResponse, VerificationQueueQuery  
* Add is_verified badge indicator to worker profile response (modify GET /api/workers/\[id\] from T14 to include is_verified)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO automated KTP verification (OCR/AI) — manual admin review only in Phase 2  
* NO storing raw KTP numbers in plaintext — hash with bcrypt or encrypt with AES-256  
* NO public access to KTP images — signed URLs only, expire in 1 hour  
* NO allowing clients to see KTP details — only the is_verified boolean flag  
* NO video verification or liveness detection  
* DO NOT store KTP images in the public Supabase Storage bucket

Dependensi:  
Depends On: T25  
Blocks: T33  
Referensi:

* apps/web/app/api/workers/\[id\]/route.ts — Worker profile endpoint pattern, will need modification to add is_verified (from T14)  
* apps/web/app/api/admin/ — Admin-only endpoint pattern with requireAdmin() middleware (from T23)  
* supabase/migrations/ — Migration file conventions (from T5)  
* packages/db/src/client.ts — Supabase client for Storage operations (from T8) **API/Type References** (contracts to implement against):  
* packages/types/src/users.ts — WorkerProfile type to extend with is_verified (from T7)  
* packages/types/src/index.ts — Barrel export pattern (from T7) **External References** (libraries and frameworks):  
* Supabase Storage: https://supabase.com/docs/guides/storage — Upload, download, signed URLs, bucket policies  
* Supabase Storage RLS: https://supabase.com/docs/guides/storage/security/access-control — Row-level security for storage objects  
* Supabase Storage signed URLs: https://supabase.com/docs/reference/javascript/storage-from-createsignedurl — Creating expiring URLs

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Worker submits verification and admin approves  
    Tool: Bash (curl)  
    Preconditions: Worker authenticated with completed profile, admin account exists  
    Steps:  
      1\. curl -X POST /api/verification/submit -H 'Authorization: Bearer {worker_token}' -F 'ktp_image=@test-ktp.jpg' -F 'selfie_image=@test-selfie.jpg' -F 'ktp_number=3578012345678901' -F 'full_name_ktp=Budi Santoso'  
      2\. Assert: 201 response with verification_id, status \= 'pending'  
      3\. Assert: files uploaded to Supabase Storage at verifications/{worker_id}/ktp.jpg and selfie.jpg  
      4\. curl -X GET /api/verification/queue -H 'Authorization: Bearer {admin_token}'  
      5\. Assert: queue contains the pending verification  
      6\. curl -X PATCH /api/verification/{id}/review -H 'Authorization: Bearer {admin_token}' -d '{"status": "approved"}'  
      7\. Assert: verification status \= 'approved', worker_profiles.is_verified \= true  
      8\. curl -X GET /api/workers/{worker_id} -H 'Authorization: Bearer {client_token}'  
      9\. Assert: response includes is_verified: true but does NOT include ktp_number or image URLs  
    Expected Result: Full verification flow works, is_verified flag propagated to public profile  
    Failure Indicators: Files not uploaded, KTP stored in plaintext, client sees KTP details  
    Evidence: .sisyphus/evidence/task-28-verification-flow.txt

  Scenario: KTP image access security  
    Tool: Bash (curl)  
    Preconditions: Worker has submitted verification with uploaded images  
    Steps:  
      1\. curl -X GET /api/verification/{id} -H 'Authorization: Bearer {admin_token}'  
      2\. Assert: response includes signed_ktp_url and signed_selfie_url  
      3\. Assert: signed URLs have expiry parameter  
      4\. curl -X GET /api/verification/{id} -H 'Authorization: Bearer {client_token}'  
      5\. Assert: 403 — clients cannot view verification details  
      6\. Attempt to access storage directly: curl https://{supabase}/storage/v1/object/public/verifications/{worker_id}/ktp.jpg  
      7\. Assert: 403 or 404 — public access blocked  
    Expected Result: Only admin can view KTP images via signed URLs, no public storage access  
    Failure Indicators: Client can access verification details, public storage URL works  
    Evidence: .sisyphus/evidence/task-28-ktp-security.txt

  Scenario: Rejection and re-submission  
    Tool: Bash (curl)  
    Preconditions: Worker has submitted verification  
    Steps:  
      1\. Admin rejects: curl -X PATCH /api/verification/{id}/review -H 'Authorization: Bearer {admin_token}' -d '{"status": "rejected", "rejection_reason": "Foto KTP buram, silakan upload ulang"}'  
      2\. Assert: status \= 'rejected', rejection_reason populated  
      3\. Worker checks status: assert status shows 'rejected' with reason  
      4\. Worker re-submits: curl -X POST /api/verification/submit with new images  
      5\. Assert: new submission accepted (old record updated or replaced), status \= 'pending'  
    Expected Result: Rejected workers can re-submit, admin sees updated submission  
    Failure Indicators: Re-submission blocked by UNIQUE constraint without handling, old images not cleaned up  
    Evidence: .sisyphus/evidence/task-28-rejection-resubmit.txt  
Pesan Commit:  
feat(verification): add KTP identity verification with Supabase Storage, signed URLs, admin review queue
