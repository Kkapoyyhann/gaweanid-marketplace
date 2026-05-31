import Link from 'next/link';
import { Toaster } from 'sonner';

import {
  Avatar,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CategoryBadge,
  PriceDisplay,
  RatingStars,
  StatusBadge,
  UrgencyBadge,
  buttonVariants,
  formatIDR,
} from '@gaweanid/ui';
import type { JobListItem, JobStatus } from '@gaweanid/types';
import type { Profile, UserRole, WorkerProfile } from '@gaweanid/db';

import { getSessionUser } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

import { ApplicantList, type EnrichedApplicant } from './_components/ApplicantList';
import { JobActions } from './_components/JobActions';
import { JobLocationMap } from './_components/JobLocationMap';
import { StatusTimeline } from './_components/StatusTimeline';

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return DATE_FORMATTER.format(parsed);
}

/** Budget range copy: "Rp 100.000 – Rp 300.000", or a single bound, or a fallback. */
function formatBudget(min: number | null, max: number | null): string {
  if (min != null && max != null) {
    return `${formatIDR(min)} – ${formatIDR(max)}`;
  }
  if (min != null) return `Mulai ${formatIDR(min)}`;
  if (max != null) return `Hingga ${formatIDR(max)}`;
  return 'Nego';
}

/** Great-circle distance between two coordinates, in kilometres. */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius (km)
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface AssignedWorkerInfo {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  rating_avg: number;
  rating_count: number;
}

type PendingApplicationRow = {
  id: string;
  worker_id: string;
  message: string | null;
  proposed_rate: number | null;
  created_at: string;
};

/**
 * Job detail page (T20) at the Indonesian route `/pekerjaan/[id]`.
 *
 * Server component: loads the job from the `jobs_with_coords` view, derives the
 * viewer's relationship (owner / assigned worker / role), and — for an owner of
 * a `matching` job — enriches each applicant with rating, distance, and
 * completed-jobs count so the client list renders without a second round-trip.
 * Lives outside the (dashboard) group, so it mounts its own <Toaster>.
 */
export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await getServerSupabase();

  const [{ data: jobRow }, viewer] = await Promise.all([
    supabase.from('jobs_with_coords').select('*').eq('id', id).maybeSingle(),
    getSessionUser(supabase),
  ]);

  if (!jobRow) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-12">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Pekerjaan tidak ditemukan
          </h1>
          <p className="text-sm text-muted-foreground">
            Pekerjaan yang Anda cari tidak tersedia atau sudah dihapus.
          </p>
        </header>
        <Link href="/jobs" className={buttonVariants({ variant: 'outline' })}>
          Kembali ke daftar pekerjaan
        </Link>
      </main>
    );
  }

  const job = jobRow as JobListItem;
  const status: JobStatus = job.status;

  const viewerRole: UserRole = viewer?.role ?? 'CLIENT';
  const isOwner = viewer?.id === job.client_id;
  const isAssignedWorker = !!viewer?.id && viewer.id === job.assigned_worker_id;

  // ── Worker "already applied?" check (open jobs only) ───────────────
  let alreadyApplied = false;
  let appliedAt: string | null = null;
  if (viewer && viewerRole === 'WORKER' && !isOwner && status === 'open') {
    const { data: existingApp } = await supabase
      .from('job_applications')
      .select('status, created_at')
      .eq('job_id', id)
      .eq('worker_id', viewer.id)
      .maybeSingle();
    if (existingApp) {
      alreadyApplied = true;
      appliedAt = existingApp.created_at;
    }
  }

  // ── Assigned worker info card (assigned / in_progress) ─────────────
  let assignedWorker: AssignedWorkerInfo | null = null;
  if (job.assigned_worker_id && (status === 'assigned' || status === 'in_progress' || status === 'completed' || status === 'reviewed')) {
    const [{ data: workerProfile }, { data: workerStats }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .eq('id', job.assigned_worker_id)
        .maybeSingle<Pick<Profile, 'id' | 'full_name' | 'avatar_url'>>(),
      supabase
        .from('worker_profiles')
        .select('user_id, rating_avg, rating_count')
        .eq('user_id', job.assigned_worker_id)
        .maybeSingle<Pick<WorkerProfile, 'user_id' | 'rating_avg' | 'rating_count'>>(),
    ]);

    if (workerProfile) {
      assignedWorker = {
        user_id: workerProfile.id,
        full_name: workerProfile.full_name,
        avatar_url: workerProfile.avatar_url,
        rating_avg: workerStats?.rating_avg ?? 0,
        rating_count: workerStats?.rating_count ?? 0,
      };
    }
  }

  // ── Applicant enrichment (owner viewing a matching job) ────────────
  let enrichedApplicants: EnrichedApplicant[] = [];
  if (isOwner && status === 'matching') {
    const { data: applicationRows } = await supabase
      .from('job_applications')
      .select('id, worker_id, message, proposed_rate, created_at')
      .eq('job_id', id)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .returns<PendingApplicationRow[]>();

    const applications = applicationRows ?? [];
    const workerIds = applications.map((a) => a.worker_id);

    if (workerIds.length > 0) {
      const [{ data: profileRows }, { data: workerProfileRows }] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .in('id', workerIds)
          .returns<Pick<Profile, 'id' | 'full_name' | 'avatar_url'>[]>(),
        supabase
          .from('worker_profiles')
          .select('user_id, rating_avg, rating_count, hourly_rate')
          .in('user_id', workerIds)
          .returns<
            Pick<WorkerProfile, 'user_id' | 'rating_avg' | 'rating_count' | 'hourly_rate'>[]
          >(),
      ]);

      const profileMap = new Map((profileRows ?? []).map((p) => [p.id, p]));
      const statsMap = new Map((workerProfileRows ?? []).map((w) => [w.user_id, w]));

      // Distance (via get_worker_public lat/lng) + completed-jobs count per
      // applicant. Small N — fan these out in parallel.
      const [distances, completedCounts] = await Promise.all([
        Promise.all(
          workerIds.map(async (workerId) => {
            const { data: pub } = await supabase.rpc('get_worker_public', {
              p_user_id: workerId,
            });
            const row = pub?.[0];
            if (row?.lat != null && row?.lng != null) {
              return [workerId, haversineKm(job.lat, job.lng, row.lat, row.lng)] as const;
            }
            return [workerId, null] as const;
          })
        ),
        Promise.all(
          workerIds.map(async (workerId) => {
            const { count } = await supabase
              .from('jobs')
              .select('id', { count: 'exact', head: true })
              .eq('assigned_worker_id', workerId)
              .in('status', ['completed', 'reviewed']);
            return [workerId, count ?? 0] as const;
          })
        ),
      ]);

      const distanceMap = new Map(distances);
      const completedMap = new Map(completedCounts);

      enrichedApplicants = applications.map((app) => {
        const profile = profileMap.get(app.worker_id);
        const stats = statsMap.get(app.worker_id);
        return {
          id: app.id,
          worker_id: app.worker_id,
          full_name: profile?.full_name ?? 'Pekerja GaweanID',
          avatar_url: profile?.avatar_url ?? null,
          message: app.message,
          proposed_rate: app.proposed_rate,
          created_at: app.created_at,
          rating_avg: stats?.rating_avg ?? 0,
          rating_count: stats?.rating_count ?? 0,
          distance_km: distanceMap.get(app.worker_id) ?? null,
          completed_jobs: completedMap.get(app.worker_id) ?? 0,
          hourly_rate: stats?.hourly_rate ?? null,
        } satisfies EnrichedApplicant;
      });
    }
  }

  const showApplicantList = isOwner && status === 'matching';

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <Toaster position="top-center" richColors closeButton />

      <div className="space-y-3">
        <Link
          href="/jobs"
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Kembali ke daftar pekerjaan
        </Link>

        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {job.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={status} />
              {job.category_name ? <CategoryBadge category={job.category_name} /> : null}
              <UrgencyBadge urgency={job.urgency} />
            </div>
          </div>
        </header>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Deskripsi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {job.description}
              </p>

              <dl className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Anggaran
                  </dt>
                  <dd className="text-sm text-foreground">
                    {formatBudget(job.budget_min, job.budget_max)}
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Dibuat
                  </dt>
                  <dd className="text-sm text-foreground">{formatDate(job.created_at)}</dd>
                </div>
                {job.address_text ? (
                  <div className="space-y-1 sm:col-span-2">
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Lokasi
                    </dt>
                    <dd className="text-sm text-foreground">{job.address_text}</dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lokasi</CardTitle>
            </CardHeader>
            <CardContent>
              <JobLocationMap lat={job.lat} lng={job.lng} />
              <p className="mt-2 text-xs text-muted-foreground">
                Radius layanan 5 km dari titik pekerjaan.
              </p>
            </CardContent>
          </Card>

          {showApplicantList ? (
            <ApplicantList jobId={job.id} applicants={enrichedApplicants} />
          ) : null}
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tindakan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <JobActions
                jobId={job.id}
                status={status}
                viewerRole={viewerRole}
                isOwner={isOwner}
                isAssignedWorker={isAssignedWorker}
                alreadyApplied={alreadyApplied}
                appliedAt={appliedAt}
              />
              {!isOwner && !isAssignedWorker && status !== 'open' ? (
                <p className="text-sm text-muted-foreground">
                  Pekerjaan ini tidak lagi menerima lamaran.
                </p>
              ) : null}
            </CardContent>
          </Card>

          {assignedWorker ? (
            <Card data-testid="worker-info-card">
              <CardHeader>
                <CardTitle>Pekerja Ditugaskan</CardTitle>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/workers/${assignedWorker.user_id}`}
                  className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/50"
                >
                  <Avatar
                    src={assignedWorker.avatar_url}
                    name={assignedWorker.full_name}
                    size={48}
                    className="shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {assignedWorker.full_name}
                    </p>
                    <div className="flex items-center gap-1">
                      <RatingStars rating={assignedWorker.rating_avg} size={14} />
                      <span className="text-xs text-muted-foreground">
                        ({assignedWorker.rating_count})
                      </span>
                    </div>
                  </div>
                </Link>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Riwayat Status</CardTitle>
            </CardHeader>
            <CardContent>
              <StatusTimeline jobId={job.id} currentStatus={status} />
            </CardContent>
          </Card>

          {job.client_name ? (
            <Card>
              <CardHeader>
                <CardTitle>Pemberi Kerja</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Avatar
                    src={job.client_avatar_url}
                    name={job.client_name}
                    size={40}
                    className="shrink-0"
                  />
                  <p className="text-sm font-medium text-foreground">{job.client_name}</p>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
