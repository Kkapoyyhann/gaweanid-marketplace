/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck — seed script, runtime only via tsx
/**
 * Comprehensive, idempotent DATA SEED for GaweanID.
 * Covers ALL features: Auth, Jobs, Workers, Chat, Payments, Disputes,
 * Organizations, Shifts, Attendance, Payroll, Notifications, Reviews.
 *
 * Run with:  pnpm --filter @gaweanid/db db:seed:comprehensive
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (service role bypasses RLS).
 * NEVER run against production with real users.
 *
 * Idempotent: users are looked up by email and reused; rows are upserted or
 * guarded so repeated runs don't duplicate data.
 */
import { createServiceRoleClient } from '../src/server';
import type { Database, UserRole } from '../src/database.types';

type Supa = ReturnType<typeof createServiceRoleClient>;

const PASSWORD = 'Test1234!';

// ─────────────────────────────────────────────────────────────
// USER DEFINITIONS
// ─────────────────────────────────────────────────────────────

interface SeedUser {
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
}

const ADMIN: SeedUser = {
  email: 'admin@gaweanid.test',
  full_name: 'Admin GaweanID',
  role: 'ADMIN',
  phone: '+6281234567890',
};

const CLIENTS: SeedUser[] = [
  { email: 'client1@gaweanid.test', full_name: 'Andi Wijaya', role: 'CLIENT', phone: '+6281234567891' },
  { email: 'client2@gaweanid.test', full_name: 'Siti Rahma', role: 'CLIENT', phone: '+6281234567892' },
  { email: 'client3@gaweanid.test', full_name: 'Budi Hartono', role: 'CLIENT', phone: '+6281234567893' },
  { email: 'client4@gaweanid.test', full_name: 'Diana Putri', role: 'CLIENT', phone: '+6281234567894' },
  { email: 'client5@gaweanid.test', full_name: 'Eko Prasetyo', role: 'CLIENT', phone: '+6281234567895' },
];

// Workers around Surabaya city center (-7.2575, 112.7521) for geo-matching tests.
interface SeedWorker extends SeedUser {
  lat: number;
  lng: number;
  rate: number;
  bio: string;
  skills: string[];
  categorySlugs: string[];
}

const WORKERS: SeedWorker[] = [
  {
    email: 'worker1@gaweanid.test', full_name: 'Joko Susanto', role: 'WORKER', phone: '+6281234567901',
    lat: -7.2575, lng: 112.7521, rate: 80000, bio: 'Teknisi AC berpengalaman 8 tahun, ahli AC split, central, dan automotive.',
    skills: ['AC Repair', 'AC Installation', 'Freon Refill', 'Duct Cleaning'],
    categorySlugs: ['servis-ac'],
  },
  {
    email: 'worker2@gaweanid.test', full_name: 'Dewi Lestari', role: 'WORKER', phone: '+6281234567902',
    lat: -7.265, lng: 112.74, rate: 60000, bio: 'Jasa kebersihan rumah & kantor, profesional dan teliti.',
    skills: ['Deep Cleaning', 'Regular Cleaning', 'Moving Cleaning', 'Office Cleaning'],
    categorySlugs: ['kebersihan'],
  },
  {
    email: 'worker3@gaweanid.test', full_name: 'Rudi Hermawan', role: 'WORKER', phone: '+6281234567903',
    lat: -7.25, lng: 112.76, rate: 100000, bio: 'Tukang listrik bersertifikat, pemasangan & perbaikan instalasi rumah.',
    skills: ['Electrical Installation', 'Wiring', 'Panel Board', 'Emergency Repair'],
    categorySlugs: ['listrik'],
  },
  {
    email: 'worker4@gaweanid.test', full_name: 'Agus Salim', role: 'WORKER', phone: '+6281234567904',
    lat: -7.30, lng: 112.78, rate: 70000, bio: 'Tukang ledeng & pipa, instalasi air bersih dan kotor.',
    skills: ['Pipe Installation', 'Leak Repair', 'Water Heater', 'Drain Cleaning'],
    categorySlugs: ['pipa-ledeng'],
  },
  {
    email: 'worker5@gaweanid.test', full_name: 'Maya Putri', role: 'WORKER', phone: '+6281234567905',
    lat: -7.32, lng: 112.80, rate: 90000, bio: 'Cat & finishing interior, eksterior, dan dekoratif.',
    skills: ['Interior Painting', 'Exterior Painting', 'Wallpaper', 'Wall Treatment'],
    categorySlugs: ['cat-finishing'],
  },
  {
    email: 'worker6@gaweanid.test', full_name: 'Fajar Nugroho', role: 'WORKER', phone: '+6281234567906',
    lat: -7.28, lng: 112.79, rate: 75000, bio: 'Tukang bangunan serba bisa, renovasi & konstruksi ringan.',
    skills: ['Renovation', 'Construction', 'Tile Work', 'Plastering'],
    categorySlugs: ['tukang-bangunan'],
  },
  {
    email: 'worker7@gaweanid.test', full_name: 'Gita Sari', role: 'WORKER', phone: '+6281234567907',
    lat: -7.24, lng: 112.73, rate: 55000, bio: 'Perawatan taman & tanaman hias, landscape design.',
    skills: ['Garden Maintenance', 'Plant Care', 'Landscape Design', 'Irrigation'],
    categorySlugs: ['taman-landscape'],
  },
  {
    email: 'worker8@gaweanid.test', full_name: 'Hendra Wijaya', role: 'WORKER', phone: '+6281234567908',
    lat: -7.27, lng: 112.77, rate: 65000, bio: 'Jasa pindahan & angkut barang, cepat dan aman.',
    skills: ['Moving', 'Packing', 'Furniture Assembly', 'Loading'],
    categorySlugs: ['pindahan'],
  },
];

// ─────────────────────────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────────────────────────

/** Find an existing auth user by email, or create one. Returns the user id. */
async function ensureUser(supabase: Supa, u: SeedUser): Promise<string> {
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

/** Ensure the profile row has the right role + name. */
async function ensureProfile(supabase: Supa, id: string, u: SeedUser): Promise<void> {
  const update: Database['public']['Tables']['profiles']['Update'] = {
    role: u.role,
    full_name: u.full_name,
    phone: u.phone ?? null,
  };
  const { error } = await supabase.from('profiles').update(update).eq('id', id);
  if (error) throw new Error(`profile ${u.email}: ${error.message}`);
}

/** Ensure worker profile exists with bio, rate, skills, and location. */
async function ensureWorkerProfile(
  supabase: Supa,
  userId: string,
  w: SeedWorker,
): Promise<string> {
  const existing = await supabase
    .from('worker_profiles')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing.data) {
    // Update existing profile
    await supabase
      .from('worker_profiles')
      .update({
        bio: w.bio,
        hourly_rate: w.rate,
        skills: w.skills,
        is_available: true,
        service_radius_km: 15,
      })
      .eq('id', existing.data.id);
    return existing.data.id;
  }

  // Insert new worker profile
  const { data, error } = await supabase
    .from('worker_profiles')
    .insert({
      user_id: userId,
      bio: w.bio,
      hourly_rate: w.rate,
      skills: w.skills,
      is_available: true,
      service_radius_km: 15,
    })
    .select('id')
    .single();

  if (error || !data) throw new Error(`worker_profile ${w.email}: ${error?.message}`);

  // Set location via PostGIS RPC
  const { error: locErr } = await supabase.rpc('seed_set_worker_location', {
    p_user_id: userId,
    p_lng: w.lng,
    p_lat: w.lat,
  });
  if (locErr) {
    console.warn(`(skip location for ${w.email}: ${locErr.message})`);
  }

  return data.id;
}

/** Map worker to categories. */
async function mapWorkerCategories(
  supabase: Supa,
  workerProfileId: string,
  categorySlugs: string[],
  catBySlug: Map<string, string>,
): Promise<void> {
  for (const slug of categorySlugs) {
    const catId = catBySlug.get(slug);
    if (!catId) continue;

    const existing = await supabase
      .from('worker_categories')
      .select('worker_id')
      .eq('worker_id', workerProfileId)
      .eq('category_id', catId)
      .maybeSingle();

    if (!existing.data) {
      const { error } = await supabase.from('worker_categories').insert({
        worker_id: workerProfileId,
        category_id: catId,
      });
      if (error) console.warn(`(skip worker_category: ${error.message})`);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: JOBS (various statuses for E2E testing)
// ─────────────────────────────────────────────────────────────

async function seedJobs(
  supabase: Supa,
  clientIds: string[],
  workerIds: string[],
  catBySlug: Map<string, string>,
): Promise<string[]> {
  const { count } = await supabase
    .from('jobs')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) {
    const { data: existing } = await supabase.from('jobs').select('id');
    return (existing ?? []).map((j) => j.id);
  }

  const jobs: Database['public']['Tables']['jobs']['Insert'][] = [
    // Open jobs (for matching/application testing)
    {
      client_id: clientIds[0]!,
      category_id: catBySlug.get('servis-ac'),
      title: 'Servis AC tidak dingin',
      description: 'AC di ruang tamu tidak dingin, butuh pengecekan dan servis segera. AC merek Daikin 1.5 PK.',
      location: 'SRID=4326;POINT(112.7521 -7.2575)',
      address_text: 'Jl. Pemuda No. 45, Surabaya Pusat',
      budget_min: 100000,
      budget_max: 300000,
      urgency: 'normal',
      status: 'open',
    },
    {
      client_id: clientIds[1]!,
      category_id: catBySlug.get('kebersihan'),
      title: 'Bersih-bersih rumah mingguan',
      description: 'Butuh jasa kebersihan rutin untuk rumah 2 lantai setiap minggu. Area: 150m².',
      location: 'SRID=4326;POINT(112.74 -7.265)',
      address_text: 'Jl. Raya Darmo No. 12, Surabaya Barat',
      budget_min: 150000,
      budget_max: 250000,
      urgency: 'low',
      status: 'open',
    },
    {
      client_id: clientIds[2]!,
      category_id: catBySlug.get('listrik'),
      title: 'Perbaikan listrik rumah',
      description: 'Sering mati listrik di satu ruangan, kemungkinan kabel short atau MCB bermasalah.',
      location: 'SRID=4326;POINT(112.76 -7.25)',
      address_text: 'Jl. Kenjeran No. 88, Surabaya Utara',
      budget_min: 200000,
      budget_max: 500000,
      urgency: 'urgent',
      status: 'open',
    },
    // Assigned job (for payment/dispute testing)
    {
      client_id: clientIds[0]!,
      category_id: catBySlug.get('pipa-ledeng'),
      title: 'Perbaikan pipa bocor',
      description: 'Pipa air di kamar mandi bocor, air merembes ke lantai bawah.',
      location: 'SRID=4326;POINT(112.77 -7.26)',
      address_text: 'Jl. Dharmahusada No. 23, Surabaya Timur',
      budget_min: 150000,
      budget_max: 350000,
      urgency: 'urgent',
      status: 'assigned',
      assigned_worker_id: workerIds[3],
    },
    // In-progress job
    {
      client_id: clientIds[1]!,
      category_id: catBySlug.get('cat-finishing'),
      title: 'Cat ulang ruang tamu',
      description: 'Ingin cat ulang ruang tamu dengan warna krem. Luas ruangan sekitar 4x5 meter.',
      location: 'SRID=4326;POINT(112.75 -7.27)',
      address_text: 'Jl. Putat Jaya No. 7, Surabaya Selatan',
      budget_min: 300000,
      budget_max: 600000,
      urgency: 'normal',
      status: 'in_progress',
      assigned_worker_id: workerIds[4],
    },
    // Completed job (for review testing)
    {
      client_id: clientIds[2]!,
      category_id: catBySlug.get('servis-ac'),
      title: 'Servis AC kantor',
      description: 'Servis 3 unit AC di kantor. Sudah selesai dan puas dengan hasilnya.',
      location: 'SRID=4326;POINT(112.73 -7.24)',
      address_text: 'Jl. Basuki Rahmat No. 50, Surabaya Pusat',
      budget_min: 250000,
      budget_max: 750000,
      urgency: 'normal',
      status: 'completed',
      assigned_worker_id: workerIds[0],
    },
    // Reviewed job
    {
      client_id: clientIds[0]!,
      category_id: catBySlug.get('kebersihan'),
      title: 'Pindahan bersih',
      description: 'Pembersihan pasca pindahan rumah. Sudah selesai dan diberi rating.',
      location: 'SRID=4326;POINT(112.745 -7.255)',
      address_text: 'Jl. Gubeng No. 31, Surabaya Pusat',
      budget_min: 200000,
      budget_max: 400000,
      urgency: 'normal',
      status: 'reviewed',
      assigned_worker_id: workerIds[1],
    },
    // Cancelled job
    {
      client_id: clientIds[3]!,
      category_id: catBySlug.get('tukang-bangunan'),
      title: 'Renovasi dapur',
      description: 'Renovasi dapur dibatalkan karena perubahan rencana.',
      location: 'SRID=4326;POINT(112.76 -7.28)',
      address_text: 'Jl. Mulyorejo No. 15, Surabaya Timur',
      budget_min: 2000000,
      budget_max: 5000000,
      urgency: 'normal',
      status: 'cancelled',
    },
  ];

  const insertedIds: string[] = [];
  for (const job of jobs) {
    const { data, error } = await supabase.from('jobs').insert(job).select('id').single();
    if (error) {
      console.warn(`(skip job "${job.title}": ${error.message})`);
    } else if (data) {
      insertedIds.push(data.id);
    }
  }

  return insertedIds;
}

// ─────────────────────────────────────────────────────────────
// SEED: JOB APPLICATIONS
// ─────────────────────────────────────────────────────────────

async function seedJobApplications(
  supabase: Supa,
  jobIds: string[],
  workerIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('job_applications')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  // Workers apply to open jobs
  if (jobIds.length >= 3 && workerIds.length >= 4) {
    const job0 = jobIds[0]!;
    const job1 = jobIds[1]!;
    const job2 = jobIds[2]!;
    const w0 = workerIds[0]!;
    const w1 = workerIds[1]!;
    const w2 = workerIds[2]!;
    const w3 = workerIds[3]!;

    const applications = [
      { job_id: job0, worker_id: w0, message: 'Saya teknisi AC berpengalaman 8 tahun, siap servis hari ini.', proposed_rate: 250000, status: 'pending' as const },
      { job_id: job0, worker_id: w3, message: 'Bisa bantu cek AC, tarif kompetitif.', proposed_rate: 200000, status: 'pending' as const },
      { job_id: job1, worker_id: w1, message: 'Spesialis kebersihan rumah, hasil memuaskan.', proposed_rate: 200000, status: 'pending' as const },
      { job_id: job2, worker_id: w2, message: 'Ahli listrik bersertifikat, bisa diagnosa masalah.', proposed_rate: 350000, status: 'pending' as const },
    ];

    for (const app of applications) {
      const existing = await supabase
        .from('job_applications')
        .select('id')
        .eq('job_id', app.job_id)
        .eq('worker_id', app.worker_id)
        .maybeSingle();

      if (!existing.data) {
        const { error } = await supabase.from('job_applications').insert(app);
        if (error) console.warn(`(skip application: ${error.message})`);
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: REVIEWS
// ─────────────────────────────────────────────────────────────

async function seedReviews(
  supabase: Supa,
  jobIds: string[],
  clientIds: string[],
  workerIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('reviews')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  // Reviews for completed/reviewed jobs
  if (jobIds.length >= 7) {
    const reviews = [
      { job_id: jobIds[5], reviewer_id: clientIds[2], reviewee_id: workerIds[0], rating: 5, comment: 'Servis AC sangat memuaskan, teknisi ramah dan profesional. AC kembali dingin seperti baru.' },
      { job_id: jobIds[6], reviewer_id: clientIds[0], reviewee_id: workerIds[1], rating: 4, comment: 'Bersih-bersih rapi dan tepat waktu. Kurang sedikit di detail pojok-pojok.' },
      { job_id: jobIds[4], reviewer_id: clientIds[1], reviewee_id: workerIds[4], rating: 5, comment: 'Cat rapi dan warna sesuai permintaan. Sangat recommended!' },
    ];

    for (const review of reviews) {
      const existing = await supabase
        .from('reviews')
        .select('id')
        .eq('job_id', review.job_id)
        .eq('reviewer_id', review.reviewer_id)
        .maybeSingle();

      if (!existing.data) {
        const { error } = await supabase.from('reviews').insert(review);
        if (error) console.warn(`(skip review: ${error.message})`);
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: CONVERSATIONS & MESSAGES
// ─────────────────────────────────────────────────────────────

async function seedConversations(
  supabase: Supa,
  jobIds: string[],
  clientIds: string[],
  workerIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('conversations')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  // Create conversations for assigned/in-progress jobs
  if (jobIds.length >= 5) {
    const conversations = [
      { job_id: jobIds[3], client_id: clientIds[0], worker_id: workerIds[3], status: 'active' as const },
      { job_id: jobIds[4], client_id: clientIds[1], worker_id: workerIds[4], status: 'active' as const },
    ];

    const convIds: string[] = [];
    for (const conv of conversations) {
      const existing = await supabase
        .from('conversations')
        .select('id')
        .eq('job_id', conv.job_id)
        .maybeSingle();

      if (existing.data) {
        convIds.push(existing.data.id);
      } else {
        const { data, error } = await supabase.from('conversations').insert(conv).select('id').single();
        if (error) {
          console.warn(`(skip conversation: ${error.message})`);
        } else if (data) {
          convIds.push(data.id);
        }
      }
    }

    // Seed messages in conversations
    if (convIds.length >= 2) {
      const { count: msgCount } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true });

      if (!msgCount || msgCount === 0) {
        const messages = [
          // Conversation 1: pipa bocor
          { conversation_id: convIds[0], sender_id: clientIds[0], content: 'Pak Agus, pipa bocor di kamar mandi sudah parah. Bisa datang hari ini?', message_type: 'text' as const },
          { conversation_id: convIds[0], sender_id: workerIds[3], content: 'Siap Pak Andi, saya bisa datang jam 2 siang. Lokasi tepatnya di mana?', message_type: 'text' as const },
          { conversation_id: convIds[0], sender_id: clientIds[0], content: 'Jl. Dharmahusada No. 23, depan Indomaret. Sudah saya kirim pin lokasi.', message_type: 'text' as const },
          { conversation_id: convIds[0], sender_id: workerIds[3], content: 'Baik, saya akan cek dulu kerusakannya. Estimasi biaya sekitar Rp 250.000.', message_type: 'text' as const },

          // Conversation 2: cat ulang
          { conversation_id: convIds[1], sender_id: clientIds[1], content: 'Mba Maya, untuk warna cat yang saya pilih krem ya.', message_type: 'text' as const },
          { conversation_id: convIds[1], sender_id: workerIds[4], content: 'Baik Bu Siti, krem atau krem kekuningan? Saya bawa contoh warna nanti.', message_type: 'text' as const },
          { conversation_id: convIds[1], sender_id: clientIds[1], content: 'Krem muda saja ya. Berapa lama estimasi pengerjaan?', message_type: 'text' as const },
          { conversation_id: convIds[1], sender_id: workerIds[4], content: 'Untuk ruangan 4x5 meter, estimasi 2-3 hari. Termasuk amplas dan 2 lapis cat.', message_type: 'text' as const },
        ];

        for (const msg of messages) {
          const { error } = await supabase.from('messages').insert(msg);
          if (error) console.warn(`(skip message: ${error.message})`);
        }
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: TRANSACTIONS (PAYMENTS)
// ─────────────────────────────────────────────────────────────

async function seedTransactions(
  supabase: Supa,
  jobIds: string[],
  clientIds: string[],
  workerIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  if (jobIds.length >= 7) {
    const transactions = [
      // Completed job -> paid and released
      { job_id: jobIds[5], client_id: clientIds[2], worker_id: workerIds[0], amount: 500000, platform_fee: 50000, worker_payout: 450000, status: 'released' as const, payment_method: 'bank_transfer' as const, paid_at: new Date(Date.now() - 7 * 86400000).toISOString(), released_at: new Date(Date.now() - 5 * 86400000).toISOString() },
      // Reviewed job -> paid and released
      { job_id: jobIds[6], client_id: clientIds[0], worker_id: workerIds[1], amount: 300000, platform_fee: 30000, worker_payout: 270000, status: 'released' as const, payment_method: 'ewallet' as const, paid_at: new Date(Date.now() - 14 * 86400000).toISOString(), released_at: new Date(Date.now() - 12 * 86400000).toISOString() },
      // Assigned job -> held in escrow
      { job_id: jobIds[3], client_id: clientIds[0], worker_id: workerIds[3], amount: 300000, platform_fee: 30000, worker_payout: 270000, status: 'held_in_escrow' as const, payment_method: 'qris' as const, paid_at: new Date().toISOString() },
      // In-progress job -> pending payment
      { job_id: jobIds[4], client_id: clientIds[1], worker_id: workerIds[4], amount: 450000, platform_fee: 45000, worker_payout: 405000, status: 'pending_payment' as const },
    ];

    for (const txn of transactions) {
      const existing = await supabase
        .from('transactions')
        .select('id')
        .eq('job_id', txn.job_id)
        .maybeSingle();

      if (!existing.data) {
        const { error } = await supabase.from('transactions').insert(txn);
        if (error) console.warn(`(skip transaction: ${error.message})`);
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: ORGANIZATIONS (B2B)
// ─────────────────────────────────────────────────────────────

async function seedOrganizations(
  supabase: Supa,
  clientIds: string[],
  workerIds: string[],
): Promise<string[]> {
  const { count } = await supabase
    .from('organizations')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) {
    const { data } = await supabase.from('organizations').select('id');
    return (data ?? []).map((o) => o.id);
  }

  const orgs = [
    { name: 'PT Bersih Sejahtera', business_type: 'cleaning_service', address: 'Jl. Raya Gubeng No. 100, Surabaya', owner_id: clientIds[0], subscription_plan: 'premium', max_workers: 50 },
    { name: 'CV Teknik Mandiri', business_type: 'maintenance', address: 'Jl. Ahmad Yani No. 200, Surabaya', owner_id: clientIds[1], subscription_plan: 'basic', max_workers: 20 },
  ];

  const orgIds: string[] = [];
  for (const org of orgs) {
    const { data, error } = await supabase.from('organizations').insert(org).select('id').single();
    if (error) {
      console.warn(`(skip organization: ${error.message})`);
    } else if (data) {
      orgIds.push(data.id);

      // Add members
      const members = [
        { org_id: data.id, user_id: org.owner_id, role: 'owner', joined_at: new Date().toISOString() },
        { org_id: data.id, user_id: workerIds[0], role: 'admin', joined_at: new Date().toISOString() },
        { org_id: data.id, user_id: workerIds[1], role: 'manager', joined_at: new Date().toISOString() },
        { org_id: data.id, user_id: workerIds[2], role: 'viewer', joined_at: new Date().toISOString() },
      ];

      for (const member of members) {
        const existing = await supabase
          .from('org_members')
          .select('id')
          .eq('org_id', member.org_id)
          .eq('user_id', member.user_id)
          .maybeSingle();

        if (!existing.data) {
          const { error: mErr } = await supabase.from('org_members').insert(member);
          if (mErr) console.warn(`(skip member: ${mErr.message})`);
        }
      }
    }
  }

  return orgIds;
}

// ─────────────────────────────────────────────────────────────
// SEED: SHIFTS
// ─────────────────────────────────────────────────────────────

async function seedShifts(
  supabase: Supa,
  orgIds: string[],
  workerIds: string[],
  clientIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('shifts')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  if (orgIds.length === 0) return;

  const now = new Date();
  const createdBy = clientIds[0];
  const shifts = [
    // Organization 1 shifts
    { org_id: orgIds[0], worker_id: workerIds[0], title: 'Shift Pagi - Kebersihan', start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 0).toISOString(), end_time: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 0).toISOString(), location_name: 'Kantor Pusat PT Bersih', status: 'scheduled', is_recurring: true, recurrence_rule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', created_by: createdBy },
    { org_id: orgIds[0], worker_id: workerIds[1], title: 'Shift Sore - Kebersihan', start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 0).toISOString(), end_time: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 22, 0).toISOString(), location_name: 'Kantor Pusat PT Bersih', status: 'scheduled', is_recurring: true, recurrence_rule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR', created_by: createdBy },
    // Organization 2 shifts
    { org_id: orgIds[1], worker_id: workerIds[2], title: 'Shift Pagi - Maintenance', start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0).toISOString(), end_time: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 16, 0).toISOString(), location_name: 'Workshop CV Teknik', status: 'scheduled', is_recurring: false, created_by: createdBy },
  ];

  for (const shift of shifts) {
    const existing = await supabase
      .from('shifts')
      .select('id')
      .eq('org_id', shift.org_id)
      .eq('worker_id', shift.worker_id)
      .eq('title', shift.title)
      .maybeSingle();

    if (!existing.data) {
      const { error } = await supabase.from('shifts').insert(shift);
      if (error) console.warn(`(skip shift: ${error.message})`);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: ATTENDANCE LOGS
// ─────────────────────────────────────────────────────────────

async function seedAttendanceLogs(
  supabase: Supa,
  orgIds: string[],
  workerIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('attendance_logs')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  if (orgIds.length === 0) return;

  const now = new Date();
  const logs = [
    // Worker 0: On-time clock-in yesterday
    {
      worker_id: workerIds[0], org_id: orgIds[0],
      clock_in: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 7, 5).toISOString(),
      clock_out: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 15, 10).toISOString(),
      clock_in_location: 'SRID=4326;POINT(112.7521 -7.2575)',
      clock_out_location: 'SRID=4326;POINT(112.7521 -7.2575)',
      status: 'on_time',
    },
    // Worker 1: Late clock-in yesterday
    {
      worker_id: workerIds[1], org_id: orgIds[0],
      clock_in: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 14, 30).toISOString(),
      clock_out: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 22, 0).toISOString(),
      clock_in_location: 'SRID=4326;POINT(112.74 -7.265)',
      clock_out_location: 'SRID=4326;POINT(112.74 -7.265)',
      status: 'late',
    },
    // Worker 2: On-time today
    {
      worker_id: workerIds[2], org_id: orgIds[1],
      clock_in: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0).toISOString(),
      clock_in_location: 'SRID=4326;POINT(112.76 -7.25)',
      status: 'on_time',
    },
  ];

  for (const log of logs) {
    const existing = await supabase
      .from('attendance_logs')
      .select('id')
      .eq('worker_id', log.worker_id)
      .eq('org_id', log.org_id)
      .gte('clock_in', new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2).toISOString())
      .maybeSingle();

    if (!existing.data) {
      const { error } = await supabase.from('attendance_logs').insert(log);
      if (error) console.warn(`(skip attendance log: ${error.message})`);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: PAYROLL RECORDS
// ─────────────────────────────────────────────────────────────

async function seedPayrollRecords(
  supabase: Supa,
  orgIds: string[],
  workerIds: string[],
  clientIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('payroll_records')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  if (orgIds.length === 0) return;

  const records = [
    // Approved payroll for last month
    {
      org_id: orgIds[0], worker_id: workerIds[0],
      pay_period_start: '2026-05-01', pay_period_end: '2026-05-31',
      total_hours: 160, hourly_rate: 80000, overtime_hours: 8, overtime_rate: 120000,
      total_amount: 13760000, deductions: 0, net_amount: 13760000,
      status: 'approved', approved_by: clientIds[0],
      approved_at: new Date().toISOString(),
    },
    // Calculated payroll (pending approval)
    {
      org_id: orgIds[0], worker_id: workerIds[1],
      pay_period_start: '2026-05-01', pay_period_end: '2026-05-31',
      total_hours: 120, hourly_rate: 60000, overtime_hours: 0, overtime_rate: 90000,
      total_amount: 7200000, deductions: 0, net_amount: 7200000,
      status: 'calculated',
    },
    // Draft payroll
    {
      org_id: orgIds[1], worker_id: workerIds[2],
      pay_period_start: '2026-06-01', pay_period_end: '2026-06-15',
      total_hours: 80, hourly_rate: 100000, overtime_hours: 4, overtime_rate: 150000,
      total_amount: 8600000, deductions: 0, net_amount: 8600000,
      status: 'draft',
    },
  ];

  for (const record of records) {
    const existing = await supabase
      .from('payroll_records')
      .select('id')
      .eq('org_id', record.org_id)
      .eq('worker_id', record.worker_id)
      .eq('pay_period_start', record.pay_period_start)
      .maybeSingle();

    if (!existing.data) {
      const { error } = await supabase.from('payroll_records').insert(record);
      if (error) console.warn(`(skip payroll record: ${error.message})`);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: DISPUTES
// ─────────────────────────────────────────────────────────────

async function seedDisputes(
  supabase: Supa,
  jobIds: string[],
  clientIds: string[],
  workerIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('disputes')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  if (jobIds.length >= 5) {
    const disputes = [
      // Open dispute
      {
        job_id: jobIds[3], filed_by: clientIds[0], filed_against: workerIds[3],
        reason: 'service_not_matching' as const,
        description: 'Pekerjaan perbaikan pipa belum selesai, namun pekerja meminta pembayaran penuh. Pipa masih bocor.',
        status: 'open' as const,
        evidence_urls: [],
      },
      // Under review dispute
      {
        job_id: jobIds[4], filed_by: workerIds[4], filed_against: clientIds[1],
        reason: 'payment_issue' as const,
        description: 'Client belum melakukan pembayaran setelah pekerjaan cat selesai. Sudah 3 hari menunggu.',
        status: 'under_review' as const,
        evidence_urls: [],
      },
      // Resolved dispute
      {
        job_id: jobIds[5], filed_by: clientIds[2], filed_against: workerIds[0],
        reason: 'property_damage' as const,
        description: 'Saat servis AC, dinding tergores. Namun technician sudah menawarkan ganti rugi.',
        status: 'resolved_partial' as const,
        resolution: 'Refund 50% untuk kompensasi kerusakan dinding.',
        resolved_by: clientIds[2],
        resolved_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
    ];

    for (const dispute of disputes) {
      const existing = await supabase
        .from('disputes')
        .select('id')
        .eq('job_id', dispute.job_id)
        .maybeSingle();

      if (!existing.data) {
        const { error } = await supabase.from('disputes').insert(dispute);
        if (error) console.warn(`(skip dispute: ${error.message})`);
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: NOTIFICATIONS
// ─────────────────────────────────────────────────────────────

async function seedNotifications(
  supabase: Supa,
  clientIds: string[],
  workerIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  const notifications = [
    // Client notifications
    { user_id: clientIds[0], type: 'job_match', title: 'Pekerjaan Cocok', body: 'Ditemukan 3 pekerja untuk pekerjaan "Servis AC tidak dingin"', is_read: false },
    { user_id: clientIds[0], type: 'payment', title: 'Pembayaran Berhasil', body: 'Pembayaran untuk pekerjaan pipa bocor berhasil diproses.', is_read: true },
    { user_id: clientIds[1], type: 'job_status', title: 'Status Pekerjaan', body: 'Pekerjaan "Cat ulang ruang tamu" sedang dalam proses.', is_read: false },

    // Worker notifications
    { user_id: workerIds[0], type: 'job_match', title: 'Lowongan Baru', body: 'Ada lowongan baru: "Servis AC tidak dingin" di dekat lokasi Anda.', is_read: false },
    { user_id: workerIds[0], type: 'payment', title: 'Pembayaran Diterima', body: 'Pembayaran Rp 450.000 telah dilepaskan ke rekening Anda.', is_read: true },
    { user_id: workerIds[1], type: 'chat_message', title: 'Pesan Baru', body: 'Andi mengirim pesan tentang jadwal pembersihan.', is_read: false },
    { user_id: workerIds[2], type: 'shift_reminder', title: 'Pengingat Shift', body: 'Anda memiliki shift besok pagi jam 08:00.', is_read: false },
  ];

  for (const notif of notifications) {
    const { error } = await supabase.from('notifications').insert(notif);
    if (error) console.warn(`(skip notification: ${error.message})`);
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: WORKER VERIFICATIONS
// ─────────────────────────────────────────────────────────────

async function seedWorkerVerifications(
  supabase: Supa,
  workerIds: string[],
  clientIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('worker_verifications')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  const verifications = [
    { worker_id: workerIds[0], ktp_number_hash: 'hash_joko_1234567890', ktp_number_masked: '35**************1234', full_name_ktp: 'JOKO SUSANTO', ktp_image_path: 'verifications/joko-ktp.jpg', selfie_image_path: 'verifications/joko-selfie.jpg', status: 'approved' as const, reviewed_by: clientIds[2], reviewed_at: new Date(Date.now() - 30 * 86400000).toISOString() },
    { worker_id: workerIds[1], ktp_number_hash: 'hash_dewi_2345678901', ktp_number_masked: '35**************2345', full_name_ktp: 'DEWI LESTARI', ktp_image_path: 'verifications/dewi-ktp.jpg', selfie_image_path: 'verifications/dewi-selfie.jpg', status: 'approved' as const, reviewed_by: clientIds[2], reviewed_at: new Date(Date.now() - 25 * 86400000).toISOString() },
    { worker_id: workerIds[2], ktp_number_hash: 'hash_rudi_3456789012', ktp_number_masked: '35**************3456', full_name_ktp: 'RUDI HERMAWAN', ktp_image_path: 'verifications/rudi-ktp.jpg', selfie_image_path: 'verifications/rudi-selfie.jpg', status: 'pending' as const },
    { worker_id: workerIds[3], ktp_number_hash: 'hash_agus_4567890123', ktp_number_masked: '35**************4567', full_name_ktp: 'AGUS SALIM', ktp_image_path: 'verifications/agus-ktp.jpg', selfie_image_path: 'verifications/agus-selfie.jpg', status: 'pending' as const },
    { worker_id: workerIds[4], ktp_number_hash: 'hash_maya_5678901234', ktp_number_masked: '35**************5678', full_name_ktp: 'MAYA PUTRI', ktp_image_path: 'verifications/maya-ktp.jpg', selfie_image_path: 'verifications/maya-selfie.jpg', status: 'rejected' as const, rejection_reason: 'Foto KTP tidak jelas, mohon upload ulang.', reviewed_by: clientIds[2], reviewed_at: new Date(Date.now() - 5 * 86400000).toISOString() },
  ];

  for (const v of verifications) {
    const existing = await supabase
      .from('worker_verifications')
      .select('id')
      .eq('worker_id', v.worker_id)
      .maybeSingle();

    if (!existing.data) {
      const { error } = await supabase.from('worker_verifications').insert(v);
      if (error) console.warn(`(skip verification: ${error.message})`);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// SEED: PAYMENT METHODS
// ─────────────────────────────────────────────────────────────

async function seedPaymentMethods(
  supabase: Supa,
  clientIds: string[],
): Promise<void> {
  const { count } = await supabase
    .from('payment_methods')
    .select('id', { count: 'exact', head: true });

  if (count && count > 0) return;

  const methods = [
    { user_id: clientIds[0], type: 'bank_transfer' as const, provider: 'BCA', account_number_masked: '****1234', is_default: true },
    { user_id: clientIds[0], type: 'ewallet' as const, provider: 'GoPay', account_number_masked: '+62812****891', is_default: false },
    { user_id: clientIds[1], type: 'bank_transfer' as const, provider: 'Mandiri', account_number_masked: '****5678', is_default: true },
    { user_id: clientIds[2], type: 'qris' as const, provider: 'QRIS', account_number_masked: 'QRIS-001', is_default: true },
  ];

  for (const method of methods) {
    const existing = await supabase
      .from('payment_methods')
      .select('id')
      .eq('user_id', method.user_id)
      .eq('type', method.type)
      .eq('provider', method.provider)
      .maybeSingle();

    if (!existing.data) {
      const { error } = await supabase.from('payment_methods').insert(method);
      if (error) console.warn(`(skip payment method: ${error.message})`);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// MAIN SEED FUNCTION
// ─────────────────────────────────────────────────────────────

async function main() {
  console.warn('🚀 Starting comprehensive data seed...\n');

  const supabase = createServiceRoleClient();

  // 1. Seed categories first (required for other seeds)
  console.warn('📂 Seeding categories...');
  const { data: cats } = await supabase.from('categories').select('id, slug');
  if (!cats || cats.length === 0) {
    console.warn('   No categories found. Running category seed...');
    const { seedCategories } = await import('./categories');
    await seedCategories(supabase);
    const { data: catsAfter } = await supabase.from('categories').select('id, slug');
    if (!catsAfter || catsAfter.length === 0) {
      throw new Error('Category seed failed — no categories after seeding.');
    }
    cats.push(...catsAfter);
  }
  const catBySlug = new Map(cats.map((c) => [c.slug, c.id]));
  console.warn(`   ✅ ${cats.length} categories ready.\n`);

  // 2. Seed users (admin, clients, workers)
  console.warn('👤 Seeding users...');
  const adminId = await ensureUser(supabase, ADMIN);
  await ensureProfile(supabase, adminId, ADMIN);
  console.warn(`   ✅ Admin: ${ADMIN.email}`);

  const clientIds: string[] = [];
  for (const c of CLIENTS) {
    const id = await ensureUser(supabase, c);
    await ensureProfile(supabase, id, c);
    clientIds.push(id);
    console.warn(`   ✅ Client: ${c.email}`);
  }

  const workerIds: string[] = [];
  for (const w of WORKERS) {
    const id = await ensureUser(supabase, w);
    await ensureProfile(supabase, id, w);
    workerIds.push(id);
    const workerProfileId = await ensureWorkerProfile(supabase, id, w);
    await mapWorkerCategories(supabase, workerProfileId, w.categorySlugs, catBySlug);
    console.warn(`   ✅ Worker: ${w.email}`);
  }
  console.warn('');

  // 3. Seed jobs (various statuses)
  console.warn('💼 Seeding jobs...');
  const jobIds = await seedJobs(supabase, clientIds, workerIds, catBySlug);
  console.warn(`   ✅ ${jobIds.length} jobs created.\n`);

  // 4. Seed job applications
  console.warn('📋 Seeding job applications...');
  await seedJobApplications(supabase, jobIds, workerIds);
  console.warn('   ✅ Job applications seeded.\n');

  // 5. Seed reviews
  console.warn('⭐ Seeding reviews...');
  await seedReviews(supabase, jobIds, clientIds, workerIds);
  console.warn('   ✅ Reviews seeded.\n');

  // 6. Seed conversations & messages
  console.warn('💬 Seeding conversations & messages...');
  await seedConversations(supabase, jobIds, clientIds, workerIds);
  console.warn('   ✅ Conversations & messages seeded.\n');

  // 7. Seed transactions
  console.warn('💰 Seeding transactions...');
  await seedTransactions(supabase, jobIds, clientIds, workerIds);
  console.warn('   ✅ Transactions seeded.\n');

  // 8. Seed organizations
  console.warn('🏢 Seeding organizations...');
  const orgIds = await seedOrganizations(supabase, clientIds, workerIds);
  console.warn(`   ✅ ${orgIds.length} organizations created.\n`);

  // 9. Seed shifts
  console.warn('📅 Seeding shifts...');
  await seedShifts(supabase, orgIds, workerIds, clientIds);
  console.warn('   ✅ Shifts seeded.\n');

  // 10. Seed attendance logs
  console.warn('📍 Seeding attendance logs...');
  await seedAttendanceLogs(supabase, orgIds, workerIds);
  console.warn('   ✅ Attendance logs seeded.\n');

  // 11. Seed payroll records
  console.warn('💸 Seeding payroll records...');
  await seedPayrollRecords(supabase, orgIds, workerIds, clientIds);
  console.warn('   ✅ Payroll records seeded.\n');

  // 12. Seed disputes
  console.warn('⚠️  Seeding disputes...');
  await seedDisputes(supabase, jobIds, clientIds, workerIds);
  console.warn('   ✅ Disputes seeded.\n');

  // 13. Seed notifications
  console.warn('🔔 Seeding notifications...');
  await seedNotifications(supabase, clientIds, workerIds);
  console.warn('   ✅ Notifications seeded.\n');

  // 14. Seed worker verifications
  console.warn('🪪 Seeding worker verifications...');
  await seedWorkerVerifications(supabase, workerIds, clientIds);
  console.warn('   ✅ Worker verifications seeded.\n');

  // 15. Seed payment methods
  console.warn('💳 Seeding payment methods...');
  await seedPaymentMethods(supabase, clientIds);
  console.warn('   ✅ Payment methods seeded.\n');

  // Summary
  console.warn('═══════════════════════════════════════════════════════════════');
  console.warn('✅ COMPREHENSIVE DATA SEED COMPLETE');
  console.warn('═══════════════════════════════════════════════════════════════');
  console.warn(`   Admin:     ${ADMIN.email}`);
  console.warn(`   Clients:   ${clientIds.length} (${CLIENTS.map((c) => c.email).join(', ')})`);
  console.warn(`   Workers:   ${workerIds.length} (${WORKERS.map((w) => w.email).join(', ')})`);
  console.warn(`   Jobs:      ${jobIds.length} (open, assigned, in_progress, completed, reviewed, cancelled)`);
  console.warn(`   Orgs:      ${orgIds.length}`);
  console.warn(`   Password:  ${PASSWORD}`);
  console.warn('═══════════════════════════════════════════════════════════════\n');
}

main().catch((err) => {
  console.error('❌ Comprehensive seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
