# T43: Phase 3 Integration Tests + Final Deployment


Penanggung Jawab:  
QA

**Mengapa task ini penting:** Final integration test memastikan SELURUH platform (Phase 1+2+3) bekerja sempurna sebelum launch.

Diagram:  
![Diagram untuk T43][image47]  
Apa yang harus dilakukan:

* Create Phase 3 Playwright E2E test suite at tests/e2e/phase3.spec.ts:  
* **B2B Org Lifecycle E2E**:  
* Admin creates organization via API or admin panel  
* Org admin invites worker via email/phone  
* Worker accepts invite, appears in org members list  
* Org admin creates a shift for the worker  
* Worker records attendance (clock in → clock out)  
* Org admin/supervisor views attendance in B2B dashboard  
* Payroll is calculated for the period  
* Org admin views payroll summary in dashboard  
* Verify analytics page reflects all above data correctly  
* **Push Notification E2E**:  
* Worker subscribes to push notifications (mock service worker intercepts)  
* Client posts a new job in worker's service area  
* Verify notification was dispatched (check notifications table has entry)  
* Worker opens notification center, marks notification as read  
* Verify badge count decrements  
* **Analytics Accuracy E2E**:  
* Create known dataset: exactly 10 jobs (3 open, 4 completed, 3 in_progress), 5 reviews (avg rating 4.2)  
* Navigate to admin analytics  
* Assert KPI "Total Pekerjaan" \= 10  
* Assert KPI "Rata-rata Rating" \= 4.2  
* Assert status PieChart shows 3 segments with correct proportions  
* **Cross-Phase Integration E2E**:  
* Full user journey: register (Phase 1) → post job → worker matched → complete job → leave review → view in analytics (Phase 3)  
* Payment flow: job completed → transaction created (Phase 2) → revenue shows in admin analytics (Phase 3)  
* Chat integration: client and worker chat during job (Phase 2) → job completes → B2B worker performance includes this job (Phase 3)  
* Create test utilities at tests/helpers/phase3-setup.ts:  
* seedB2BOrg() — creates org + admin + 3 workers + 10 shifts + 20 attendance records + 2 payroll records  
* seedAnalyticsData() — creates deterministic dataset for analytics accuracy tests  
* mockPushSubscription() — mocks service worker push subscription for notification tests  
* cleanupPhase3() — removes all Phase 3 test data (org cascade delete)  
* Run full test suite and capture results:  
* pnpm exec playwright test tests/e2e/phase3.spec.ts --reporter=html  
* Ensure all Phase 1 + Phase 2 tests still pass (no regressions): pnpm test  
* Final Vercel deployment:  
* Verify all environment variables are set in Vercel dashboard (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, VAPID keys)  
* Run pnpm build locally to catch any build errors before deploy  
* Push to main branch → Vercel auto-deploys  
* Verify deployed site: check /api/health, login flow, job posting, B2B dashboard, analytics page  
* Run Playwright tests against production URL (with env override): PLAYWRIGHT_BASE_URL=https://gaweanid.vercel.app pnpm exec playwright test  
* Create deployment checklist document at docs/deployment-checklist.md:  
* Environment variables required (list all with descriptions, no actual values)  
* Supabase migrations to run  
* DNS/domain configuration (if custom domain)  
* Post-deploy verification steps

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT modify any implementation code — this task is testing + deployment only  
* Do NOT skip Phase 1 or Phase 2 regression tests — run ALL test suites  
* Do NOT commit actual environment variable values or API keys  
* Do NOT run tests with --force or skip failing tests  
* Do NOT deploy if any test fails — fix the source task first, then re-run  
* Do NOT use Vercel CLI for deployment — push to Git and let Vercel auto-deploy

Dependensi:  
Depends On: T40-T42  
Blocks: F1-F4  
Referensi:

* tests/e2e/phase1.spec.ts — Phase 1 E2E test structure, page object pattern, setup/teardown hooks (from T25)  
* tests/e2e/phase2.spec.ts — Phase 2 E2E test patterns, transaction flow testing, chat E2E (from T34)  
* tests/helpers/setup.ts — Test utility pattern: seed functions, cleanup, auth helpers (from T25)  
* playwright.config.ts — Playwright configuration: base URL, timeouts, reporter, screenshot settings (from T25) **API/Type References** (contracts to test against):  
* apps/web/app/api/b2b/\[orgId\]/*/route.ts — All B2B API endpoints to test (from T35-T40)  
* apps/web/app/api/admin/analytics/route.ts — Admin analytics endpoint to verify accuracy (from T42)  
* apps/web/app/api/b2b/\[orgId\]/analytics/route.ts — Org analytics endpoint to verify scoping (from T42)  
* apps/web/app/api/notifications/*/route.ts — Notification endpoints for push test (from T37)  
* packages/types/src/ — All Zod schemas define expected request/response shapes for assertion **External References** (libraries and frameworks):  
* Playwright test docs: https://playwright.dev/docs/writing-tests — test structure, assertions, fixtures  
* Playwright reporters: https://playwright.dev/docs/test-reporters — HTML reporter for evidence  
* Vercel deployment docs: https://vercel.com/docs/deployments/overview — environment variables, auto-deploy from Git  
* Vercel environment variables: https://vercel.com/docs/environment-variables — setting production env vars

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
test(phase3): add Phase 3 E2E integration tests and deploy to production
