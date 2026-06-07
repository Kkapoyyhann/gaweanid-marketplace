'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button, Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';
import type { DisputeStatus, DisputeReason } from '@gaweanid/types';

interface DisputeDetail {
  id: string;
  job_id: string;
  transaction_id: string | null;
  filed_by: string;
  filed_against: string;
  filed_by_name?: string | null;
  filed_against_name?: string | null;
  reason: DisputeReason;
  description: string;
  evidence_urls: string[];
  evidence_signed_urls?: string[];
  status: DisputeStatus;
  resolution: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_LABEL: Record<DisputeStatus, string> = {
  open: 'Terbuka',
  under_review: 'Dalam Review',
  resolved_refund: 'Diselesaikan - Refund',
  resolved_partial: 'Diselesaikan - Parsial',
  resolved_rejected: 'Ditolak',
  closed: 'Ditutup',
};

const STATUS_CLASS: Record<DisputeStatus, string> = {
  open: 'bg-yellow-100 text-yellow-800',
  under_review: 'bg-blue-100 text-blue-800',
  resolved_refund: 'bg-green-100 text-green-800',
  resolved_partial: 'bg-orange-100 text-orange-800',
  resolved_rejected: 'bg-red-100 text-red-800',
  closed: 'bg-gray-100 text-gray-600',
};

const REASON_LABEL: Record<DisputeReason, string> = {
  service_not_matching: 'Layanan Tidak Sesuai',
  worker_no_show: 'Pekerja Tidak Hadir',
  property_damage: 'Kerusakan Properti',
  payment_issue: 'Masalah Pembayaran',
  other: 'Lainnya',
};

type ResolutionType = 'refund' | 'partial' | 'rejected';

export default function DisputeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [dispute, setDispute] = useState<DisputeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<string | null>(null);

  // Action state
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  // Admin notes
  const [adminNotes, setAdminNotes] = useState('');

  // Resolution form
  const [resolutionType, setResolutionType] = useState<ResolutionType>('refund');
  const [resolutionText, setResolutionText] = useState('');
  const [refundAmount, setRefundAmount] = useState('');

  function loadDispute() {
    fetch(`/api/disputes/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        setDispute(json);
        setAdminNotes(json?.admin_notes ?? '');
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadDispute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function startReview() {
    if (!dispute) return;
    setSubmitting(true);
    setActionError('');
    try {
      const res = await fetch(`/api/disputes/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin_notes: adminNotes || undefined }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message ?? json?.error ?? 'Gagal memulai review');
      }
      loadDispute();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  }

  async function resolveDispute() {
    if (!dispute) return;
    if (!resolutionText.trim()) {
      setActionError('Teks resolusi wajib diisi');
      return;
    }
    if (resolutionType === 'partial' && !refundAmount) {
      setActionError('Jumlah refund parsial wajib diisi');
      return;
    }
    setSubmitting(true);
    setActionError('');
    try {
      const body: Record<string, unknown> = {
        resolution_type: resolutionType,
        resolution: resolutionText,
        admin_notes: adminNotes || undefined,
      };
      if (resolutionType === 'partial') {
        body.refund_amount = parseInt(refundAmount, 10);
      }
      const res = await fetch(`/api/disputes/${id}/resolve`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message ?? json?.error ?? 'Gagal menyelesaikan sengketa');
      }
      loadDispute();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Memuat...</p>;
  if (!dispute)
    return (
      <p className="text-sm text-muted-foreground">
        Sengketa tidak ditemukan atau Anda tidak memiliki akses.
      </p>
    );

  const evidenceUrls = dispute.evidence_signed_urls ?? [];
  const isActionable = dispute.status === 'open' || dispute.status === 'under_review';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/sengketa')}
            className="text-sm text-muted-foreground hover:underline"
          >
            ← Kembali
          </button>
          <h1 className="text-xl font-semibold tracking-tight">
            Sengketa{' '}
            <span className="font-mono text-base text-muted-foreground">
              {dispute.id.slice(0, 8)}…
            </span>
          </h1>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLASS[dispute.status] ?? 'bg-gray-100 text-gray-700'}`}
          >
            {STATUS_LABEL[dispute.status] ?? dispute.status}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Dibuat: {new Date(dispute.created_at).toLocaleDateString('id-ID', { dateStyle: 'long' })}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT: Detail */}
        <div className="space-y-4 lg:col-span-2">
          {/* Info Sengketa */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informasi Sengketa</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div>
                  <p className="text-xs text-muted-foreground">Pelapor</p>
                  <p className="font-medium">{dispute.filed_by_name ?? dispute.filed_by.slice(0, 8)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Terlapor</p>
                  <p className="font-medium">
                    {dispute.filed_against_name ?? dispute.filed_against.slice(0, 8)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Alasan</p>
                  <p className="font-medium">{REASON_LABEL[dispute.reason] ?? dispute.reason}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">ID Pekerjaan</p>
                  <p className="font-mono text-xs text-muted-foreground">{dispute.job_id}</p>
                </div>
                {dispute.transaction_id && (
                  <div>
                    <p className="text-xs text-muted-foreground">ID Transaksi</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {dispute.transaction_id}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Deskripsi</p>
                <p className="mt-1 whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">
                  {dispute.description}
                </p>
              </div>

              {dispute.resolution && (
                <div>
                  <p className="text-xs text-muted-foreground">Resolusi</p>
                  <p className="mt-1 whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">
                    {dispute.resolution}
                  </p>
                  {dispute.resolved_at && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Diselesaikan:{' '}
                      {new Date(dispute.resolved_at).toLocaleDateString('id-ID', {
                        dateStyle: 'long',
                      })}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Evidence Gallery */}
          {evidenceUrls.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Bukti ({evidenceUrls.length} gambar)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {evidenceUrls.map((url, i) => (
                    <button
                      key={i}
                      onClick={() => setLightbox(url)}
                      className="h-24 w-24 overflow-hidden rounded-md border hover:opacity-80"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Bukti ${i + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* RIGHT: Action Panel */}
        <div className="space-y-4">
          {/* Admin Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Catatan Admin (Pribadi)</CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                rows={4}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                disabled={!isActionable}
                placeholder="Catatan internal admin..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground disabled:opacity-60"
              />
            </CardContent>
          </Card>

          {/* Actions */}
          {isActionable && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Tindakan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {dispute.status === 'open' && (
                  <Button
                    className="w-full"
                    onClick={startReview}
                    disabled={submitting}
                    data-testid="btn-start-review"
                  >
                    {submitting ? 'Memproses...' : 'Mulai Review'}
                  </Button>
                )}

                {dispute.status === 'under_review' && (
                  <div className="space-y-4">
                    <p className="text-sm font-medium">Resolusi Sengketa</p>

                    <div className="space-y-2">
                      {(
                        [
                          ['refund', 'Refund Penuh'],
                          ['partial', 'Refund Sebagian'],
                          ['rejected', 'Tolak Laporan'],
                        ] as [ResolutionType, string][]
                      ).map(([value, label]) => (
                        <label
                          key={value}
                          className="flex cursor-pointer items-center gap-2 text-sm"
                        >
                          <input
                            type="radio"
                            name="resolution_type"
                            value={value}
                            checked={resolutionType === value}
                            onChange={() => setResolutionType(value)}
                          />
                          {label}
                        </label>
                      ))}
                    </div>

                    {resolutionType === 'partial' && (
                      <div>
                        <label className="mb-1 block text-xs text-muted-foreground">
                          Jumlah Refund (IDR)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={refundAmount}
                          onChange={(e) => setRefundAmount(e.target.value)}
                          placeholder="contoh: 50000"
                          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">
                        Penjelasan Resolusi *
                      </label>
                      <textarea
                        rows={4}
                        value={resolutionText}
                        onChange={(e) => setResolutionText(e.target.value)}
                        placeholder="Jelaskan keputusan resolusi sengketa ini..."
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                      />
                    </div>

                    <Button
                      className="w-full"
                      onClick={resolveDispute}
                      disabled={submitting}
                      data-testid="btn-resolve"
                    >
                      {submitting ? 'Memproses...' : 'Selesaikan Sengketa'}
                    </Button>
                  </div>
                )}

                {actionError && (
                  <p className="text-xs text-destructive" role="alert">
                    {actionError}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox}
              alt="Bukti sengketa"
              className="max-h-[85vh] max-w-[85vw] rounded-lg object-contain shadow-2xl"
            />
            <button
              onClick={() => setLightbox(null)}
              className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-white hover:bg-black/80"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
