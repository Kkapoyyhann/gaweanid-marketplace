# T7: Shared TypeScript Types + Supabase Client


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Shared types dan Supabase client mencegah duplikasi kode — semua developer pakai client yang sama dengan type yang sama. Ini menghilangkan bug 'tipe data tidak cocok'.

Diagram:  
![Diagram untuk T7][image11]  
Apa yang harus dilakukan:

* In /packages/db/:  
* Generate TypeScript types from Supabase schema (supabase gen types typescript)  
* Create typed Supabase client wrapper with server/client variants  
* Export all database-derived types: Database, Profile, WorkerProfile, Job, JobApplication, Review, Category  
* In /packages/types/ (canonical home for shared Zod schemas + DTOs):  
* Create Zod validation schemas for all domain entities:  
* src/auth.ts — LoginInput, RegisterInput, AuthResponse schemas  
* src/user.ts — UserRole enum, ProfileUpdate, WorkerOnboarding schemas  
* src/job.ts — CreateJobInput, UpdateJobInput, JobStatus enum, JobFilter schemas  
* src/matching.ts — MatchInput, MatchResult, ApplicationStatus schemas  
* src/review.ts — CreateReviewInput, ReviewResponse schemas  
* src/category.ts — CategoryInput, CategoryResponse schemas  
* Create utility types: JobWithCategory, WorkerWithProfile, ReviewWithReviewer  
* Export all schemas and inferred TypeScript types from package index  
* Package name: @gaweanid/types in package.json  
* In /packages/config/:  
* Shared Tailwind config with GaweanID theme colors  
* Shared ESLint config  
* Shared TypeScript config

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add any API route logic  
* Do NOT use as any for type casting

Dependensi:  
Depends On: T1, T5  
Blocks: T9, T10, T11  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Types compile and export correctly  
    Tool: Bash  
    Steps:  
      1\. Run \`pnpm tsc --noEmit\` from root  
      2\. Import test: create temp file that imports { Database, Job, Profile } from '@gaweanid/db'  
      3\. Verify compilation succeeds  
    Expected Result: Zero TypeScript errors  
    Evidence: .sisyphus/evidence/task-7-types.txt  
Pesan Commit:  
feat: add shared types, supabase client, and config packages
