import { notFound } from 'next/navigation';

import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PriceDisplay,
  StatusBadge,
  type JobStatusValue,
} from '@gaweanid/ui';
import type { JobListItem } from '@gaweanid/types';

import { getProfile } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { ApplicantList } from './_components/applicant-list';
import { EscrowBanner } from './_components/escrow-banner';
import { JobActions, type Viewer } from './_components/job-actions';
import { ReviewForm } from './_components/review-form';
import { StatusTimeline } from './_components/status-timeline';
import { Toaster } from './_components/toast';

interface PageProps {
  params: Promise<{ id: string }>;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const URGENCY_LABEL: Record<string, string> = {
  low: 'Fleksibel',
  normal: 'Normal',
  urgent: 'Segera',
};

export default async function JobDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await getServerSupabase();

  const { data: job } = await supabase
    .from('jobs_with_coords')
    .select('*')
    .eq('id', id)
    .maybeSingle<JobListItem>();

  if (!job) {
    notFound();
  }

  const profile = await getProfile();
  const role = profile?.role ?? 'CLIENT';
  const userId = profile?.id ?? null;

  // Determine viewer relationship to the job.
  let viewer: Viewer = 'OTHER';
  if (userId && job.client_id === userId) {
    viewer = 'CLIENT_OWNER';
  } else if (userId && job.assigned_worker_id === userId) {
    viewer = 'ASSIGNED_WORKER';
  } else if (role === 'WORKER') {
    viewer = 'WORKER';
  }

  // Has this worker already applied? (only relevant for WORKER viewers)
  let alreadyApplied = false;
  if (viewer === 'WORKER' && userId) {
    const { data: existing } = await supabase
      .from('job_applications')
      .select('id')
      .eq('job_id', id)
      .eq('worker_id', userId)
      .maybeSingle();
    alreadyApplied = !!existing;
  }

  // Has the current user already reviewed this job?
  let alreadyReviewed = false;
  if (userId && (viewer === 'CLIENT_OWNER' || viewer === 'ASSIGNED_WORKER') && job.status === 'completed') {
    const { data: review } = await supabase
      .from('reviews')
      .select('id')
      .eq('job_id', id)
      .eq('reviewer_id', userId)
      .maybeSingle();
    alreadyReviewed = !!review;
  }

  // Fetch the escrow transaction for this job (used for the release banner).
  let escrowTransaction: {
    id: string;
    amount: number;
    status: string;
  } | null = null;
  if (viewer === 'CLIENT_OWNER' && job.status === 'completed') {
    const { data: tx } = await supabase
      .from('transactions')
      .select('id, amount, status')
      .eq('job_id', id)
      .maybeSingle<{ id: string; amount: number; status: string }>();
    if (tx && tx.status === 'held_in_escrow') {
      escrowTransaction = tx;
    }
  }

  // Resolve the assigned worker's name for display in the escrow banner.
  let assignedWorkerName = 'Pekerja';
  if (escrowTransaction && job.assigned_worker_id) {
    const { data: wp } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', job.assigned_worker_id)
      .maybeSingle<{ full_name: string | null }>();
    if (wp?.full_name) assignedWorkerName = wp.full_name;
  }

  const status = job.status as JobStatusValue;

  return (
    <div className="space-y-6">
      <Toaster />

      {/* Escrow release banner — shown when job completed and funds held */}
      {escrowTransaction ? (
        <EscrowBanner
          transactionId={escrowTransaction.id}
          amount={escrowTransaction.amount}
          workerName={assignedWorkerName}
          jobId={id}
        />
      ) : null}

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={status} />
            {job.category_name ? <Badge variant="secondary">{job.category_name}</Badge> : null}
            <Badge variant="outline">{URGENCY_LABEL[job.urgency] ?? job.urgency}</Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Deskripsi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="whitespace-pre-line text-sm text-foreground">{job.description}</p>

              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Anggaran</dt>
                  <dd className="font-medium">
                    {job.budget_min != null && job.budget_max != null ? (
                      <span>
                        <PriceDisplay amount={job.budget_min} /> –{' '}
                        <PriceDisplay amount={job.budget_max} />
                      </span>
                    ) : (
                      'Tidak ditentukan'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Dibuat</dt>
                  <dd className="font-medium">{formatDate(job.created_at)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Lokasi</dt>
                  <dd className="font-medium">
                    {job.address_text ?? 'Lokasi pin'}{' '}
                    <a
                      className="text-primary hover:underline"
                      href={`https://www.openstreetmap.org/?mlat=${job.lat}&mlon=${job.lng}#map=16/${job.lat}/${job.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      (lihat peta)
                    </a>
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Action buttons */}
          <Card>
            <CardContent className="p-6">
              <JobActions
                jobId={id}
                status={job.status}
                viewer={viewer}
                alreadyApplied={alreadyApplied}
                alreadyReviewed={alreadyReviewed}
              />
              {viewer === 'OTHER' && status === 'open' ? (
                <p className="text-sm text-muted-foreground">
                  Masuk sebagai pekerja untuk melamar pekerjaan ini.
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Review form — client owner & assigned worker, after completion */}
          {(viewer === 'CLIENT_OWNER' || viewer === 'ASSIGNED_WORKER') && status === 'completed' ? (
            alreadyReviewed ? (
              <Card>
                <CardHeader>
                  <CardTitle>Ulasan Terkirim</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Anda sudah memberikan ulasan untuk pekerjaan ini. Status akan berubah menjadi &quot;Diulas&quot; setelah {viewer === 'CLIENT_OWNER' ? 'pekerja' : 'klien'} juga memberikan ulasannya.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <ReviewForm jobId={id} categoryName={job.category_name} />
            )
          ) : null}

          {/* Applicant list — client owner, while matching */}
          {viewer === 'CLIENT_OWNER' && (status === 'matching' || status === 'open') ? (
            <Card>
              <CardHeader>
                <CardTitle>Pelamar</CardTitle>
              </CardHeader>
              <CardContent>
                <ApplicantList jobId={id} />
              </CardContent>
            </Card>
          ) : null}

          {/* Assigned worker info — client owner, assigned onward */}
          {viewer === 'CLIENT_OWNER' &&
          job.assigned_worker_id &&
          ['assigned', 'in_progress'].includes(status) ? (
            <Card data-testid="worker-info-card">
              <CardHeader>
                <CardTitle>Pekerja Ditugaskan</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-3">
                <Avatar name="Pekerja" />
                <p className="text-sm text-muted-foreground">
                  Pekerja telah ditugaskan untuk pekerjaan ini.
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Sidebar: status timeline */}
        <div>
          <Card>
            <CardContent className="p-6">
              <StatusTimeline jobId={id} currentStatus={job.status} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
