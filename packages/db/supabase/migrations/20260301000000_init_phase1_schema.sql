-- =============================================================================
-- GaweanID — Phase 1 schema
-- File: 20260301000000_init_phase1_schema.sql
-- Source: planning/07-appendix-database.md and planning/tasks/T5-supabase-project-database-schema-postgis.md
-- =============================================================================

-- Extensions ------------------------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists postgis;

-- Enums -----------------------------------------------------------------------
do $$ begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type user_role as enum ('CLIENT', 'WORKER', 'ADMIN');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'job_status') then
    create type job_status as enum (
      'open',
      'matching',
      'assigned',
      'in_progress',
      'completed',
      'reviewed',
      'cancelled'
    );
  end if;
end $$;

-- Tables ----------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'CLIENT',
  full_name text not null,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.worker_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  bio text,
  skills text[] not null default '{}',
  service_radius_km integer not null default 5 check (service_radius_km between 1 and 50),
  hourly_rate integer check (hourly_rate is null or hourly_rate >= 0),
  is_available boolean not null default false,
  location geography(point, 4326),
  rating_avg numeric(3, 2) not null default 0 check (rating_avg between 0 and 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  slug text not null unique,
  icon text,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id),
  title text not null,
  description text not null,
  location geography(point, 4326) not null,
  address_text text,
  budget_min integer check (budget_min is null or budget_min >= 0),
  budget_max integer check (budget_max is null or budget_max >= 0),
  urgency text not null default 'normal' check (urgency in ('low', 'normal', 'urgent')),
  scheduled_date timestamptz,
  status job_status not null default 'open',
  assigned_worker_id uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budget_consistent check (
    budget_min is null
    or budget_max is null
    or budget_max >= budget_min
  )
);

create table if not exists public.job_applications (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  proposed_rate integer check (proposed_rate is null or proposed_rate >= 0),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (job_id, worker_id)
);

create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (job_id, reviewer_id)
);

create table if not exists public.worker_categories (
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (worker_id, category_id)
);

-- Indexes ---------------------------------------------------------------------
create index if not exists idx_worker_location on public.worker_profiles using gist (location);
create index if not exists idx_job_location on public.jobs using gist (location);
create index if not exists idx_jobs_status on public.jobs (status);
create index if not exists idx_jobs_client on public.jobs (client_id);
create index if not exists idx_jobs_category on public.jobs (category_id);
create index if not exists idx_applications_job on public.job_applications (job_id);
create index if not exists idx_applications_worker on public.job_applications (worker_id);
create index if not exists idx_reviews_reviewee on public.reviews (reviewee_id);

-- updated_at trigger ----------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_jobs_updated_at on public.jobs;
create trigger trg_jobs_updated_at
before update on public.jobs
for each row execute function public.set_updated_at();

-- Auto-create profile when a new auth user signs up --------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    coalesce((new.raw_user_meta_data ->> 'role')::user_role, 'CLIENT'),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_auth_user_created on auth.users;
create trigger trg_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Worker rating aggregation ---------------------------------------------------
create or replace function public.recalculate_worker_rating(target_user_id uuid)
returns void
language plpgsql
as $$
begin
  update public.worker_profiles wp
  set
    rating_avg = coalesce(
      (
        select round(avg(r.rating)::numeric, 2)
        from public.reviews r
        where r.reviewee_id = wp.user_id
      ),
      0
    ),
    rating_count = (
      select count(*)
      from public.reviews r
      where r.reviewee_id = wp.user_id
    )
  where wp.user_id = target_user_id;
end;
$$;

create or replace function public.handle_review_inserted()
returns trigger
language plpgsql
as $$
begin
  perform public.recalculate_worker_rating(new.reviewee_id);
  return new;
end;
$$;

drop trigger if exists trg_review_inserted on public.reviews;
create trigger trg_review_inserted
after insert on public.reviews
for each row execute function public.handle_review_inserted();
