import Link from 'next/link';
import { redirect } from 'next/navigation';

import { Card, CardContent, StatusBadge, buttonVariants, cn } from '@gaweanid/ui';
import type { JobListItem } from '@gaweanid/types';
import type { WorkerProfile } from '@gaweanid/db';

import { getProfile, requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

import { AvailabilityToggle } from './_components/AvailabilityToggle';
import { NearbyJobs } from './_components/NearbyJobs';
import { EarningsSummary } from './_components/EarningsChart';
import { JobHistoryTable, type JobHistoryItem } from './_components/JobHistoryTable';

export const dynamic = 'force-dynamic';

const ACTIVE_STATUSES = ['assigned', 'in_progress'] as const;
const HISTORY_STATUSES = ['completed', 'reviewed', 'cancelled'] as const;

/**
 * Worker dashboard (T21) at /dashboard/pekerja. Server component: gates on the
 * WORKER role, then composes the availability toggle, nearby jobs, active jobs,
 * earnings summary, and job history. Per-section live data is fetched by the
 * client sub-components; the server seeds worker_profile + active/history jobs.
 */
export default async function WorkerDashboardPage() {
  await requireAuth();
  const profile = await getProfile();

  if (!profile) {
    redirect('/masuk');
  }
  if (profile.role !== 'WORKER') {
    redirect('/dashboard');
  }

  const supabase = await getServerSupabase();

  // Worker profile → availability + rating (the earnings API omits rating).
  const { data: workerProfile } = await supabase
    .from('worker_profiles')
    .select('is_available, rating_avg')
    .eq('user_id', profile.id)
    .maybeSingle<Pick<WorkerProfile, 'is_available' | 'rating_avg'>>();

  const isAvailable = workerProfile?.is_available ?? false;
  const ratingAvg = workerProfile?.rating_avg ?? 0;

  // Active jobs assigned to this worker.
  const { data: activeData } = await supabase
    .from('jobs_with_coords')
    .select('*')
    .eq('assigned_worker_id', profile.id)
    .in('status', [...ACTIVE_STATUSES])
    .order('created_at', { ascending: false })
    .returns<JobListItem[]>();

  const activeJobs = activeData ?? [];

  // Past jobs for the history table.
  const { data: historyData } = await supabase
    .from('jobs_with_coords')
    .select('*')
    .eq('assigned_worker_id', profile.id)
    .in('status', [...HISTORY_STATUSES])
    .order('updated_at', { ascending: false })
    .returns<JobListItem[]>();

  const historyJobs: JobHistoryItem[] = (historyData ?? []).map((job) => ({
    id: job.id,
    title: job.title,
    client_name: job.client_name,
    status: job.status,
    budget: job.budget_max ?? job.budget_min ?? null,
    date: job.updated_at,
  }));

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Halo, {profile.full_name?.split(' ')[0] || 'Pekerja'}
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola ketersediaan, temukan pekerjaan, dan pantau penghasilan Anda.
        </p>
      </header>

      <AvailabilityToggle initialAvailable={isAvailable} />

      <NearbyJobs />

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Pekerjaan Aktif
          </h2>
          <p className="text-sm text-muted-foreground">
            Pekerjaan yang sedang Anda kerjakan.
          </p>
        </div>

        {activeJobs.length === 0 ? (
          <Card>
            <CardContent
              className="flex flex-col items-center justify-center gap-2 py-12 text-center"
              data-testid="active-jobs-empty"
            >
              <p className="text-base font-semibold text-foreground">
                Belum ada pekerjaan aktif
              </p>
              <p className="text-sm text-muted-foreground">
                Pekerjaan yang Anda terima akan muncul di sini.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeJobs.map((job) => {
              const actionLabel = job.status === 'in_progress' ? 'Selesai' : 'Mulai';
              return (
                <Link
                  key={job.id}
                  href={`/pekerjaan/${job.id}`}
                  data-testid="active-job-card"
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 text-sm font-semibold text-foreground">
                      {job.title}
                    </h3>
                    <StatusBadge status={job.status} className="shrink-0" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Klien: {job.client_name ?? '-'}
                  </p>
                  <span
                    className={cn(buttonVariants({ size: 'sm' }), 'mt-auto w-fit')}
                    aria-hidden="true"
                  >
                    {actionLabel}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <EarningsSummary ratingAvg={ratingAvg} />

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Riwayat Pekerjaan
          </h2>
          <p className="text-sm text-muted-foreground">
            Pekerjaan yang telah selesai atau dibatalkan.
          </p>
        </div>

        <JobHistoryTable jobs={historyJobs} />
      </section>
    </div>
  );
}
