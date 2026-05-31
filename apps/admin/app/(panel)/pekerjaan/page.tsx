'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

import { Card, CardContent, StatusBadge, type JobStatusValue } from '@gaweanid/ui';

interface JobRow {
  id: string;
  title: string;
  client_name: string | null;
  category_name: string | null;
  status: JobStatusValue;
  created_at: string;
}

interface Category {
  id: string;
  name: string;
}

const STATUSES: JobStatusValue[] = [
  'open',
  'matching',
  'assigned',
  'in_progress',
  'completed',
  'reviewed',
  'cancelled',
];

export default function JobsPage() {
  const [rows, setRows] = useState<JobRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/categories')
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json) => setCategories(json.data ?? []))
      .catch(() => {});
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    if (search) params.set('search', search);
    fetch(`/api/admin/jobs?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : { data: [], meta: { totalPages: 1 } }))
      .then((json) => {
        setRows(json.data ?? []);
        setTotalPages(json.meta?.totalPages ?? 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, status, category, search]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Pekerjaan</h1>

      <div className="flex flex-wrap gap-3">
        <input
          placeholder="Cari judul..."
          aria-label="Cari pekerjaan"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="max-w-xs rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
        <select
          aria-label="Filter status"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Semua status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter kategori"
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">Judul</th>
                <th className="p-3 font-medium">Klien</th>
                <th className="p-3 font-medium">Kategori</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-muted-foreground">
                    Memuat...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-muted-foreground">
                    Tidak ada pekerjaan
                  </td>
                </tr>
              ) : (
                rows.map((j) => (
                  <tr key={j.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="p-3">
                      <Link href={`/pekerjaan/${j.id}`} className="text-primary hover:underline">
                        {j.title}
                      </Link>
                    </td>
                    <td className="p-3 text-muted-foreground">{j.client_name ?? '-'}</td>
                    <td className="p-3 text-muted-foreground">{j.category_name ?? '-'}</td>
                    <td className="p-3">
                      <StatusBadge status={j.status} />
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {new Date(j.created_at).toLocaleDateString('id-ID')}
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
