'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

import { Badge, Card, CardContent, Input } from '@gaweanid/ui';

interface UserRow {
  id: string;
  full_name: string;
  phone: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

const ROLE_LABEL: Record<string, string> = {
  CLIENT: 'Klien',
  WORKER: 'Pekerja',
  ADMIN: 'Admin',
};

export default function UsersPage() {
  const [rows, setRows] = useState<UserRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [sort, setSort] = useState('created_at');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '20', sort });
    if (search) params.set('search', search);
    if (role) params.set('role', role);
    fetch(`/api/admin/users?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : { data: [], meta: { totalPages: 1 } }))
      .then((json) => {
        setRows(json.data ?? []);
        setTotalPages(json.meta?.totalPages ?? 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, search, role, sort]);

  // Debounce search; reload on filter/sort/page changes.
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Pengguna</h1>

      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Cari nama atau telepon..."
          aria-label="Cari pengguna"
          data-testid="search-input"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="max-w-xs"
        />
        <select
          aria-label="Filter peran"
          data-testid="filter-role"
          value={role}
          onChange={(e) => {
            setPage(1);
            setRole(e.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Semua peran</option>
          <option value="CLIENT">Klien</option>
          <option value="WORKER">Pekerja</option>
          <option value="ADMIN">Admin</option>
        </select>
        <select
          aria-label="Urutkan"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="created_at">Terbaru</option>
          <option value="created_at_asc">Terlama</option>
          <option value="name">Nama A-Z</option>
        </select>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">Nama</th>
                <th className="p-3 font-medium">Telepon</th>
                <th className="p-3 font-medium">Peran</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Terdaftar</th>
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
                    Tidak ada pengguna
                  </td>
                </tr>
              ) : (
                rows.map((u) => (
                  <tr key={u.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="p-3">
                      <Link href={`/pengguna/${u.id}`} className="text-primary hover:underline">
                        {u.full_name || '(tanpa nama)'}
                      </Link>
                    </td>
                    <td className="p-3 text-muted-foreground">{u.phone ?? '-'}</td>
                    <td className="p-3">
                      <Badge variant="secondary">{ROLE_LABEL[u.role] ?? u.role}</Badge>
                    </td>
                    <td className="p-3">
                      <Badge variant={u.is_active ? 'success' : 'destructive'}>
                        {u.is_active ? 'Aktif' : 'Suspended'}
                      </Badge>
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {new Date(u.created_at).toLocaleDateString('id-ID')}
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
