import Link from 'next/link';

import { RatingStars, formatIDR } from '@gaweanid/ui';
import type { JobListItem } from '@gaweanid/types';
import type { Profile, WorkerProfile } from '@gaweanid/db';

import { getProfile, requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

const ACTIVE_STATUSES = ['open', 'matching', 'assigned', 'in_progress'] as const;
const COMPLETED_STATUSES = ['completed', 'reviewed'] as const;

type ActiveStatus = (typeof ACTIVE_STATUSES)[number];
type CompletedStatus = (typeof COMPLETED_STATUSES)[number];

function isActive(status: JobListItem['status']): status is ActiveStatus {
  return (ACTIVE_STATUSES as readonly string[]).includes(status);
}

function isCompleted(status: JobListItem['status']): status is CompletedStatus {
  return (COMPLETED_STATUSES as readonly string[]).includes(status);
}

interface NearbyWorker {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  rating_avg: number;
  rating_count: number;
}

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-saffron text-ink',
  matching: 'bg-indigo text-cream',
  assigned: 'bg-jade text-cream',
  in_progress: 'bg-jade text-cream',
  completed: 'bg-paper-2 text-ink',
  reviewed: 'bg-paper-2 text-ink',
  cancelled: 'bg-rose text-ink',
};

const STATUS_LABELS: Record<string, string> = {
  open: 'Terbuka',
  matching: 'Mencocokkan',
  assigned: 'Ditugaskan',
  in_progress: 'Berlangsung',
  completed: 'Selesai',
  reviewed: 'Diulas',
  cancelled: 'Dibatalkan',
};

const STATUS_STRIPE: Record<string, string> = {
  open: 'bg-saffron',
  matching: 'bg-indigo',
  assigned: 'bg-jade',
  in_progress: 'bg-jade',
  completed: 'bg-paper-2',
  reviewed: 'bg-paper-2',
  cancelled: 'bg-rose',
};

/**
 * Client dashboard — summary bento tiles + recent jobs + nearest worker teaser.
 * Museum aesthetic: Fraunces serif, terracotta/jade/saffron, thick ink borders.
 */
export default async function ClientDashboardPage() {
  await requireAuth();
  const profile = await getProfile();
  if (!profile) return null;

  const supabase = await getServerSupabase();

  const { data: jobsData } = await supabase
    .from('jobs_with_coords')
    .select('*')
    .eq('client_id', profile.id)
    .order('created_at', { ascending: false })
    .returns<JobListItem[]>();

  const jobs = jobsData ?? [];
  const activeCount = jobs.filter((j) => isActive(j.status)).length;
  const completedJobs = jobs.filter((j) => isCompleted(j.status));
  const completedCount = completedJobs.length;
  const totalSpend = completedJobs.reduce(
    (sum, j) => sum + (j.budget_max ?? j.budget_min ?? 0),
    0,
  );
  const recentJobs = jobs.slice(0, 5);

  const { data: topWorkerRows } = await supabase
    .from('worker_profiles')
    .select('user_id, rating_avg, rating_count')
    .order('rating_avg', { ascending: false, nullsFirst: false })
    .limit(3)
    .returns<Pick<WorkerProfile, 'user_id' | 'rating_avg' | 'rating_count'>[]>();

  const topWorkerIds = (topWorkerRows ?? []).map((w) => w.user_id);
  let workerProfiles: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>[] = [];
  if (topWorkerIds.length > 0) {
    const { data: rows } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .in('id', topWorkerIds)
      .returns<Pick<Profile, 'id' | 'full_name' | 'avatar_url'>[]>();
    workerProfiles = rows ?? [];
  }

  const profileMap = new Map(workerProfiles.map((p) => [p.id, p]));
  const nearbyWorkers: NearbyWorker[] = (topWorkerRows ?? [])
    .map((w) => {
      const p = profileMap.get(w.user_id);
      if (!p) return null;
      return {
        user_id: w.user_id,
        full_name: p.full_name,
        avatar_url: p.avatar_url,
        rating_avg: w.rating_avg,
        rating_count: w.rating_count,
      } satisfies NearbyWorker;
    })
    .filter((w): w is NearbyWorker => w !== null);

  const firstName = profile.full_name?.split(' ')[0] || 'Pengguna';

  return (
    <div className="space-y-10">

      {/* ── Page header ── */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-ink-soft mb-1 flex items-center gap-2">
            <span className="w-5 h-[2px] bg-terracotta inline-block" />
            Dashboard Klien
          </p>
          <h1 className="font-serif text-ink">
            Halo, <span className="brush text-ink">{firstName}!</span>
          </h1>
          <p className="mt-2 text-[clamp(0.9rem,1.1vw,1rem)] font-medium text-ink-soft">
            Pantau pekerjaan dan temukan pekerja terbaik di sekitarmu.
          </p>
        </div>
        <Link
          href="/jobs/new"
          data-testid="create-job-cta"
          className="inline-flex items-center gap-2 bg-terracotta text-cream border-2 border-ink px-6 py-3 font-bold text-sm shadow-mid hover:shadow-thin hover:translate-y-1 hover:translate-x-1 transition-all -rotate-1 hover:rotate-0 self-start sm:self-auto whitespace-nowrap"
        >
          + Buat Pekerjaan Baru
        </Link>
      </header>

      {/* ── Bento stat tiles ── */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="relative bg-paper border-2 border-ink shadow-thick -rotate-1 hover:rotate-0 transition-transform overflow-hidden">
          <div className="h-2 bg-saffron w-full" />
          <div className="p-5">
            <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft mb-3">Pekerjaan Aktif</p>
            <p className="font-serif text-5xl text-ink leading-none" data-testid="active-jobs-count">{activeCount}</p>
            <p className="mt-2 text-xs font-medium text-ink-soft">Sedang dikerjakan atau menunggu pekerja</p>
          </div>
        </div>

        <div className="relative bg-paper border-2 border-ink shadow-thick hover:-rotate-1 transition-transform overflow-hidden">
          <div className="h-2 bg-jade w-full" />
          <div className="p-5">
            <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft mb-3">Pekerjaan Selesai</p>
            <p className="font-serif text-5xl text-ink leading-none" data-testid="completed-jobs-count">{completedCount}</p>
            <p className="mt-2 text-xs font-medium text-ink-soft">Riwayat pekerjaan yang sudah rampung</p>
          </div>
        </div>

        <div className="relative bg-paper border-2 border-ink shadow-thick rotate-1 hover:rotate-0 transition-transform overflow-hidden">
          <div className="h-2 bg-terracotta w-full" />
          <div className="p-5">
            <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft mb-3">Total Pengeluaran</p>
            <p className="font-serif text-3xl text-ink leading-none" data-testid="total-spend">{formatIDR(totalSpend)}</p>
            <p className="mt-2 text-xs font-medium text-ink-soft">Estimasi dari pekerjaan yang selesai</p>
          </div>
        </div>
      </section>

      {/* ── Main content ── */}
      <div className="grid gap-8 lg:grid-cols-3">

        {/* Recent jobs */}
        <section className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-ink text-2xl">Pekerjaan Terbaru</h2>
            {jobs.length > 0 && (
              <Link href="/jobs" className="text-sm font-bold text-terracotta hover:underline underline-offset-2">
                Lihat semua →
              </Link>
            )}
          </div>

          {recentJobs.length === 0 ? (
            <div className="border-2 border-dashed border-ink/30 p-10 text-center">
              <p className="font-serif italic text-2xl text-ink-soft mb-1">"Belum ada yang dikerjakan."</p>
              <div className="w-12 h-[2px] bg-ink/20 mx-auto my-4" />
              <p className="text-sm text-ink-soft mb-6">Mulai dengan membuat pekerjaan pertamamu!</p>
              <Link
                href="/jobs/new"
                data-testid="create-job-empty-cta"
                className="inline-flex items-center gap-2 bg-terracotta text-cream border-2 border-ink px-6 py-2.5 font-bold text-sm shadow-mid hover:shadow-thin hover:translate-y-1 hover:translate-x-1 transition-all"
              >
                + Buat Pekerjaan Baru
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {recentJobs.map((job) => (
                <li key={job.id} data-testid="recent-job-item">
                  <Link
                    href={`/pekerjaan/${job.id}`}
                    className="flex items-stretch border-2 border-ink bg-paper shadow-thin hover:shadow-mid hover:-translate-y-0.5 transition-all group"
                  >
                    <div className={`w-2 shrink-0 ${STATUS_STRIPE[job.status] ?? 'bg-paper-2'}`} />
                    <div className="flex-1 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-bold text-ink text-sm leading-snug">{job.title}</p>
                        <span className={`shrink-0 text-[0.6rem] font-bold uppercase tracking-widest px-2 py-0.5 border border-ink ${STATUS_COLORS[job.status] ?? 'bg-paper-2 text-ink'}`}>
                          {STATUS_LABELS[job.status] ?? job.status}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-3 text-xs text-ink-soft font-medium">
                        {job.category_name && (
                          <span className="bg-paper-2 border border-ink/30 px-2 py-0.5">{job.category_name}</span>
                        )}
                        {job.address_text && <span>📍 {job.address_text}</span>}
                      </div>
                    </div>
                    <div className="flex items-center pr-4 text-ink-soft group-hover:text-terracotta transition-colors text-sm">→</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Nearby workers */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-ink text-2xl">Pekerja Terdekat</h2>
            <Link href="/jobs" className="text-sm font-bold text-terracotta hover:underline underline-offset-2">
              Lihat semua →
            </Link>
          </div>

          {nearbyWorkers.length === 0 ? (
            <div className="border-2 border-dashed border-ink/30 p-6 text-center">
              <p className="font-serif italic text-ink-soft">"Belum ada pekerja tersedia."</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {nearbyWorkers.map((worker) => (
                <li key={worker.user_id}>
                  <Link
                    href={`/workers/${worker.user_id}`}
                    className="flex items-center gap-3 border-2 border-ink bg-paper p-3 shadow-thin hover:shadow-mid hover:-translate-y-0.5 transition-all group"
                  >
                    <div className="w-10 h-10 shrink-0 border-2 border-ink bg-paper-2 flex items-center justify-center font-serif font-bold text-ink text-lg">
                      {worker.full_name?.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-ink truncate">{worker.full_name}</p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <RatingStars rating={worker.rating_avg ?? 0} />
                        <span className="text-xs text-ink-soft">{worker.rating_count} ulasan</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-terracotta group-hover:underline shrink-0">Lihat →</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
