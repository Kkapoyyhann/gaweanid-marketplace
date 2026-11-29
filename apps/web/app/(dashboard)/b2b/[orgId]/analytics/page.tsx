'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { B2BAnalyticsResponse } from '@gaweanid/types';

const STATUS_LABELS: Record<string, string> = {
  on_time: 'Tepat Waktu', late: 'Terlambat', early_leave: 'Pulang Awal', absent: 'Tidak Hadir',
};
const STATUS_COLORS: Record<string, string> = {
  on_time: 'bg-green-500', late: 'bg-yellow-400', early_leave: 'bg-orange-400', absent: 'bg-red-400',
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
            <span className="text-xs text-muted-foreground">{val > 0 ? `${val}${unit}` : ''}</span>
            <div className="w-full rounded-t bg-primary transition-all" style={{ height: `${Math.max(pct, 2)}%` }} />
            <span className="text-[10px] text-muted-foreground truncate w-full text-center">{String(item[labelKey])}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function B2BAnalyticsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [data, setData] = useState<B2BAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/organizations/${orgId}/analytics`)
      .then((r) => r.json())
      .then((json) => { setData(json.data ?? json); setLoading(false); })
      .catch(() => { setError('Gagal memuat analytics'); setLoading(false); });
  }, [orgId]);

  if (loading) return <div className="py-12 text-center text-sm text-muted-foreground">Memuat analytics...</div>;
  if (error || !data) return <div className="py-12 text-center text-sm text-destructive">{error || 'Data tidak tersedia'}</div>;

  const { kpi, attendance_by_status, monthly_hours } = data;

  const kpiCards = [
    { label: 'Total Anggota', value: String(kpi.total_members), icon: '👥', color: 'text-blue-600' },
    { label: 'Hari Kehadiran', value: String(kpi.total_attendance_days), icon: '✅', color: 'text-green-600' },
    { label: 'Shift Selesai', value: String(kpi.completed_shifts), icon: '📅', color: 'text-purple-600' },
    { label: 'Penggajian Disetujui', value: formatRupiah(kpi.approved_payroll_amount), icon: '💰', color: 'text-orange-600' },
  ];

  const totalAttendance = Object.values(attendance_by_status).reduce((s, v) => s + v, 0) || 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics Organisasi</h1>
        <p className="text-sm text-muted-foreground">Ringkasan performa kehadiran dan operasional</p>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
        {/* Attendance by Status */}
        <div className="rounded-xl border bg-card p-5 space-y-4">
          <h2 className="font-semibold">Status Kehadiran</h2>
          <div className="space-y-3">
            {Object.entries(attendance_by_status).map(([status, count]) => {
              const pct = Math.round((count / totalAttendance) * 100);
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
            {Object.keys(attendance_by_status).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Belum ada data kehadiran.</p>
            )}
          </div>
        </div>

        {/* Monthly Hours */}
        <div className="rounded-xl border bg-card p-5 space-y-4">
          <h2 className="font-semibold">Jam Kerja per Bulan (6 Bulan Terakhir)</h2>
          <BarChart data={monthly_hours as Record<string, unknown>[]} valueKey="hours" labelKey="label" unit="j" />
        </div>
      </div>
    </div>
  );
}
