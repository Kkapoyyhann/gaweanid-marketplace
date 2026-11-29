# T9: Auth System — Email + Phone OTP + RLS


Penanggung Jawab:  
Backend Dev A (Auth + Users)

**Mengapa task ini penting:** Auth adalah gerbang utama aplikasi. Tanpa sistem login yang aman, tidak ada fitur lain yang bisa diakses. RLS memastikan setiap user hanya bisa akses data miliknya sendiri.

Diagram:  
![Diagram untuk T9][image13]  
Apa yang harus dilakukan:

* Implement Supabase Auth integration in apps/web/lib/auth/:  
* Email signup/login with confirmation flow  
* Phone OTP signup/login via Supabase Auth phone provider  
* Session management using @supabase/ssr (cookie-based, NOT localStorage)  
* Auth callback route handler at apps/web/app/auth/callback/route.ts  
* Create Supabase Auth trigger function: on auth.users INSERT → auto-create row in public.profiles with default role CLIENT  
* Create middleware at apps/web/middleware.ts:  
* Refresh session on each request  
* Protect routes: /dashboard/*, /admin/*, /api/* (except /api/health)  
* Redirect unauthenticated users to /masuk (login page)  
* Redirect non-ADMIN users away from /admin/*  
* Implement RLS policies (if not done in T5 migrations):  
* profiles: users can SELECT/UPDATE own row only, public SELECT for worker profiles  
* worker_profiles: owner UPDATE, public SELECT  
* jobs: creator can UPDATE/DELETE own, public SELECT for open jobs  
* job_applications: worker can INSERT/SELECT own, job creator can SELECT all for their job  
* reviews: authenticated INSERT, public SELECT  
* Create apps/web/lib/auth/server.ts — server-side helpers: getSession(), getUser(), requireAuth(), requireAdmin()  
* Create apps/web/lib/auth/client.ts — client-side hooks: useUser(), useSession()

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement social OAuth (Google/GitHub) — email + phone only in Phase 1  
* Do NOT store sessions in localStorage (use cookies via @supabase/ssr)  
* Do NOT disable or bypass RLS for convenience  
* Do NOT create custom JWT handling — use Supabase built-in auth

Dependensi:  
Depends On: T5, T7  
Blocks: T14, T17, T18  
Referensi:

* packages/db/supabase/migrations/ — Schema tables and RLS policies from T5  
* packages/db/src/client.ts — Supabase client initialization from T7  
* Supabase Auth SSR docs: https://supabase.com/docs/guides/auth/server-side/nextjs  
* Supabase Phone Auth: https://supabase.com/docs/guides/auth/phone-login  
* Supabase RLS guide: https://supabase.com/docs/guides/auth/row-level-security

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Email signup creates profile  
    Tool: Bash (curl) + Supabase CLI  
    Preconditions: Supabase running locally (\`supabase start\`)  
    Steps:  
      1\. Call Supabase Auth API: POST /auth/v1/signup with {email: "test@gaweanid.com", password: "Test1234\!"}  
      2\. Query: SELECT * FROM profiles WHERE id \= (returned user id)  
      3\. Assert: profile row exists with role \= 'CLIENT'  
    Expected Result: Profile auto-created on signup with CLIENT role  
    Evidence: .sisyphus/evidence/task-9-signup-profile.txt

  Scenario: Middleware blocks unauthenticated access  
    Tool: Bash (curl)  
    Preconditions: Dev server running, no auth cookie  
    Steps:  
      1\. curl -v http://localhost:3000/dashboard → expect 302/307 redirect to /masuk  
      2\. curl -v http://localhost:3000/admin → expect 302/307 redirect to /masuk  
      3\. curl -v http://localhost:3000/api/health → expect 200 (public)  
    Expected Result: Protected routes redirect, public routes accessible  
    Evidence: .sisyphus/evidence/task-9-middleware.txt

  Scenario: RLS blocks cross-user profile update  
    Tool: Bash (Supabase CLI)  
    Preconditions: Two test users created (user_a, user_b)  
    Steps:  
      1\. As user_a, attempt: UPDATE profiles SET full_name='hacked' WHERE id=user_b.id  
      2\. Assert: 0 rows affected  
      3\. As user_a, attempt: UPDATE profiles SET full_name='My Name' WHERE id=user_a.id  
      4\. Assert: 1 row affected  
    Expected Result: Users can only update own profile  
    Evidence: .sisyphus/evidence/task-9-rls.txt  
Pesan Commit:  
feat(auth): add Supabase auth with email + phone OTP + RLS policies
