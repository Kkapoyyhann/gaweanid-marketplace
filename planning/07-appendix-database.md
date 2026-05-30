# Appendix A — Skema Database

Lampiran ini berisi skema database (SQL CREATE TABLE) yang menjadi fondasi seluruh sistem. Semua tabel ini dibuat di T5 dan dipakai oleh hampir semua task backend.

📌 Untuk Backend Dev: Pahami struktur tabel sebelum menulis query atau API. 📌 Untuk Frontend Dev: Perhatikan nama kolom — ini yang akan muncul di response API.

## Schema 1

    CREATE TABLE profiles (  
      id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,  
      role user_role NOT NULL,  
      full_name TEXT NOT NULL,  
      phone TEXT,  
      avatar_url TEXT,  
      created_at TIMESTAMPTZ DEFAULT now(),  
      updated_at TIMESTAMPTZ DEFAULT now()  
    );

## Schema 2

    CREATE TABLE worker_profiles (  
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),  
      user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,  
      bio TEXT,  
      skills TEXT\[\],  
      service_radius_km INTEGER DEFAULT 5,  
      hourly_rate INTEGER, -- in IDR (Rupiah)  
      is_available BOOLEAN DEFAULT false,  
      location GEOGRAPHY(POINT, 4326),  
      rating_avg NUMERIC(3,2) DEFAULT 0,  
      rating_count INTEGER DEFAULT 0,  
      created_at TIMESTAMPTZ DEFAULT now()  
    );

## Schema 3

    CREATE TABLE categories (  
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),  
      name TEXT NOT NULL UNIQUE,  
      slug TEXT NOT NULL UNIQUE,  
      icon TEXT,  
      description TEXT,  
      is_active BOOLEAN DEFAULT true  
    );

## Schema 4

    CREATE TABLE jobs (  
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),  
      client_id UUID REFERENCES profiles(id),  
      category_id UUID REFERENCES categories(id),  
      title TEXT NOT NULL,  
      description TEXT NOT NULL,  
      location GEOGRAPHY(POINT, 4326) NOT NULL,  
      address_text TEXT,  
      budget_min INTEGER, -- IDR minimum  
      budget_max INTEGER, -- IDR maximum  
      urgency TEXT DEFAULT 'normal' CHECK (urgency IN ('low','normal','urgent')),  
      scheduled_date TIMESTAMPTZ,  
      status job_status DEFAULT 'open',  
      assigned_worker_id UUID REFERENCES profiles(id),  
      created_at TIMESTAMPTZ DEFAULT now(),  
      updated_at TIMESTAMPTZ DEFAULT now()  
    );

## Schema 5

    CREATE TABLE job_applications (  
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),  
      job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,  
      worker_id UUID REFERENCES profiles(id),  
      message TEXT,  
      proposed_rate INTEGER,  
      status TEXT DEFAULT 'pending', -- pending, accepted, rejected  
      created_at TIMESTAMPTZ DEFAULT now(),  
      UNIQUE(job_id, worker_id)  
    );

## Schema 6

    CREATE TABLE reviews (  
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),  
      job_id UUID REFERENCES jobs(id),  
      reviewer_id UUID REFERENCES profiles(id),  
      reviewee_id UUID REFERENCES profiles(id),  
      rating INTEGER CHECK (rating \>= 1 AND rating \<= 5),  
      comment TEXT,  
      created_at TIMESTAMPTZ DEFAULT now(),  
      UNIQUE(job_id, reviewer_id)  
    );

## Schema 7

    CREATE TABLE worker_categories (  
      worker_id UUID REFERENCES worker_profiles(id) ON DELETE CASCADE,  
      category_id UUID REFERENCES categories(id) ON DELETE CASCADE,  
      PRIMARY KEY (worker_id, category_id)  
    );
