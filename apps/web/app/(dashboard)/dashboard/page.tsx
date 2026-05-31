import Link from 'next/link';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  JobCard,
  RatingStars,
  buttonVariants,
  formatIDR,
} from '@gaweanid/ui';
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

/**
 * Client dashboard (T18) — summary cards + recent jobs + nearest worker teaser.
 * Server component; reads only the caller's data via RLS-protected views.
 */
export default async function ClientDashboardPage() {
  await requireAuth();
  const profile = await getProfile();

  if (!profile) {
    // The dashboard layout already redirects, but keep a safe fallback.
    return null;
  }

  const supabase = await getServerSupabase();

  const { data: jobsData } = await supabase
    .from('jobs_with_coords')
    .select('*')
    .eq('client_id', profile.id)
    .order('created_at', { ascending: false })
    .returns<JobListItem[]>();

  const jobs = jobsData ?? [];

  const activeCount = jobs.filter((job) => isActive(job.status)).length;
  const completedJobs = jobs.filter((job) => isCompleted(job.status));
  const completedCount = completedJobs.length;
  const totalSpend = completedJobs.reduce(
    (sum, job) => sum + (job.budget_max ?? job.budget_min ?? 0),
    0,
  );

  const recentJobs = jobs.slice(0, 5);

  // Nearest workers teaser — top 3 by rating. Two queries (worker_profiles +
  // profiles) instead of an embedded join so the typed Database surface stays
  // happy without a foreign-key embed alias.
  const { data: topWorkerRows } = await supabase
    .from('worker_profiles')
    .select('user_id, rating_avg, rating_count')
    .order('rating_avg', { ascending: false, nullsFirst: false })
    .limit(3)
    .returns<Pick<WorkerProfile, 'user_id' | 'rating_avg' | 'rating_count'>[]>();

  const topWorkerIds = (topWorkerRows ?? []).map((w) => w.user_id);
  let workerProfiles: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>[] = [];
  if (topWorkerIds.length > 0) {
    const { data: workerProfileRows } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .in('id', topWorkerIds)
      .returns<Pick<Profile, 'id' | 'full_name' | 'avatar_url'>[]>();
    workerProfiles = workerProfileRows ?? [];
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

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Halo, {profile.full_name?.split(' ')[0] || 'Pengguna'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Pantau pekerjaan Anda dan temukan pekerja terdekat.
          </p>
        </div>
        <Link
          href="/jobs/new"
          className={buttonVariants({ size: 'lg' })}
          data-testid="create-job-cta"
        >
          Buat Pekerjaan Baru
        </Link>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pekerjaan Aktif
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="text-3xl font-semibold tracking-tight text-foreground"
              data-testid="active-jobs-count"
            >
              {activeCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sedang dikerjakan atau menunggu pekerja.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pekerjaan Selesai
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="text-3xl font-semibold tracking-tight text-foreground"
              data-testid="completed-jobs-count"
            >
              {completedCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Riwayat pekerjaan yang sudah rampung.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Pengeluaran
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="text-3xl font-semibold tracking-tight text-foreground"
              data-testid="total-spend"
            >
              {formatIDR(totalSpend)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Estimasi dari pekerjaan yang selesai.
            </p>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Pekerjaan Terbaru
            </h2>
            {jobs.length > 0 ? (
              <Link
                href="/jobs"
                className="text-sm font-medium text-primary hover:underline"
              >
                Lihat semua
              </Link>
            ) : null}
          </div>

          {recentJobs.length === 0 ? (
            <Card>
              <CardContent className="space-y-3 p-6 text-center">
                <p className="text-sm text-muted-foreground">Belum ada pekerjaan</p>
                <Link
                  href="/jobs/new"
                  className={buttonVariants()}
                  data-testid="create-job-empty-cta"
                >
                  Buat Pekerjaan Baru
                </Link>
              </CardContent>
            </Card>
          ) : (
            <ul className="grid gap-3">
              {recentJobs.map((job) => (
                <li key={job.id} data-testid="recent-job-item">
                  <JobCard
                    job={{
                      id: job.id,
                      title: job.title,
                      category_name: job.category_name,
                      address_text: job.address_text,
                      budget_min: job.budget_min,
                      budget_max: job.budget_max,
                      urgency: job.urgency,
                      status: job.status,
                      created_at: job.created_at,
                    }}
                    href={`/pekerjaan/${job.id}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Pekerja Terdekat
            </h2>
            <Link
              href="/jobs"
              className="text-sm font-medium text-primary hover:underline"
            >
              Lihat semua
            </Link>
          </div>

          {nearbyWorkers.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">
                Belum ada pekerja yang tersedia.
              </CardContent>
            </Card>
          ) : (
            <ul className="space-y-2">
              {nearbyWorkers.map((worker) => (
                <li key={worker.user_id}>
                  <Link
                    href={`/workers/${worker.user_id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50 hover:bg-accent/5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {worker.full_name}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <RatingStars rating={worker.rating_avg ?? 0} />
                        <span className="text-xs text-muted-foreground">
                          {worker.rating_count} ulasan
                        </span>
                      </div>
                    </div>
                    <span className="text-xs text-primary">Lihat profil</span>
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
