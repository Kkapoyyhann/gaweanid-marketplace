# T11: Review/Rating System APIs


Penanggung Jawab:  
Backend Dev C (Reviews + Payments + Admin)

**Mengapa task ini penting:** Review dan rating membangun kepercayaan di marketplace. Pekerja membangun reputasi digital, klien bisa memilih berdasarkan track record.

Diagram:  
![Diagram untuk T11][image15]  
Apa yang harus dilakukan:

* Create API route handlers in apps/web/app/api/reviews/:  
* POST /api/reviews — Create review (authenticated, only after job completed)  
* Validate: job_id (must exist, status=completed or reviewed), reviewer_id (must be participant), rating (1-5 integer), comment (10-500 chars)  
* Enforce: client reviews worker AND worker reviews client (bidirectional)  
* Enforce: one review per user per job (unique constraint on reviewer_id + job_id)  
* After both reviews submitted: transition job status from completed → reviewed  
* GET /api/reviews/user/\[userId\] — Get all reviews for a user (public)  
* Include: reviewer name, rating, comment, job title, created_at  
* Pagination: cursor-based  
* GET /api/reviews/job/\[jobId\] — Get reviews for a job (public)  
* Create database function update_worker_rating() — auto-recalculate worker_profiles.rating_avg and total_reviews on new review INSERT via database trigger  
* Add validation schemas in packages/types/src/reviews.ts

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT allow reviews before job status is completed  
* Do NOT allow editing or deleting reviews after submission  
* Do NOT implement review moderation (Phase 2 — admin review flagging)  
* Do NOT implement review responses/replies

Dependensi:  
Depends On: T5, T7  
Blocks: T19, T22  
Referensi:

* packages/db/supabase/migrations/ — reviews table, unique constraint on (reviewer_id, job_id)  
* packages/types/src/ — Shared types from T7  
* PostgreSQL trigger docs: https://www.postgresql.org/docs/current/sql-createtrigger.html  
* Pattern reference: apps/web/app/api/jobs/ from T10 for consistent API structure

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Bidirectional review flow  
    Tool: Bash (curl)  
    Preconditions: Job exists with status=completed, client_id and worker_id known  
    Steps:  
      1\. As Client: POST /api/reviews {job_id, rating: 5, comment: "Kerjanya sangat bagus dan rapih"}  
      2\. Assert: 201, review created, job status still "completed"  
      3\. As Worker: POST /api/reviews {job_id, rating: 4, comment: "Klien ramah dan jelas instruksinya"}  
      4\. Assert: 201, review created, job status now "reviewed"  
      5\. GET /api/reviews/user/\[worker_id\] → assert: contains the 5-star review  
      6\. Query worker_profiles → assert: rating_avg updated  
    Expected Result: Both reviews submitted, job transitions to reviewed, rating recalculated  
    Evidence: .sisyphus/evidence/task-11-review-flow.txt

  Scenario: Review validation and guards  
    Tool: Bash (curl)  
    Preconditions: Job with status=open (not completed)  
    Steps:  
      1\. POST /api/reviews for open job → expect 400 "Job must be completed"  
      2\. POST /api/reviews for completed job by non-participant → expect 403  
      3\. POST duplicate review (same reviewer + job) → expect 400 "Already reviewed"  
      4\. POST /api/reviews with rating=6 → expect 400 Zod validation error  
    Expected Result: All invalid attempts rejected with correct error messages  
    Evidence: .sisyphus/evidence/task-11-review-guards.txt  
Pesan Commit:  
feat(reviews): add bidirectional review/rating system with auto-aggregation
