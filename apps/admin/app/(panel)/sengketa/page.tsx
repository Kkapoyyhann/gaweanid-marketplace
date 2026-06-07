'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Card, CardContent, Input } from '@gaweanid/ui';
import type { DisputeStatus, DisputeReason } from '@gaweanid/types';

interface DisputeRow {
  id: string;
  filed_by: string;
  filed_against: string;
  filed_by_name: string | null;
  filed_against_name: string | null;
  job_title: string | null;
  reason: DisputeReason;
  status: DisputeStatus;
  created_at: string;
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

const LIMIT = 20;

export default function DisputesPage() {
  const router = useRouter();
  const [rows, setRows] = useState<DisputeRow[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const currentPage = Math.floor(offset / LIMIT) + 1;

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
    if (statusFilter) params.set('status', statusFilter);
    fetch(`/api/disputes?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json) => {
        const data: DisputeRow[] = json.data ?? [];
        setRows(data);
        setHasMore(data.length === LIMIT);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [offset, statusFilter]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  // Client-side search filter applied on top of fetched rows
  const filtered = search.trim()
    ? rows.filter((r) => {
        const q = search.toLowerCase();
        return (
          (r.job_title ?? '').toLowerCase().includes(q) ||
          (r.filed_by_name ?? '').toLowerCase().includes(q) ||
          (r.filed_against_name ?? '').toLowerCase().includes(q)
        );
      })
    : rows;

  function handleStatusChange(value: string) {
    setOffset(0);
    setStatusFilter(value);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Daftar Sengketa</h1>

      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Cari judul pekerjaan atau nama..."
          aria-label="Cari sengketa"
          data-testid="search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <select
          aria-label="Filter status"
          data-testid="filter-status"
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Semua Status</option>
          <option value="open">Terbuka</option>
          <option value="under_review">Dalam Review</option>
          <option value="resolved_refund">Diselesaikan - Refund</option>
          <option value="resolved_partial">Diselesaikan - Parsial</option>
          <option value="resolved_rejected">Ditolak</option>
          <option value="closed">Ditutup</option>
        </select>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">ID</th>
                <th className="p-3 font-medium">Pelapor</th>
                <th className="p-3 font-medium">Terlapor</th>
                <th className="p-3 font-medium">Pekerjaan</th>
                <th className="p-3 font-medium">Alasan</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-muted-foreground">
                    Memuat...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-muted-foreground">
                    Tidak ada sengketa
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer border-b last:border-0 hover:bg-muted/50"
                    onClick={() => router.push(`/sengketa/${row.id}`)}
                  >
                    <td className="p-3 font-mono text-xs text-muted-foreground">
                      {row.id.slice(0, 8)}…
                    </td>
                    <td className="p-3">{row.filed_by_name ?? row.filed_by.slice(0, 8)}</td>
                    <td className="p-3">{row.filed_against_name ?? row.filed_against.slice(0, 8)}</td>
                    <td className="p-3">{row.job_title ?? '-'}</td>
                    <td className="p-3">{REASON_LABEL[row.reason] ?? row.reason}</td>
                    <td className="p-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLASS[row.status] ?? 'bg-gray-100 text-gray-700'}`}
                      >
                        {STATUS_LABEL[row.status] ?? row.status}
                      </span>
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {new Date(row.created_at).toLocaleDateString('id-ID')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm">
        <button
          onClick={() => setOffset((o) => Math.max(0, o - LIMIT))}
          disabled={offset === 0}
          className="rounded-md border border-input px-3 py-1 disabled:opacity-50"
        >
          Sebelumnya
        </button>
        <span className="text-muted-foreground">Halaman {currentPage}</span>
        <button
          onClick={() => setOffset((o) => o + LIMIT)}
          disabled={!hasMore}
          className="rounded-md border border-input px-3 py-1 disabled:opacity-50"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}
