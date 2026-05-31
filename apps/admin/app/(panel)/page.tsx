import Link from 'next/link';

import { Card, CardContent, buttonVariants } from '@gaweanid/ui';
import type { AdminStatsResponse } from '@gaweanid/types';

import { getAdminSupabase } from '@/lib/supabase';

interface StatCard {
  key: string;
  label: string;
  value: number;
  testid: string;
}

export default async function AdminDashboardPage() {
  const admin = getAdminSupabase();
  const { data } = await admin.rpc('admin_stats');
  const stats = (data ?? null) as AdminStatsResponse | null;

  const cards: StatCard[] = [
    { key: 'users', label: 'Total Pengguna', value: stats?.total_users ?? 0, testid: 'stat-total-pengguna' },
    { key: 'workers', label: 'Pekerja', value: stats?.workers ?? 0, testid: 'stat-pekerja-aktif' },
    {
      key: 'jobs',
      label: 'Pekerjaan',
      value: stats?.total_jobs ?? 0,
      testid: 'stat-pekerjaan-bulan-ini',
    },
    { key: 'reviews', label: 'Ulasan', value: stats?.total_reviews ?? 0, testid: 'stat-ulasan' },
    {
      key: 'categories',
      label: 'Kategori',
      value: stats?.total_categories ?? 0,
      testid: 'stat-kategori',
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {cards.map((c) => (
          <Card key={c.key}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{c.label}</p>
              <p className="text-2xl font-semibold" data-testid={c.testid}>
                {c.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-3">
        <Link href="/kategori" className={buttonVariants()}>
          Tambah Kategori
        </Link>
        <Link href="/pengguna" className={buttonVariants({ variant: 'outline' })}>
          Lihat Pengguna
        </Link>
      </div>
    </div>
  );
}
