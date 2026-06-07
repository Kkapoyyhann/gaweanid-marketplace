'use client';

import { useEffect, useState } from 'react';
import type { AdminAnalyticsResponse } from '@gaweanid/types';

const STATUS_LABELS: Record<string, string> = {
  open: 'Terbuka',
  matching: 'Pencocokan',
  assigned: 'Ditugaskan',
  in_progress: 'Berjalan',
  completed: 'Selesai',
  reviewed: 'Diulas',
};
const STATUS_COLORS: Record<string, string> = {
  open: 'bg-gray-300', matching: 'bg-yellow-400', assigned: 'bg-blue-400',
  in_progress: 'bg-purple-500', completed: 'bg-green-500', reviewed: 'bg-green-700',
};

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
}

function BarChart({ data, valueKey, labelKey, unit = '' }: {
  data: Record<string, unknown>[]; valueKey: string; labelKey: string; unit?: string;
}) {
  const max = Math.max(...data.map((d) => Number(d[valueKey]) || 0), 1);
  return (
    <div className="flex items-end gap-2 h-40 px-2">
      {data.map((item, i) => {
        const val = Number(item[valueKey]) || 0;
        const pct = (val / max) * 100;
        return (
          <div key={i} className="flex flex-col items-center gap-1 flex-1 min-w-0">
            <span className="text-[10px] text-muted-foreground">{val > 0 ? `${val}${unit}` : ''}</span>
            <div className="w-full rounded-t bg-primary transition-all" style={{ height: `${Math.max(pct, 2)}%` }} />
            <span className="text-[10px] text-muted-foreground truncate w-full text-center">{String(item[labelKey])}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AdminAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/analytics')
      .then((r) => r.json())
      .then((json) => { setData(json.data ?? json); setLoading(false); })
      .catch(() => { setError('Gagal memuat analytics'); setLoading(false); });
  }, []);

  if (loading) return <div className="py-12 text-center text-sm text-muted-foreground">Memuat analytics...</div>;
  if (error || !data) return <div className="py-12 text-center text-sm text-destructive">{error || 'Data tidak tersedia'}</div>;

  const { kpi, jobs_by_status, monthly_revenue } = data;

  const kpiCards = [
    { label: 'Total Pekerjaan', value: String(kpi.total_jobs), icon: '💼', color: 'text-blue-600' },
    { label: 'Total Pekerja', value: String(kpi.total_workers), icon: '👷', color: 'text-green-600' },
    { label: 'Total Klien', value: String(kpi.total_clients), icon: '👤', color: 'text-purple-600' },
    { label: 'Rata-rata Rating', value: String(kpi.avg_rating), icon: '⭐', color: 'text-yellow-500' },
    { label: 'Total Ulasan', value: String(kpi.total_reviews), icon: '💬', color: 'text-gray-600' },
    { label: 'Total Pendapatan', value: formatRupiah(kpi.total_revenue), icon: '💰', color: 'text-orange-600' },
  ];

  const totalJobs = Object.values(jobs_by_status).reduce((s, v) => s + v, 0) || 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics & Laporan</h1>
        <p className="text-sm text-muted-foreground">Ringkasan performa platform secara keseluruhan</p>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {kpiCards.map((k) => (
          <div key={k.label} className="rounded-xl border bg-card p-5 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{k.icon}</span>
              <p className="text-sm text-muted-foreground">{k.label}</p>
            </div>
            <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Jobs by Status */}
        <div className="rounded-xl border bg-card p-5 space-y-4">
          <h2 className="font-semibold">Status Pekerjaan</h2>
          <div className="space-y-3">
            {Object.entries(jobs_by_status).map(([status, count]) => {
              const pct = Math.round((count / totalJobs) * 100);
              const label = STATUS_LABELS[status] ?? status;
              const color = STATUS_COLORS[status] ?? 'bg-gray-400';
              return (
                <div key={status} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{label}</span>
                    <span className="text-muted-foreground">{count} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {Object.keys(jobs_by_status).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Belum ada data pekerjaan.</p>
            )}
          </div>
        </div>

        {/* Monthly Revenue */}
        <div className="rounded-xl border bg-card p-5 space-y-4">
          <h2 className="font-semibold">Pendapatan Platform (6 Bulan Terakhir)</h2>
          <BarChart data={monthly_revenue as Record<string, unknown>[]} valueKey="amount" labelKey="label" />
          <p className="text-[10px] text-muted-foreground text-center mt-2">
            Nilai dalam Rupiah berdasarkan transaksi yang telah dilepaskan (released).
          </p>
        </div>
      </div>
    </div>
  );
}
