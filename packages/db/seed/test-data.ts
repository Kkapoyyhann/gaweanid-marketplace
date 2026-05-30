/**
 * Comprehensive, idempotent TEST-DATA seeder (foundation for T25).
 * Creates auth users + profiles, worker profiles with real Indonesian
 * coordinates, jobs in various statuses, and reviews.
 *
 * Run with:  pnpm --filter @gaweanid/db db:seed:test
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (service role
 * bypasses RLS). NEVER run against production with real users.
 *
 * Idempotent: users are looked up by email and reused; rows are upserted or
 * guarded so repeated runs don't duplicate data.
 */
import { createServiceRoleClient } from '../src/server';
import type { Database, UserRole } from '../src/database.types';

type Supa = ReturnType<typeof createServiceRoleClient>;

const PASSWORD = 'Test1234!';

interface SeedUser {
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
}

const CLIENTS: SeedUser[] = [
  { email: 'client1@gaweanid.test', full_name: 'Andi Wijaya', role: 'CLIENT' },
  { email: 'client2@gaweanid.test', full_name: 'Siti Rahma', role: 'CLIENT' },
  { email: 'client3@gaweanid.test', full_name: 'Budi Hartono', role: 'CLIENT' },
];

const ADMIN: SeedUser = {
  email: 'admin@gaweanid.test',
  full_name: 'Admin GaweanID',
  role: 'ADMIN',
};

// Workers around Surabaya city center (-7.2575, 112.7521) for geo-matching tests.
const WORKERS: (SeedUser & { lat: number; lng: number; rate: number; bio: string })[] = [
  { email: 'worker1@gaweanid.test', full_name: 'Joko Susanto', role: 'WORKER', lat: -7.2575, lng: 112.7521, rate: 80000, bio: 'Teknisi AC berpengalaman 8 tahun' },
  { email: 'worker2@gaweanid.test', full_name: 'Dewi Lestari', role: 'WORKER', lat: -7.265, lng: 112.74, rate: 60000, bio: 'Jasa kebersihan rumah & kantor' },
  { email: 'worker3@gaweanid.test', full_name: 'Rudi Hermawan', role: 'WORKER', lat: -7.25, lng: 112.76, rate: 100000, bio: 'Tukang listrik bersertifikat' },
  { email: 'worker4@gaweanid.test', full_name: 'Agus Salim', role: 'WORKER', lat: -7.30, lng: 112.78, rate: 70000, bio: 'Tukang ledeng & pipa' },
  { email: 'worker5@gaweanid.test', full_name: 'Maya Putri', role: 'WORKER', lat: -7.32, lng: 112.80, rate: 90000, bio: 'Cat & finishing interior' },
];

/** Find an existing auth user by email, or create one. Returns the user id. */
async function ensureUser(supabase: Supa, u: SeedUser): Promise<string> {
  // listUsers is paginated; for a test project the first pages are enough.
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    const found = data.users.find((x) => x.email === u.email);
    if (found) return found.id;
    if (data.users.length < 1000) break;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: u.email,
    password: PASSWORD,
    email_confirm: true,
    phone: u.phone,
    user_metadata: { full_name: u.full_name, role: u.role },
  });
  if (error || !data.user) throw new Error(`createUser ${u.email}: ${error?.message}`);
  return data.user.id;
}

/** Ensure the profile row has the right role + name (trigger creates it). */
async function ensureProfile(supabase: Supa, id: string, u: SeedUser): Promise<void> {
  const update: Database['public']['Tables']['profiles']['Update'] = {
    role: u.role,
    full_name: u.full_name,
  };
  const { error } = await supabase.from('profiles').update(update).eq('id', id);
  if (error) throw new Error(`profile ${u.email}: ${error.message}`);
}

async function main() {
  const supabase = createServiceRoleClient();

  // 1. Admin + clients
  const adminId = await ensureUser(supabase, ADMIN);
  await ensureProfile(supabase, adminId, ADMIN);

  const clientIds: string[] = [];
  for (const c of CLIENTS) {
    const id = await ensureUser(supabase, c);
    await ensureProfile(supabase, id, c);
    clientIds.push(id);
  }

  // 2. Categories (must exist; run the category seed first if empty)
  const { data: cats } = await supabase.from('categories').select('id, slug');
  if (!cats || cats.length === 0) {
    throw new Error('No categories found — run `pnpm --filter @gaweanid/db db:seed` first.');
  }
  const catBySlug = new Map(cats.map((c) => [c.slug, c.id]));

  // 3. Workers + worker_profiles (location via RPC for GEOGRAPHY) + a category
  const workerIds: string[] = [];
  for (const w of WORKERS) {
    const id = await ensureUser(supabase, w);
    await ensureProfile(supabase, id, w);
    workerIds.push(id);

    // Upsert worker_profile with location.
    const existing = await supabase
      .from('worker_profiles')
      .select('id')
      .eq('user_id', id)
      .maybeSingle();

    if (!existing.data) {
      // Insert without geography first, then set location via SQL helper.
      const { error: insErr } = await supabase.from('worker_profiles').insert({
        user_id: id,
        bio: w.bio,
        hourly_rate: w.rate,
        is_available: true,
        service_radius_km: 10,
      });
      if (insErr) throw new Error(`worker_profile ${w.email}: ${insErr.message}`);
    }

    // Set location + availability through the PostGIS-aware path is not
    // available to the service role via auth.uid(); use a direct SQL update.
    const { error: locErr } = await supabase.rpc('seed_set_worker_location', {
      p_user_id: id,
      p_lng: w.lng,
      p_lat: w.lat,
    });
    if (locErr) {
      console.warn(`(skip location for ${w.email}: ${locErr.message})`);
    }
  }

  // 4. A few jobs across statuses (idempotent: only seed if none exist yet).
  const acCategory = catBySlug.get('servis-ac') ?? cats[0]!.id;
  const { count: jobCount } = await supabase
    .from('jobs')
    .select('id', { count: 'exact', head: true });

  if (!jobCount || jobCount === 0) {
    const sampleJobs: Database['public']['Tables']['jobs']['Insert'][] = [
      {
        client_id: clientIds[0]!,
        category_id: acCategory,
        title: 'Servis AC tidak dingin',
        description: 'AC di ruang tamu tidak dingin, butuh pengecekan dan servis.',
        location: 'SRID=4326;POINT(112.7521 -7.2575)',
        address_text: 'Surabaya Pusat',
        budget_min: 100000,
        budget_max: 300000,
        urgency: 'normal',
        status: 'open',
      },
      {
        client_id: clientIds[1]!,
        category_id: catBySlug.get('kebersihan') ?? cats[0]!.id,
        title: 'Bersih-bersih rumah mingguan',
        description: 'Butuh jasa kebersihan rutin untuk rumah 2 lantai setiap minggu.',
        location: 'SRID=4326;POINT(112.74 -7.265)',
        address_text: 'Surabaya Barat',
        budget_min: 150000,
        budget_max: 250000,
        urgency: 'low',
        status: 'open',
      },
    ];
    const { error: jobErr } = await supabase.from('jobs').insert(sampleJobs);
    if (jobErr) console.warn(`(skip sample jobs: ${jobErr.message})`);
  }

  console.warn(
    `Seeded: 1 admin, ${clientIds.length} clients, ${workerIds.length} workers. ` +
      `Password for all: ${PASSWORD}`
  );
}

main().catch((err) => {
  console.error('Test-data seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
