'use client';

import { useEffect, useState } from 'react';
import type { AdminAnalyticsResponse } from '@gaweanid/types';

const JOB_STATUS_LABELS: Record<string, string> = {
  open: 'Terbuka', matching: 'Pencocokan', assigned: 'Ditugaskan',
  in_progress: 'Berjalan', completed: 'Selesai', reviewed: 'Diulas', cancelled: 'Dibatalkan',
};
const JOB_STATUS_COLORS: Record<string, string> = {
  open: 'bg-yellow-400', matching: 'bg-blue-400', assigned: 'bg-indigo-400',
  in_progress: 'bg-green-400', completed: 'bg-emerald-500', reviewed: 'bg-purple-400', cancelled: 'bg-red-400',
};

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
}

function BarChart({ data }: { data: Array<{ label: string; amount: number }> }) {
  const max = Math.max(...data.map((d) => d.amount), 1);
  return (
    <div className="flex items-end gap-3 h-48 px-2">
      {data.map((item, i) => {
        const pct = (item.amount / max) * 100;
        return (
          <div key={i} className="flex flex-col items-center gap-1 flex-1 min-w-0">
            <span className="text-[10px] text-muted-foreground truncate w-full text-center">
              {item.amount > 0 ? formatRupiah(item.amount).replace('Rp\u00a0', 'Rp') : ''}
            </span>
            <div className="w-full rounded-t bg-primary/80 transition-all" style={{ height: `${Math.max(pct, 2)}%` }} />
            <span className="text-[10px] text-muted-foreground truncate w-full text-center">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AdminAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/analytics')
      .then((r) => r.json())
      .then((json) => { setData(json.data ?? json); setLoading(false); })
      .catch(() => { setError('Gagal memuat analytics'); setLoading(false); });
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 rounded bg-muted" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-28 rounded-xl bg-muted" />)}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <div className="py-12 text-center text-sm text-destructive">{error || 'Data tidak tersedia'}</div>;
  }

  const { kpi, jobs_by_status, monthly_revenue } = data;

  const kpiCards = [
    { label: 'Total Pekerjaan', value: kpi.total_jobs.toLocaleString('id-ID'), icon: '💼', color: 'text-blue-600' },
    { label: 'Total Pekerja', value: kpi.total_workers.toLocaleString('id-ID'), icon: '🔧', color: 'text-green-600' },
    { label: 'Total Klien', value: kpi.total_clients.toLocaleString('id-ID'), icon: '👤', color: 'text-purple-600' },
    { label: 'Rata-rata Rating', value: `${kpi.avg_rating} ⭐`, icon: '⭐', color: 'text-yellow-600' },
    { label: 'Total Ulasan', value: kpi.total_reviews.toLocaleString('id-ID'), icon: '💬', color: 'text-indigo-600' },
    { label: 'Total Pendapatan', value: formatRupiah(kpi.total_revenue), icon: '💰', color: 'text-orange-600' },
  ];

  const totalJobs = Object.values(jobs_by_status).reduce((s, v) => s + v, 0) || 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics & Laporan</h1>
        <p className="text-sm text-muted-foreground">Ringkasan performa platform GaweanID</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {kpiCards.map((k) => (
          <div key={k.label} className="rounded-xl border bg-card p-5 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xl">{k.icon}</span>
              <p className="text-sm text-muted-foreground">{k.label}</p>
            </div>
            <p className={`text-2xl font-bold tabular-nums ${k.color}`}>{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Job Status Breakdown */}
        <div className="rounded-xl border bg-card p-5 space-y-4">
          <h2 className="font-semibold">Status Pekerjaan</h2>
          <div className="space-y-2">
            {Object.entries(jobs_by_status).map(([status, count]) => {
              const pct = Math.round((count / totalJobs) * 100);
              const label = JOB_STATUS_LABELS[status] ?? status;
              const color = JOB_STATUS_COLORS[status] ?? 'bg-gray-400';
              return (
                <div key={status} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{label}</span>
                    <span className="text-muted-foreground tabular-nums">{count} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {Object.keys(jobs_by_status).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">Belum ada data pekerjaan.</p>
            )}
          </div>
        </div>

        {/* Monthly Revenue */}
        <div className="rounded-xl border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Pendapatan Bulanan</h2>
            <span className="text-xs text-muted-foreground">6 bulan terakhir</span>
          </div>
          <BarChart data={monthly_revenue} />
        </div>
      </div>
    </div>
  );
}
