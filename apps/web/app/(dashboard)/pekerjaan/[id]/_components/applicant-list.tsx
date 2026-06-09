'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Avatar, Button, Card, CardContent, RatingSummary, PriceDisplay } from '@gaweanid/ui';

import { ConfirmModal } from './confirm-modal';
import { showToast } from './toast';

interface Applicant {
  id: string;
  worker_id: string;
  status: string;
  proposed_rate: number | null;
  distance_m: number | null;
  worker: { id: string; full_name: string; avatar_url: string | null } | null;
  worker_profile?: { rating_avg: number; rating_count: number };
}

type Pending = { kind: 'accept' | 'reject'; app: Applicant } | null;

export function ApplicantList({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Pending>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/jobs/${jobId}/applications`)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json) => active && setApplicants(json.data ?? []))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [jobId]);

  async function handleConfirm() {
    if (!pending) return;
    setSubmitting(true);
    const status = pending.kind === 'accept' ? 'accepted' : 'rejected';
    try {
      const res = await fetch(`/api/jobs/${jobId}/applications/${pending.app.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Gagal memproses lamaran');
      }
      if (pending.kind === 'accept') {
        showToast('Pekerja diterima', 'success');
        router.refresh();
      } else {
        showToast('Pelamar ditolak', 'success');
        setApplicants((prev) => prev.filter((a) => a.id !== pending.app.id));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Terjadi kesalahan', 'error');
    } finally {
      setSubmitting(false);
      setPending(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Memuat pelamar...</p>;
  }

  if (applicants.length === 0) {
    return (
      <p className="text-sm text-muted-foreground" data-testid="applicant-empty">
        Belum ada pelamar untuk pekerjaan ini.
      </p>
    );
  }

  return (
    <div className="space-y-3" data-testid="applicant-list">
      {applicants.map((app) => (
        <Card key={app.id} data-testid="applicant-card">
          <CardContent className="flex items-center gap-4 p-4">
            <Avatar name={app.worker?.full_name ?? 'Pekerja'} src={app.worker?.avatar_url} />
            <div className="flex-1">
              <p className="font-medium">{app.worker?.full_name ?? 'Pekerja'}</p>
              <RatingSummary 
                ratingAvg={app.worker_profile?.rating_avg ?? 0} 
                ratingCount={app.worker_profile?.rating_count ?? 0} 
                className="mt-1"
              />
              <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted-foreground">
                {app.distance_m != null ? (
                  <span>
                    {(app.distance_m / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km
                  </span>
                ) : null}
                {app.proposed_rate != null ? (
                  <PriceDisplay amount={app.proposed_rate} suffix="/jam" className="text-xs" />
                ) : null}
              </div>
            </div>
            {app.status === 'pending' ? (
              <div className="flex gap-2">
                <Button size="sm" data-testid="btn-terima" onClick={() => setPending({ kind: 'accept', app })}>
                  Terima
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="btn-tolak"
                  onClick={() => setPending({ kind: 'reject', app })}
                >
                  Tolak
                </Button>
              </div>
            ) : (
              <span className="text-xs capitalize text-muted-foreground">{app.status}</span>
            )}
          </CardContent>
        </Card>
      ))}

      <ConfirmModal
        open={pending !== null}
        loading={submitting}
        title={
          pending?.kind === 'accept'
            ? `Terima ${pending?.app.worker?.full_name ?? 'pekerja'} untuk pekerjaan ini?`
            : 'Tolak pelamar ini?'
        }
        confirmLabel={pending?.kind === 'accept' ? 'Terima' : 'Tolak'}
        onConfirm={handleConfirm}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
