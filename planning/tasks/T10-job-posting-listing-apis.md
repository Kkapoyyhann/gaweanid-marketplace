# T10: Job Posting + Listing APIs


Penanggung Jawab:  
Backend Dev B (Jobs + Matching)

**Mengapa task ini penting:** Job posting adalah fitur inti marketplace — ini yang membuat klien bisa 'memposting pekerjaan'. Tanpa API ini, tidak ada yang bisa dicocokkan (match) ke pekerja.

Diagram:  
![Diagram untuk T10][image14]  
Apa yang harus dilakukan:

* Create API route handlers in apps/web/app/api/jobs/:  
* POST /api/jobs — Create job (authenticated clients only)  
* Validate with Zod: title (3-100 chars), description (10-1000 chars), category_id (valid UUID), location (lat/lng), budget_min/max (optional), urgency (low/normal/urgent), scheduled_date (optional)  
* Store location as GEOGRAPHY(POINT) using ST_MakePoint(lng, lat)  
* Set initial status to open  
* GET /api/jobs — List jobs with filters:  
* Filter: category, status, urgency, search (full-text on title+description)  
* Sort: newest, nearest (requires user location), budget  
* Pagination: cursor-based (keyset) using created_at + id  
* GET /api/jobs/\[id\] — Get single job with creator profile info  
* PATCH /api/jobs/\[id\] — Update job (only by creator, only if status=open)  
* DELETE /api/jobs/\[id\] — Soft delete (set status=cancelled, only by creator)  
* Create API route handlers for job applications in apps/web/app/api/jobs/\[id\]/applications/:  
* POST /api/jobs/\[id\]/applications — Worker applies to job (workers only, one application per worker per job)  
* GET /api/jobs/\[id\]/applications — List applicants (job creator only)  
* PATCH /api/jobs/\[id\]/applications/\[appId\] — Accept/reject application (job creator only)  
* On accept: set job status to assigned, set assigned_worker_id, reject all other applications  
* Create shared validation schemas in packages/types/src/jobs.ts using Zod  
* All routes must use requireAuth() from T9 auth system

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement real-time notifications for new applications (Phase 2)  
* Do NOT implement payment/escrow on job creation (Phase 2)  
* Do NOT allow workers to create jobs — CLIENT role only  
* Do NOT use offset-based pagination (use cursor-based)

Dependensi:  
Depends On: T5, T7  
Blocks: T15, T17, T19  
Referensi:

* packages/db/supabase/migrations/ — jobs table schema, job_status enum, job_applications table  
* packages/types/src/ — Shared type definitions from T7  
* packages/db/src/client.ts — Supabase client from T7  
* Next.js Route Handlers: https://nextjs.org/docs/app/building-your-application/routing/route-handlers  
* Supabase PostGIS: https://supabase.com/docs/guides/database/extensions/postgis

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Full job posting flow  
    Tool: Bash (curl)  
    Preconditions: Auth token for a CLIENT user, at least 1 category seeded  
    Steps:  
      1\. POST /api/jobs with valid body: {title: "Servis AC", description: "AC tidak dingin, butuh teknisi untuk cek dan servis", category_id: "\[seeded-cat-id\]", location: {lat: -6.2, lng: 106.816}, budget_min: 100000, budget_max: 300000, urgency: "normal"}  
      2\. Assert: 201, response has \`id\`, \`status: "open"\`, \`created_at\`  
      3\. GET /api/jobs → assert: list includes the new job  
      4\. GET /api/jobs/\[id\] → assert: full job details with creator name  
    Expected Result: Job created and retrievable via list and detail  
    Evidence: .sisyphus/evidence/task-10-job-crud.txt

  Scenario: Job validation rejects bad data  
    Tool: Bash (curl)  
    Preconditions: Auth token for a CLIENT user  
    Steps:  
      1\. POST /api/jobs with empty title → expect 400 with Zod errors  
      2\. POST /api/jobs with invalid category_id → expect 400  
      3\. POST /api/jobs without auth token → expect 401  
      4\. POST /api/jobs with WORKER role auth → expect 403  
    Expected Result: Each invalid request rejected with correct status code  
    Evidence: .sisyphus/evidence/task-10-job-validation.txt

  Scenario: Job application accept flow  
    Tool: Bash (curl)  
    Preconditions: Client user created a job (status=open), Worker user exists  
    Steps:  
      1\. As Worker: POST /api/jobs/\[id\]/applications → expect 201  
      2\. As Client: GET /api/jobs/\[id\]/applications → expect list with 1 application  
      3\. As Client: PATCH /api/jobs/\[id\]/applications/\[appId\] {status: "accepted"}  
      4\. Assert: job status changed to "assigned", assigned_worker_id set  
      5\. As Worker2: POST /api/jobs/\[id\]/applications → expect 400 (job not open)  
    Expected Result: Accept flow transitions job to assigned, blocks new applications  
    Evidence: .sisyphus/evidence/task-10-application-flow.txt  
Pesan Commit:  
feat(jobs): add job CRUD + applications API with Zod validation
