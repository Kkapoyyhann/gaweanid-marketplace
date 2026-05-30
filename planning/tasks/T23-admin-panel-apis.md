# T23: Admin Panel APIs


Penanggung Jawab:  
Backend Dev C (Reviews + Payments + Admin)

**Mengapa task ini penting:** Admin API diperlukan supaya tim internal bisa mengelola user, job, dan kategori. Tanpa admin panel, tidak ada cara mengawasi platform.

Diagram:  
![Diagram untuk T23][image27]  
Apa yang harus dilakukan:

* Create admin dashboard stats endpoint at apps/web/app/api/admin/stats/route.ts:  
* GET: returns aggregate counts — total users (by role), total jobs (by status), total reviews, new users this week  
* Query: SELECT count(*) FROM profiles GROUP BY user_role, similar for jobs/reviews  
* RLS: requireAdmin() middleware check — 403 for non-admin users  
* Create admin user management at apps/web/app/api/admin/users/route.ts:  
* GET: paginated list of all users with search by name/email, filter by role, sort by created_at  
* Query params: ?page=1&limit=20&search=ahmad&role=WORKER&sort=created_at  
* Returns: { data: User\[\], meta: { total, page, limit, totalPages } }  
* Create admin user detail at apps/web/app/api/admin/users/\[id\]/route.ts:  
* GET: full user profile with stats (job count, review count, avg rating)  
* PATCH: update user status (active/suspended), update role  
* DELETE: soft-delete user (set is_active \= false)  
* Create admin job management at apps/web/app/api/admin/jobs/route.ts:  
* GET: paginated list of all jobs with search, filter by status/category, sort  
* Same pagination pattern as users  
* Create admin job detail at apps/web/app/api/admin/jobs/\[id\]/route.ts:  
* GET: full job detail with applicants, status log, review  
* PATCH: admin can force-cancel jobs (override normal transition rules)  
* Add admin note to job_status_log with actor_role \= 'ADMIN'  
* Create admin category management at apps/web/app/api/admin/categories/route.ts:  
* GET: list all categories with job counts  
* POST: create new category { name, slug, icon, description }  
* PATCH \[id\]: update category  
* DELETE \[id\]: soft-delete (set is_active \= false, don't delete if jobs exist)  
* Add is_active column to profiles table (migration) if not already in T5 schema  
* Create admin-specific Zod schemas in packages/types/src/admin.ts:  
* AdminStatsResponse, AdminUserListQuery, AdminJobListQuery  
* Reuse existing types where possible (extend, don't duplicate)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO real user deletion (soft-delete only)  
* NO bulk operations (individual actions only in Phase 1)  
* NO audit log beyond job_status_log (full audit trail \= Phase 2)  
* NO export/download functionality  
* NO admin role management UI (admin is seeded, not self-created)

Dependensi:  
Depends On: T19  
Blocks: T24  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Admin stats endpoint returns correct counts  
    Tool: Bash (curl)  
    Preconditions: Database seeded with 10 users (5 workers, 4 clients, 1 admin), 8 jobs, 3 reviews  
    Steps:  
      1\. curl -H "Authorization: Bearer {admin-token}" http://localhost:3000/api/admin/stats  
      2\. Assert 200 response  
      3\. Assert JSON: total_users=10, workers=5, clients=4, admins=1, total_jobs=8, total_reviews=3  
    Expected Result: All counts match seeded data  
    Failure Indicators: Wrong counts, 403/401 error, missing fields  
    Evidence: .sisyphus/evidence/task-23-admin-stats.txt

  Scenario: Non-admin user gets 403 on admin endpoints  
    Tool: Bash (curl)  
    Preconditions: Regular client user token  
    Steps:  
      1\. curl -H "Authorization: Bearer {client-token}" http://localhost:3000/api/admin/stats  
      2\. Assert 403 response with error: "Admin access required"  
      3\. curl -H "Authorization: Bearer {client-token}" http://localhost:3000/api/admin/users  
      4\. Assert 403 response  
    Expected Result: All admin endpoints reject non-admin users with 403  
    Failure Indicators: 200 response (unauthorized access), 500 error  
    Evidence: .sisyphus/evidence/task-23-admin-auth.txt

  Scenario: Admin force-cancels an in_progress job  
    Tool: Bash (curl)  
    Preconditions: Admin token, job at 'in_progress' status (normally cannot be cancelled)  
    Steps:  
      1\. PATCH /api/admin/jobs/{id} with body {"action": "force_cancel", "reason": "Violation of terms"}  
      2\. Assert 200 response, job status \= 'cancelled'  
      3\. GET /api/jobs/{id}/status-log → assert last entry has actor_role='ADMIN', note contains reason  
    Expected Result: Admin can override normal transition rules, action logged  
    Failure Indicators: 400 error (transition blocked), no audit log entry  
    Evidence: .sisyphus/evidence/task-23-force-cancel.txt

  Scenario: Admin category CRUD  
    Tool: Bash (curl)  
    Preconditions: Admin token, existing categories  
    Steps:  
      1\. POST /api/admin/categories body={"name":"Tukang Las","slug":"tukang-las","icon":"flame"}  
      2\. Assert 201, returned object has id  
      3\. PATCH /api/admin/categories/{id} body={"name":"Tukang Las & Besi"}  
      4\. Assert 200, name updated  
      5\. DELETE /api/admin/categories/{id}  
      6\. Assert 200, category is_active=false  
    Expected Result: Full CRUD lifecycle works, delete is soft-delete  
    Failure Indicators: 500 errors, hard delete instead of soft-delete  
    Evidence: .sisyphus/evidence/task-23-category-crud.txt  
Pesan Commit:  
feat(admin): add admin APIs for stats, user management, job management, and categories
