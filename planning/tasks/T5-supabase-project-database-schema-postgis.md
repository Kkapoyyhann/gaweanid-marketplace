# T5: Supabase Project + Database Schema + PostGIS


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Database schema adalah 'tulang punggung' seluruh aplikasi. Semua API dan fitur bergantung pada struktur tabel ini. Salah desain di sini \= masalah besar di kemudian hari.

Diagram:  
![Diagram untuk T5][image9]  
Apa yang harus dilakukan:

* Initialize Supabase project in /packages/db/  
* Create SQL migration files for the complete Phase 1 schema: \`\`sql -- Enable PostGIS CREATE EXTENSION IF NOT EXISTS postgis; -- Users (extends Supabase auth.users) CREATE TYPE user_role AS ENUM ('CLIENT', 'WORKER', 'ADMIN'); CREATE TABLE profiles ( id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, role user_role NOT NULL, full_name TEXT NOT NULL, phone TEXT, avatar_url TEXT, created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now() ); -- Worker-specific profile CREATE TABLE worker_profiles ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID REFERENCES profiles(id) ON DELETE CASCADE, bio TEXT, skills TEXT\[\], service_radius_km INTEGER DEFAULT 5, hourly_rate INTEGER, -- in IDR (Rupiah) is_available BOOLEAN DEFAULT false, location GEOGRAPHY(POINT, 4326), rating_avg NUMERIC(3,2) DEFAULT 0, rating_count INTEGER DEFAULT 0, created_at TIMESTAMPTZ DEFAULT now() ); -- Service categories CREATE TABLE categories ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE, icon TEXT, description TEXT, is_active BOOLEAN DEFAULT true ); -- Jobs CREATE TYPE job_status AS ENUM ('open', 'matching', 'assigned', 'in_progress', 'completed', 'reviewed', 'cancelled'); CREATE TABLE jobs ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), client_id UUID REFERENCES profiles(id), category_id UUID REFERENCES categories(id), title TEXT NOT NULL, description TEXT NOT NULL, location GEOGRAPHY(POINT, 4326) NOT NULL, address_text TEXT, budget_min INTEGER, -- IDR minimum budget_max INTEGER, -- IDR maximum urgency TEXT DEFAULT 'normal' CHECK (urgency IN ('low','normal','urgent')), scheduled_date TIMESTAMPTZ, status job_status DEFAULT 'open', assigned_worker_id UUID REFERENCES profiles(id), created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now() ); -- Job applications (workers apply to jobs) CREATE TABLE job_applications ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), job_id UUID REFERENCES jobs(id) ON DELETE CASCADE, worker_id UUID REFERENCES profiles(id), message TEXT, proposed_rate INTEGER, status TEXT DEFAULT 'pending', -- pending, accepted, rejected created_at TIMESTAMPTZ DEFAULT now(), UNIQUE(job_id, worker_id) ); -- Reviews CREATE TABLE reviews ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), job_id UUID REFERENCES jobs(id), reviewer_id UUID REFERENCES profiles(id), reviewee_id UUID REFERENCES profiles(id), rating INTEGER CHECK (rating \>= 1 AND rating \<= 5), comment TEXT, created_at TIMESTAMPTZ DEFAULT now(), UNIQUE(job_id, reviewer_id) ); -- Worker-category join table (many-to-many: workers can serve multiple categories) CREATE TABLE worker_categories ( worker_id UUID REFERENCES worker_profiles(id) ON DELETE CASCADE, category_id UUID REFERENCES categories(id) ON DELETE CASCADE, PRIMARY KEY (worker_id, category_id) ); -- GiST indexes for geo queries CREATE INDEX idx_worker_location ON worker_profiles USING GIST(location); CREATE INDEX idx_job_location ON jobs USING GIST(location); \`\`  
* Create RLS policies:  
* Profiles: users can read all, update only own  
* Worker profiles: public read, owner update  
* Jobs: clients create own, public read open jobs, assigned worker reads assigned  
* Reviews: public read, only reviewer of completed job can create  
* Categories: public read, admin-only write  
* Create seed data for categories: AC & Pendingin, Listrik, Ledeng, Kebersihan, Pertukangan, Cat & Finishing, Taman, Pindahan

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add payment/escrow tables (Phase 2)  
* Do NOT add chat/message tables (Phase 2)  
* Do NOT add B2B organization tables (Phase 3)  
* Do NOT use JavaScript-side distance calculations

Dependensi:  
Depends On: T1  
Blocks: T9, T10, T11, T14, T15  
Referensi:

* Supabase CLI docs: https://supabase.com/docs/guides/cli  
* PostGIS GEOGRAPHY type: https://postgis.net/docs/using_postgis_dbmanagement.html  
* Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Schema applies cleanly  
    Tool: Bash  
    Steps:  
      1\. Run \`supabase start\` (or apply migrations)  
      2\. Run \`supabase db reset\` to apply all migrations + seed  
      3\. Query: SELECT count(*) FROM categories → expect: 8  
    Expected Result: All migrations apply without errors, 8 categories seeded  
    Evidence: .sisyphus/evidence/task-5-schema.txt

  Scenario: PostGIS geo query works  
    Tool: Bash  
    Steps:  
      1\. Insert test worker with location POINT(106.816666 -6.200000) (Jakarta)  
      2\. Query: SELECT * FROM worker_profiles WHERE ST_DWithin(location, ST_MakePoint(106.82, -6.20)::geography, 5000)  
      3\. Expect: returns the test worker  
    Expected Result: Worker found within 5km radius  
    Evidence: .sisyphus/evidence/task-5-postgis.txt

  Scenario: RLS blocks cross-user access  
    Tool: Bash  
    Steps:  
      1\. Create user A and user B via Supabase Auth  
      2\. As user A, attempt to UPDATE profiles SET full_name='hacked' WHERE id=user_B.id  
      3\. Expect: UPDATE affects 0 rows (blocked by RLS)  
    Expected Result: Cross-user update blocked  
    Evidence: .sisyphus/evidence/task-5-rls.txt  
Pesan Commit:  
feat(db): add supabase schema with PostGIS + RLS + seed data
