-- =============================================================================
-- GaweanID — Phase 1 RLS policies
-- File: 20260301000100_rls_policies.sql
-- Source: planning/tasks/T5 + T9 + T11 + T14 + T16 + T19
-- =============================================================================

-- Enable RLS on every domain table -------------------------------------------
alter table public.profiles            enable row level security;
alter table public.worker_profiles     enable row level security;
alter table public.categories          enable row level security;
alter table public.jobs                enable row level security;
alter table public.job_applications    enable row level security;
alter table public.reviews             enable row level security;
alter table public.worker_categories   enable row level security;

-- Helper: is the current caller an admin? ------------------------------------
create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid and p.role = 'ADMIN'
  );
$$;

-- profiles --------------------------------------------------------------------
drop policy if exists "profiles read public" on public.profiles;
create policy "profiles read public"
  on public.profiles for select
  using (true);

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles admin all" on public.profiles;
create policy "profiles admin all"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- worker_profiles -------------------------------------------------------------
drop policy if exists "worker_profiles read public" on public.worker_profiles;
create policy "worker_profiles read public"
  on public.worker_profiles for select
  using (true);

drop policy if exists "worker_profiles owner write" on public.worker_profiles;
create policy "worker_profiles owner write"
  on public.worker_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "worker_profiles admin all" on public.worker_profiles;
create policy "worker_profiles admin all"
  on public.worker_profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- categories ------------------------------------------------------------------
drop policy if exists "categories read public" on public.categories;
create policy "categories read public"
  on public.categories for select
  using (true);

drop policy if exists "categories admin write" on public.categories;
create policy "categories admin write"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- jobs ------------------------------------------------------------------------
drop policy if exists "jobs read open or participant" on public.jobs;
create policy "jobs read open or participant"
  on public.jobs for select
  using (
    status <> 'cancelled'
    or auth.uid() = client_id
    or auth.uid() = assigned_worker_id
    or public.is_admin()
  );

drop policy if exists "jobs client insert own" on public.jobs;
create policy "jobs client insert own"
  on public.jobs for insert
  with check (
    auth.uid() = client_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('CLIENT', 'ADMIN')
    )
  );

drop policy if exists "jobs participant update" on public.jobs;
create policy "jobs participant update"
  on public.jobs for update
  using (auth.uid() = client_id or auth.uid() = assigned_worker_id or public.is_admin())
  with check (auth.uid() = client_id or auth.uid() = assigned_worker_id or public.is_admin());

drop policy if exists "jobs client delete own" on public.jobs;
create policy "jobs client delete own"
  on public.jobs for delete
  using (auth.uid() = client_id or public.is_admin());

-- job_applications ------------------------------------------------------------
drop policy if exists "applications read participants" on public.job_applications;
create policy "applications read participants"
  on public.job_applications for select
  using (
    auth.uid() = worker_id
    or auth.uid() in (select client_id from public.jobs where id = job_applications.job_id)
    or public.is_admin()
  );

drop policy if exists "applications worker insert own" on public.job_applications;
create policy "applications worker insert own"
  on public.job_applications for insert
  with check (
    auth.uid() = worker_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('WORKER', 'ADMIN')
    )
  );

drop policy if exists "applications client update status" on public.job_applications;
create policy "applications client update status"
  on public.job_applications for update
  using (
    auth.uid() in (select client_id from public.jobs where id = job_applications.job_id)
    or public.is_admin()
  )
  with check (
    auth.uid() in (select client_id from public.jobs where id = job_applications.job_id)
    or public.is_admin()
  );

-- reviews ---------------------------------------------------------------------
drop policy if exists "reviews read public" on public.reviews;
create policy "reviews read public"
  on public.reviews for select
  using (true);

drop policy if exists "reviews participant insert" on public.reviews;
create policy "reviews participant insert"
  on public.reviews for insert
  with check (
    auth.uid() = reviewer_id
    and exists (
      select 1 from public.jobs j
      where j.id = reviews.job_id
        and j.status in ('completed', 'reviewed')
        and (j.client_id = auth.uid() or j.assigned_worker_id = auth.uid())
    )
  );

drop policy if exists "reviews admin all" on public.reviews;
create policy "reviews admin all"
  on public.reviews for all
  using (public.is_admin())
  with check (public.is_admin());

-- worker_categories -----------------------------------------------------------
drop policy if exists "worker_categories read public" on public.worker_categories;
create policy "worker_categories read public"
  on public.worker_categories for select
  using (true);

drop policy if exists "worker_categories owner write" on public.worker_categories;
create policy "worker_categories owner write"
  on public.worker_categories for all
  using (
    auth.uid() = (select user_id from public.worker_profiles where id = worker_categories.worker_id)
    or public.is_admin()
  )
  with check (
    auth.uid() = (select user_id from public.worker_profiles where id = worker_categories.worker_id)
    or public.is_admin()
  );
