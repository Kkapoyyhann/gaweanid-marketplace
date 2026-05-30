# T25: Phase 1 Integration Tests + Deployment


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Integration test memastikan semua fitur Phase 1 bekerja bersama (bukan hanya sendiri-sendiri). Deployment memastikan platform bisa diakses publik.

Diagram:  
![Diagram untuk T25][image29]  
Apa yang harus dilakukan:

* Create Playwright E2E test suite at apps/web/tests/e2e/:  
* auth.spec.ts: Full registration flow (email + OTP), login, logout, role selection  
* job-lifecycle.spec.ts: Post job → matching → accept worker → mark complete → review  
* worker-flow.spec.ts: Register as worker → set profile → toggle availability → get matched → complete  
* admin.spec.ts: Login as admin → view stats → manage users → manage categories  
* Create vitest API tests at apps/web/tests/api/:  
* auth.test.ts: Signup/login endpoints, token validation, RLS enforcement  
* jobs.test.ts: CRUD operations, pagination, search, status transitions  
* matching.test.ts: Geo-matching radius accuracy, worker availability filtering  
* reviews.test.ts: Create review, aggregation, duplicate prevention  
* rls.test.ts: Cross-tenant access denial tests (User A can't see User B's data)  
* Create test seed script at scripts/seed-test-data.ts:  
* Seed: 3 clients, 5 workers (with locations in Surabaya), 10 categories, 15 jobs (various statuses), 5 reviews  
* Uses Supabase admin client to bypass RLS for seeding  
* Idempotent: can run multiple times without duplicating data  
* Create test configuration:  
* playwright.config.ts at project root — base URL, browser settings, test directory  
* vitest.config.ts at apps/web/ — test setup, environment variables  
* .env.test with test Supabase credentials (separate project or local Docker)  
* Configure Vercel deployment:  
* vercel.json at project root — monorepo settings, build command for apps/web  
* Environment variables in Vercel dashboard (instructions in docs)  
* Preview deployments for PRs (automatic with Vercel + GitHub)  
* Production deployment on merge to main  
* Create deployment verification script at scripts/verify-deployment.ts:  
* Check: site loads, API health endpoint responds, auth flow works  
* Run after each deployment as smoke test  
* Add pnpm test and pnpm test:e2e scripts to root package.json:  
* test: runs vitest for all packages  
* test:e2e: runs Playwright E2E tests  
* test:seed: runs seed script

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO 100% coverage goal — focus on critical paths only  
* NO performance/load testing (not in scope for Phase 1)  
* NO CI/CD pipeline setup beyond Vercel auto-deploy (no GitHub Actions)  
* NO production database — use Supabase free tier for MVP  
* NO custom domain setup (use Vercel default *.vercel.app)  
* NO Docker or containerization

Dependensi:  
Depends On: T20-T24  
Blocks: Phase 2  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Full client lifecycle E2E  
    Tool: Playwright  
    Preconditions: Clean test database with seed data  
    Steps:  
      1\. Navigate to /  
      2\. Click "Daftar" → register as client (email: test-client@example.com)  
      3\. Complete profile setup  
      4\. Click "Buat Pekerjaan" → fill job form (category: AC, budget: 200000-500000, location: pin-drop)  
      5\. Submit job → assert redirect to /pekerjaan/{id} with status "Dibuka"  
      6\. Wait for matching (or trigger manually)  
      7\. Assert applicant list appears when status \= "Mencocokkan"  
      8\. Accept first worker → assert status \= "Ditugaskan"  
      9\. (Switch to worker context or mock) Mark job in_progress then completed  
      10\. Back as client: submit review (4 stars, "Bagus sekali")  
      11\. Assert job status \= "Diulas"  
      12\. Screenshot: .sisyphus/evidence/task-25-full-lifecycle.png  
    Expected Result: Complete client flow works end-to-end without errors  
    Failure Indicators: Any step fails, wrong status transitions, 500 errors  
    Evidence: .sisyphus/evidence/task-25-full-lifecycle.png

  Scenario: RLS enforcement tests  
    Tool: Bash (curl)  
    Preconditions: Two separate user tokens (User A and User B)  
    Steps:  
      1\. User A creates a job  
      2\. User B tries to PATCH User A's job → assert 403  
      3\. User B tries to GET User A's private profile data → assert limited/403  
      4\. User A tries to access /api/admin/* → assert 403  
    Expected Result: All cross-tenant access denied, admin endpoints protected  
    Failure Indicators: Any unauthorized access succeeds (200 when should be 403)  
    Evidence: .sisyphus/evidence/task-25-rls-tests.txt

  Scenario: Production deployment verification  
    Tool: Bash (curl)  
    Preconditions: App deployed to Vercel  
    Steps:  
      1\. curl https://{app}.vercel.app → assert 200 (landing page)  
      2\. curl https://{app}.vercel.app/api/health → assert {"status":"ok"}  
      3\. curl https://{app}.vercel.app/api/categories → assert 200 with JSON array  
    Expected Result: Production app is accessible and API responds  
    Failure Indicators: 500 errors, connection timeout, missing env vars  
    Evidence: .sisyphus/evidence/task-25-deployment-verify.txt

  Scenario: Geo-matching accuracy test  
    Tool: Bash (curl)  
    Preconditions: 5 workers seeded at known coordinates in Surabaya, job at center point  
    Steps:  
      1\. POST job at coordinates (-7.2575, 112.7521) — Surabaya city center  
      2\. GET /api/matches?job_id={id}  
      3\. Assert: workers within 5km radius are returned  
      4\. Assert: workers outside 5km are NOT returned  
      5\. Assert: results sorted by distance ascending  
    Expected Result: Only workers within radius returned, correct distance calculation  
    Failure Indicators: Workers outside radius included, wrong sort order, empty results  
    Evidence: .sisyphus/evidence/task-25-geo-matching.txt  
Pesan Commit:  
test: add Phase 1 integration tests, E2E tests, seed script, and Vercel deployment config
