'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import {
  Avatar,
  Button,
  Card,
  CardContent,
  DistanceBadge,
  PriceDisplay,
  RatingStars,
} from '@gaweanid/ui';

import { ConfirmModal } from './ConfirmModal';

/** An applicant enriched server-side with rating, distance, and history. */
export interface EnrichedApplicant {
  /** job_applications.id */
  id: string;
  worker_id: string;
  full_name: string;
  avatar_url: string | null;
  message: string | null;
  proposed_rate: number | null;
  created_at: string;
  rating_avg: number;
  rating_count: number;
  /** Distance from the job location, in kilometres (null when unknown). */
  distance_km: number | null;
  completed_jobs: number;
  hourly_rate: number | null;
}

export interface ApplicantListProps {
  jobId: string;
  applicants: EnrichedApplicant[];
}

type PendingAction = { type: 'accept' | 'reject'; applicant: EnrichedApplicant } | null;

/**
 * Applicant list shown to the job owner while the job is `matching`. Each card
 * surfaces the worker's name, photo, rating, distance, completed-jobs count,
 * and rate, plus Terima/Tolak actions. Accepting opens a confirmation modal,
 * then calls the accept-application endpoint (which assigns the worker and
 * rejects the rest atomically). Rejecting hides the card optimistically.
 */
export function ApplicantList({ jobId, applicants }: ApplicantListProps) {
  const router = useRouter();
  const [rejectedIds, setRejectedIds] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<PendingAction>(null);
  const [submitting, setSubmitting] = useState(false);

  const visible = applicants.filter((a) => !rejectedIds.has(a.id));

  async function handleConfirm() {
    if (!pending) return;
    const { type, applicant } = pending;
    setSubmitting(true);

    try {
      const res = await fetch(`/api/jobs/${jobId}/applications/${applicant.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: type === 'accept' ? 'accepted' : 'rejected' }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? 'Terjadi kesalahan');
      }

      if (type === 'accept') {
        toast.success(`${applicant.full_name} diterima untuk pekerjaan ini`);
        setPending(null);
        router.refresh();
      } else {
        // Optimistically drop the rejected card.
        setRejectedIds((prev) => new Set(prev).add(applicant.id));
        toast.success(`Lamaran ${applicant.full_name} ditolak`);
        setPending(null);
        router.refresh();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-3" data-testid="applicant-list">
      <h2 className="text-lg font-semibold tracking-tight text-foreground">
        Pelamar ({visible.length})
      </h2>

      {visible.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Belum ada pelamar untuk pekerjaan ini.
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {visible.map((applicant) => (
            <li key={applicant.id} data-testid="applicant-card">
              <Card>
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
                  <Avatar
                    src={applicant.avatar_url}
                    name={applicant.full_name}
                    size={56}
                    className="shrink-0"
                  />

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-sm font-medium text-foreground">
                        {applicant.full_name}
                      </p>
                      <div className="flex items-center gap-1">
                        <RatingStars rating={applicant.rating_avg} size={14} />
                        <span className="text-xs text-muted-foreground">
                          ({applicant.rating_count})
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {applicant.distance_km != null ? (
                        <DistanceBadge km={applicant.distance_km} />
                      ) : null}
                      <span>{applicant.completed_jobs} pekerjaan selesai</span>
                    </div>

                    {applicant.proposed_rate != null || applicant.hourly_rate != null ? (
                      <div className="text-sm">
                        <span className="text-muted-foreground">Tarif: </span>
                        <PriceDisplay
                          amount={applicant.proposed_rate ?? applicant.hourly_rate ?? 0}
                          suffix={applicant.proposed_rate == null ? '/jam' : undefined}
                        />
                      </div>
                    ) : null}

                    {applicant.message ? (
                      <p className="text-sm leading-relaxed text-foreground">
                        {applicant.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 gap-2 sm:flex-col">
                    <Button
                      variant="accent"
                      size="sm"
                      data-testid="btn-terima"
                      onClick={() => setPending({ type: 'accept', applicant })}
                    >
                      Terima
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      data-testid="btn-tolak"
                      onClick={() => setPending({ type: 'reject', applicant })}
                    >
                      Tolak
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setPending(null);
        }}
        title={
          pending?.type === 'accept'
            ? 'Terima pelamar'
            : 'Tolak pelamar'
        }
        description={
          pending?.type === 'accept'
            ? `Terima ${pending.applicant.full_name} untuk pekerjaan ini?`
            : pending
              ? `Tolak lamaran ${pending.applicant.full_name}?`
              : undefined
        }
        confirmLabel={pending?.type === 'accept' ? 'Terima' : 'Tolak'}
        confirmVariant={pending?.type === 'accept' ? 'accent' : 'destructive'}
        loading={submitting}
        onConfirm={handleConfirm}
      />
    </section>
  );
}

export default ApplicantList;
