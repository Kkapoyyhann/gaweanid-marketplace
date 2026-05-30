# T34: Phase 2 Integration Tests + Deployment Update


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Integration test Phase 2 memastikan chat, payment, dan dispute bekerja bersama. Bug di payment \= masalah serius.

Diagram:  
![Diagram untuk T34][image38]  
Apa yang harus dilakukan:

* Write integration tests covering all Phase 2 features and deploy the updated application:  
* **Chat integration tests** (tests/phase2/chat.test.ts):  
* Test: Two users can create conversation via job acceptance and exchange messages  
* Test: Realtime subscription receives new messages within 3 seconds  
* Test: Conversation list returns correct unread counts  
* Test: Users can only see their own conversations (RLS)  
* Test: System messages created on job status changes  
* **Payment integration tests** (tests/phase2/payment.test.ts):  
* Test: Full escrow lifecycle: create payment → pending → held → released  
* Test: Payment initiation creates Xendit invoice (or mock in test env)  
* Test: Webhook callback updates transaction status correctly  
* Test: Escrow release transfers funds and updates status to 'completed'  
* Test: Refund via dispute resolution updates transaction to 'refunded'  
* Test: Partial refund splits correctly between client and worker  
* Test: Idempotency — duplicate webhook does not create duplicate transaction  
* **Verification integration tests** (tests/phase2/verification.test.ts):  
* Test: Worker uploads KTP + selfie, admin reviews, worker becomes verified  
* Test: Rejected worker can re-submit with new images  
* Test: Client cannot access KTP images or verification details  
* Test: Signed URLs expire correctly (mock time advancement)  
* **Dispute integration tests** (tests/phase2/disputes.test.ts):  
* Test: Client submits dispute with evidence → admin reviews → resolves with refund  
* Test: Cannot submit duplicate dispute on same job  
* Test: Cannot dispute open or cancelled jobs  
* Test: Partial refund calculates correct amounts  
* Test: Non-admin cannot resolve disputes  
* **Cross-feature integration** (tests/phase2/cross-feature.test.ts):  
* Test: Complete Phase 2 flow: post job → match → chat → complete → pay → review  
* Test: Dispute filed after payment → refund → transaction updated  
* Test: Verified worker badge shows on job applications and profile  
* **E2E Playwright tests** (tests/e2e/phase2.spec.ts):  
* Test: Chat UI real-time messaging between two browser contexts  
* Test: Payment flow from initiation to status tracking  
* Test: Admin dispute resolution workflow  
* Test: Admin verification approval workflow  
* **Deployment**:  
* Update Vercel environment variables for Xendit API keys (test mode)  
* Run database migrations on Supabase production  
* Create Supabase Storage buckets (dispute-evidence, verifications) in production  
* Verify all Phase 2 features work on deployed URL  
* Update scripts/seed-data.mjs with Phase 2 test data (sample conversations, transactions, disputes)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT use real Xendit production keys in tests — use test/sandbox mode  
* Do NOT skip RLS tests — verify data isolation for every new table  
* Do NOT deploy without running full test suite first  
* Do NOT leave test data in production — seed script only for dev/staging

Dependensi:  
Depends On: T30-T33  
Blocks: Phase 3  
Referensi:

* tests/phase1/ — Phase 1 integration test structure and patterns (from T25)  
* tests/e2e/phase1.spec.ts — Phase 1 Playwright E2E test patterns (from T25)  
* scripts/seed-data.mjs — Existing seed script to extend with Phase 2 data (from T25)  
* vitest.config.ts — Test configuration (from T25) **API/Type References** (contracts to test):  
* packages/types/src/chat.ts — Chat schemas (from T26)  
* packages/types/src/payment.ts — Payment schemas (from T27)  
* packages/types/src/dispute.ts — Dispute schemas (from T32)  
* packages/db/src/escrow.ts — Escrow functions to test (from T27/T32)  
* packages/db/src/realtime.ts — Realtime subscriptions to test (from T26) **External References** (libraries and frameworks):  
* Vitest: https://vitest.dev/guide/ — Test runner for integration tests  
* Playwright: https://playwright.dev/docs/intro — E2E browser testing  
* Xendit test mode: https://docs.xendit.co/getting-started\#testing — Sandbox API keys

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Full Phase 2 integration test suite  
    Tool: Bash  
    Preconditions: Dev environment running, Supabase local running, Xendit sandbox keys configured  
    Steps:  
      1\. pnpm test tests/phase2/ --reporter verbose  
      2\. Assert: all test files pass (chat, payment, verification, disputes, cross-feature)  
      3\. Assert: 0 failures, 0 skipped  
      4\. pnpm exec playwright test tests/e2e/phase2.spec.ts --reporter html  
      5\. Assert: all E2E tests pass  
      6\. Assert: Playwright HTML report generated at playwright-report/  
    Expected Result: All Phase 2 tests green, no flaky tests  
    Failure Indicators: Test failures, timeout errors, RLS violations not caught  
    Evidence: .sisyphus/evidence/task-34-phase2-tests.txt

  Scenario: Production deployment verification  
    Tool: Bash (curl)  
    Preconditions: Vercel deployment completed, Supabase production migrations applied  
    Steps:  
      1\. curl -s https://{production-url}/api/health  
      2\. Assert: {"status":"ok"}  
      3\. curl -X POST https://{production-url}/api/auth/signup -d '{"email":"test-phase2@example.com","password":"TestPass123\!"}'  
      4\. Assert: 200 with user object (then clean up test user)  
      5\. Verify Supabase dashboard shows new tables: conversations, messages, transactions, worker_verifications, disputes  
      6\. Verify Storage buckets exist: verifications, dispute-evidence  
    Expected Result: Production deployment working with all Phase 2 tables and storage  
    Failure Indicators: Health check fails, missing tables, storage buckets not created  
    Evidence: .sisyphus/evidence/task-34-deployment-verify.txt

  Scenario: Cross-feature E2E via Playwright  
    Tool: Playwright  
    Preconditions: Application running, seeded with Phase 2 test data  
    Steps:  
      1\. Login as CLIENT  
      2\. Navigate to job list, open a completed job  
      3\. Initiate payment (Bayar Sekarang)  
      4\. Assert: payment status page shows pending  
      5\. Simulate payment success (update DB)  
      6\. Navigate to /chat, verify conversation with worker exists  
      7\. Send a message in chat  
      8\. Login as WORKER in second context, verify message received  
      9\. Login as ADMIN, navigate to /verifikasi, verify queue loads  
      10\. Navigate to /disputes, verify dispute list loads  
      11\. Screenshot: .sisyphus/evidence/task-34-cross-feature-e2e.png  
    Expected Result: All Phase 2 features accessible and functional in integrated environment  
    Failure Indicators: Any page fails to load, chat not real-time, payment status stuck  
    Evidence: .sisyphus/evidence/task-34-cross-feature-e2e.png  
Pesan Commit:  
test(phase2): add integration tests for chat, payments, verification, disputes + deploy Phase 2
