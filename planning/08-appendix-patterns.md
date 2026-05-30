# Appendix B — Pola Kode

Lampiran ini berisi pola kode (code patterns) yang HARUS diikuti oleh semua developer. Konsistensi kode sangat penting supaya kita bisa membaca dan me-review kode satu sama lain.

📌 Copy-paste pattern ini sebagai starting point saat membuat file baru. Jangan ciptakan pola sendiri kecuali sudah didiskusikan dengan tim.

## Pola Penggunaan Supabase Client

* Generate TypeScript types from Supabase schema (supabase gen types typescript)  
* Create typed Supabase client wrapper with server/client variants  
* Export all database-derived types: Database, Profile, WorkerProfile, Job, JobApplication, Review, Category  
* In /packages/types/ (canonical home for shared Zod schemas + DTOs):  
* Create utility types: JobWithCategory, WorkerWithProfile, ReviewWithReviewer  
* Export all schemas and inferred TypeScript types from package index  
* Package name: @gaweanid/types in package.json

## Pola API Route Handler

* Create API route handlers in apps/web/app/api/jobs/:  
* POST /api/jobs — Create job (authenticated clients only)  
* GET /api/jobs — List jobs with filters:  
* GET /api/jobs/\[id\] — Get single job with creator profile info  
* PATCH /api/jobs/\[id\] — Update job (only by creator, only if status=open)  
* DELETE /api/jobs/\[id\] — Soft delete (set status=cancelled, only by creator)  
* Create API route handlers for job applications in apps/web/app/api/jobs/\[id\]/applications/:  
* POST /api/jobs/\[id\]/applications — Worker applies to job (workers only, one application per worker per job)  
* GET /api/jobs/\[id\]/applications — List applicants (job creator only)  
* PATCH /api/jobs/\[id\]/applications/\[appId\] — Accept/reject application (job creator only)  
* All routes must use requireAuth() from T9 auth system

## Pola Validasi Zod

* Validate with Zod: title (3-100 chars), description (10-1000 chars), category_id (valid UUID), location (lat/lng), budget_min/max (optional), urgency (low/normal/urgent), scheduled_date (optional)  
* Create shared validation schemas in packages/types/src/jobs.ts using Zod

## Pola Kebijakan RLS

* Create RLS policies:

## Pola Type Casting as never

Preconditions: Logged in as any role
