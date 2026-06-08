'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  on_time: { label: 'Tepat Waktu', cls: 'bg-green-100 text-green-700' },
  late: { label: 'Terlambat', cls: 'bg-yellow-100 text-yellow-700' },
  early_leave: { label: 'Pulang Awal', cls: 'bg-orange-100 text-orange-700' },
  absent: { label: 'Tidak Hadir', cls: 'bg-red-100 text-red-700' },
};

interface AttendanceLog {
  id: string; worker_id: string; clock_in: string; clock_out: string | null; status: string; notes: string | null;
}

export default function KehadiranPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(1);
    return d.toISOString().split('T')[0]!;
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]!);
  const [statusFilter, setStatusFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ org_id: orgId, date_from: dateFrom, date_to: dateTo, limit: '50' });
    if (statusFilter) params.set('status', statusFilter);
    const res = await fetch(`/api/attendance?${params}`);
    const json = await res.json();
    setLogs(json.data ?? []);
    setLoading(false);
  }, [dateFrom, dateTo, orgId, statusFilter]);

  useEffect(() => { void load(); }, [load]);

  const formatDuration = (clockIn: string, clockOut: string | null) => {
    if (!clockOut) return 'Aktif';
    const h = (new Date(clockOut).getTime() - new Date(clockIn).getTime()) / 3600000;
    return `${h.toFixed(1)} jam`;
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Kehadiran</h1>
        <p className="text-sm text-muted-foreground">Rekap clock-in dan clock-out pekerja</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground">Dari:</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
            className="h-10 rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground">Sampai:</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
            className="h-10 rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta">
          <option value="">Semua Status</option>
          {Object.entries(STATUS_MAP).map(([v, { label }]) => (
            <option key={v} value={v}>{label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-x-auto">
        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Memuat data kehadiran...</div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Tidak ada data kehadiran pada periode ini.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Pekerja</th>
                <th className="px-4 py-3 text-left font-medium">Tanggal</th>
                <th className="px-4 py-3 text-left font-medium">Clock In</th>
                <th className="px-4 py-3 text-left font-medium">Clock Out</th>
                <th className="px-4 py-3 text-left font-medium">Durasi</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {logs.map((log) => {
                const s = STATUS_MAP[log.status] ?? { label: log.status, cls: 'bg-gray-100 text-gray-600' };
                return (
                  <tr key={log.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">#{log.worker_id.slice(0, 8)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(log.clock_in).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">{new Date(log.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="px-4 py-3">{log.clock_out ? new Date(log.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                    <td className="px-4 py-3">{formatDuration(log.clock_in, log.clock_out)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${s.cls}`}>{s.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
