'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button, Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';

type VerificationStatus = 'pending' | 'approved' | 'rejected';

interface VerificationDetail {
  id: string;
  worker_id: string;
  worker_name: string;
  ktp_number_masked: string;
  full_name_ktp: string;
  status: VerificationStatus;
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  signed_ktp_url: string | null;
  signed_selfie_url: string | null;
}

const STATUS_LABEL: Record<VerificationStatus, string> = {
  pending: 'Menunggu Review',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

const STATUS_CLASS: Record<VerificationStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function VerifikasiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [detail, setDetail] = useState<VerificationDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Action state
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Reject modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  // Image lightbox
  const [lightbox, setLightbox] = useState<string | null>(null);

  function loadDetail() {
    fetch(`/api/verification/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setDetail(json))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleApprove() {
    setSubmitting(true);
    setActionError('');
    setActionSuccess('');
    try {
      const res = await fetch(`/api/verification/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'approved' }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message ?? json?.error ?? 'Gagal menyetujui verifikasi');
      }
      setActionSuccess('Verifikasi berhasil disetujui');
      loadDetail();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReject() {
    if (!rejectionReason.trim() || rejectionReason.trim().length < 5) {
      setActionError('Alasan penolakan minimal 5 karakter');
      return;
    }
    setSubmitting(true);
    setActionError('');
    setActionSuccess('');
    try {
      const res = await fetch(`/api/verification/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'rejected', rejection_reason: rejectionReason }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message ?? json?.error ?? 'Gagal menolak verifikasi');
      }
      setActionSuccess('Verifikasi berhasil ditolak');
      setRejectModalOpen(false);
      setRejectionReason('');
      loadDetail();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Memuat...</p>;
  if (!detail)
    return (
      <p className="text-sm text-muted-foreground">
        Data verifikasi tidak ditemukan atau Anda tidak memiliki akses.
      </p>
    );

  const isPending = detail.status === 'pending';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/verifikasi')}
            className="text-sm text-muted-foreground hover:underline"
          >
            ← Kembali
          </button>
          <h1 className="text-xl font-semibold tracking-tight">Detail Verifikasi</h1>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLASS[detail.status] ?? 'bg-gray-100'}`}
          >
            {STATUS_LABEL[detail.status] ?? detail.status}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Diajukan:{' '}
          {new Date(detail.submitted_at).toLocaleDateString('id-ID', { dateStyle: 'long' })}
        </p>
      </div>

      {/* Image Viewer — Side by Side */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dokumen Identitas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* KTP */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Foto KTP</p>
              {detail.signed_ktp_url ? (
                <button
                  onClick={() => setLightbox(detail.signed_ktp_url!)}
                  className="block w-full overflow-hidden rounded-md border hover:opacity-80"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={detail.signed_ktp_url}
                    alt="Foto KTP"
                    className="w-full object-contain"
                    style={{ maxHeight: '280px' }}
                  />
                </button>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-md border bg-muted text-sm text-muted-foreground">
                  Gambar tidak tersedia
                </div>
              )}
            </div>

            {/* Selfie */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Foto Selfie dengan KTP</p>
              {detail.signed_selfie_url ? (
                <button
                  onClick={() => setLightbox(detail.signed_selfie_url!)}
                  className="block w-full overflow-hidden rounded-md border hover:opacity-80"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={detail.signed_selfie_url}
                    alt="Foto Selfie"
                    className="w-full object-contain"
                    style={{ maxHeight: '280px' }}
                  />
                </button>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-md border bg-muted text-sm text-muted-foreground">
                  Gambar tidak tersedia
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT: Worker Info */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informasi Pekerja</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Nama Pekerja (Profil)</p>
                <p className="font-medium">{detail.worker_name || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Nama di KTP</p>
                <p className="font-medium">{detail.full_name_ktp || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Nomor KTP (disamarkan)</p>
                <p className="font-mono font-medium tracking-wider">
                  {detail.ktp_number_masked || '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">ID Pekerja</p>
                <p className="font-mono text-xs text-muted-foreground">{detail.worker_id}</p>
              </div>
              {detail.reviewed_at && (
                <div>
                  <p className="text-xs text-muted-foreground">Ditinjau Pada</p>
                  <p className="font-medium">
                    {new Date(detail.reviewed_at).toLocaleDateString('id-ID', {
                      dateStyle: 'long',
                    })}
                  </p>
                </div>
              )}
              {detail.status === 'rejected' && detail.rejection_reason && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Alasan Penolakan</p>
                  <p className="mt-1 rounded-md bg-red-50 p-2 text-sm text-red-700">
                    {detail.rejection_reason}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: Action Panel */}
        {isPending && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Keputusan Verifikasi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {actionSuccess && (
                  <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
                    {actionSuccess}
                  </p>
                )}
                {actionError && (
                  <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                    {actionError}
                  </p>
                )}
                <Button
                  className="w-full bg-green-600 hover:bg-green-700"
                  onClick={handleApprove}
                  disabled={submitting}
                  data-testid="btn-approve"
                >
                  {submitting ? 'Memproses...' : '✓ Setujui'}
                </Button>
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => {
                    setActionError('');
                    setRejectModalOpen(true);
                  }}
                  disabled={submitting}
                  data-testid="btn-reject"
                >
                  ✕ Tolak
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-background shadow-xl">
            <div className="border-b px-6 py-4">
              <h2 className="text-lg font-semibold">Tolak Verifikasi</h2>
            </div>
            <div className="space-y-4 px-6 py-4">
              <p className="text-sm text-muted-foreground">
                Berikan alasan penolakan yang jelas untuk membantu pekerja melakukan pengajuan
                ulang.
              </p>
              <div>
                <label className="mb-1 block text-sm font-medium">Alasan Penolakan *</label>
                <textarea
                  rows={4}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="contoh: Foto KTP buram, silakan kirim ulang dengan foto yang lebih jelas..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                  autoFocus
                />
              </div>
              {actionError && (
                <p className="text-xs text-red-600" role="alert">
                  {actionError}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-3 border-t px-6 py-4">
              <button
                onClick={() => {
                  setRejectModalOpen(false);
                  setRejectionReason('');
                  setActionError('');
                }}
                disabled={submitting}
                className="rounded-md border border-input px-4 py-2 text-sm disabled:opacity-50"
              >
                Batal
              </button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={submitting}
                data-testid="btn-confirm-reject"
              >
                {submitting ? 'Memproses...' : 'Konfirmasi Tolak'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-[90vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox}
              alt="Dokumen verifikasi"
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
