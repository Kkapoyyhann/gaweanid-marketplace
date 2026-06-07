'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Card, CardContent } from '@gaweanid/ui';

type VerificationStatus = 'pending' | 'approved' | 'rejected';

interface VerificationRow {
  id: string;
  worker_id: string;
  worker_name: string;
  full_name_ktp: string;
  status: VerificationStatus;
  submitted_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
}

const TAB_OPTIONS: { value: VerificationStatus | 'all'; label: string }[] = [
  { value: 'pending', label: 'Menunggu Review' },
  { value: 'approved', label: 'Disetujui' },
  { value: 'rejected', label: 'Ditolak' },
  { value: 'all', label: 'Semua' },
];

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

const LIMIT = 20;

export default function VerifikasiPage() {
  const router = useRouter();
  const [rows, setRows] = useState<VerificationRow[]>([]);
  const [tab, setTab] = useState<VerificationStatus | 'all'>('pending');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
    if (tab !== 'all') params.set('status', tab);
    fetch(`/api/verification/queue?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : { data: [], meta: { totalPages: 1 } }))
      .then((json) => {
        setRows(json.data ?? []);
        setTotalPages(json.meta?.totalPages ?? 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, tab]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  function handleTabChange(value: VerificationStatus | 'all') {
    setPage(1);
    setTab(value);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Antrian Verifikasi Identitas</h1>

      {/* Filter Tabs */}
      <div className="flex gap-1 border-b">
        {TAB_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => handleTabChange(opt.value)}
            data-testid={`tab-${opt.value}`}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              tab === opt.value
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Memuat...</p>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Tidak ada data verifikasi
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((row) => (
            <Card
              key={row.id}
              className="cursor-pointer transition-shadow hover:shadow-md"
              onClick={() => router.push(`/verifikasi/${row.id}`)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{row.worker_name || '(tanpa nama)'}</p>
                    <p className="truncate text-xs text-muted-foreground">{row.full_name_ktp}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLASS[row.status] ?? 'bg-gray-100 text-gray-700'}`}
                  >
                    {STATUS_LABEL[row.status] ?? row.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                  <p>
                    Diajukan:{' '}
                    {new Date(row.submitted_at).toLocaleDateString('id-ID', {
                      dateStyle: 'medium',
                    })}
                  </p>
                  {row.reviewed_at && (
                    <p>
                      Ditinjau:{' '}
                      {new Date(row.reviewed_at).toLocaleDateString('id-ID', {
                        dateStyle: 'medium',
                      })}
                    </p>
                  )}
                  {row.status === 'rejected' && row.rejection_reason && (
                    <p className="truncate text-red-600">Alasan: {row.rejection_reason}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="rounded-md border border-input px-3 py-1 disabled:opacity-50"
        >
          Sebelumnya
        </button>
        <span className="text-muted-foreground">
          Halaman {page} dari {totalPages}
        </span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages}
          className="rounded-md border border-input px-3 py-1 disabled:opacity-50"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}
