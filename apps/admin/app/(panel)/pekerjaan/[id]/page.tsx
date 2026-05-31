'use client';

import { use, useEffect, useState } from 'react';

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatusBadge,
  type JobStatusValue,
} from '@gaweanid/ui';

interface StatusLogEntry {
  id: string;
  from_status: string | null;
  to_status: string;
  actor_role: string | null;
  note: string | null;
  created_at: string;
}

interface JobDetail {
  job: {
    id: string;
    title: string;
    description: string;
    status: JobStatusValue;
    client_name: string | null;
    category_name: string | null;
    created_at: string;
  };
  applicants: { id: string; worker: { full_name: string } | null; status: string }[];
  status_log: StatusLogEntry[];
  reviews: { id: string; rating: number; comment: string | null }[];
}

const TERMINAL = ['completed', 'reviewed', 'cancelled'];

export default function AdminJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function load() {
    fetch(`/api/admin/jobs/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setDetail(json))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(load, [id]);

  async function forceCancel() {
    if (reason.trim().length < 3) {
      setError('Alasan minimal 3 karakter');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'force_cancel', reason }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Gagal membatalkan');
      }
      setConfirmOpen(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Memuat...</p>;
  if (!detail) return <p className="text-sm text-muted-foreground">Pekerjaan tidak ditemukan</p>;

  const { job, applicants, status_log, reviews } = detail;
  const canCancel = !TERMINAL.includes(job.status);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
          <div className="flex items-center gap-2">
            <StatusBadge status={job.status} />
            {job.category_name ? <Badge variant="secondary">{job.category_name}</Badge> : null}
          </div>
        </div>
        {canCancel ? (
          <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
            Batalkan Paksa
          </Button>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Detail</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="whitespace-pre-line">{job.description}</p>
              <p className="text-muted-foreground">Klien: {job.client_name ?? '-'}</p>
              <p className="text-muted-foreground">
                Dibuat: {new Date(job.created_at).toLocaleDateString('id-ID')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pelamar ({applicants.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {applicants.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada pelamar</p>
              ) : (
                applicants.map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-sm">
                    <span>{a.worker?.full_name ?? 'Pekerja'}</span>
                    <span className="capitalize text-muted-foreground">{a.status}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {reviews.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Ulasan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {reviews.map((r) => (
                  <div key={r.id}>
                    <span className="font-medium">{r.rating}/5</span>
                    {r.comment ? <span className="ml-2 text-muted-foreground">{r.comment}</span> : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Status</CardTitle>
            </CardHeader>
            <CardContent>
              {status_log.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada riwayat</p>
              ) : (
                <ol className="space-y-3 text-sm">
                  {status_log.map((s) => (
                    <li key={s.id}>
                      <span className="font-medium">{s.to_status}</span>
                      {s.actor_role ? (
                        <span className="ml-1 text-xs text-muted-foreground">({s.actor_role})</span>
                      ) : null}
                      <p className="text-xs text-muted-foreground">
                        {new Date(s.created_at).toLocaleString('id-ID')}
                      </p>
                      {s.note ? <p className="text-xs text-muted-foreground">{s.note}</p> : null}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {confirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          data-testid="confirm-modal"
        >
          <div className="w-full max-w-sm rounded-lg bg-card p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Batalkan paksa pekerjaan ini?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Tindakan ini akan membatalkan pekerjaan terlepas dari statusnya.
            </p>
            <label className="mb-1 mt-4 block text-sm font-medium">Alasan pembatalan</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Mis. melanggar ketentuan"
            />
            {error ? <p className="mt-1 text-sm text-destructive">{error}</p> : null}
            <div className="mt-4 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={submitting}>
                Batal
              </Button>
              <Button variant="destructive" onClick={forceCancel} disabled={submitting}>
                {submitting ? 'Memproses...' : 'Batalkan Paksa'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
