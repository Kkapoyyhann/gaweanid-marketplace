'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  on_time:     { label: 'Tepat Waktu', cls: 'bg-jade/20 text-jade border-2 border-jade' },
  late:        { label: 'Terlambat',   cls: 'bg-saffron/20 text-ink border-2 border-saffron' },
  early_leave: { label: 'Pulang Awal', cls: 'bg-terracotta/20 text-terracotta border-2 border-terracotta' },
  absent:      { label: 'Tidak Hadir', cls: 'bg-destructive/20 text-destructive border-2 border-destructive' },
};

const INPUT_CLS = 'h-10 border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus:outline-none focus:ring-2 focus:ring-terracotta';

interface AttendanceLog {
  id: string; worker_id: string; clock_in: string; clock_out: string | null; status: string; notes: string | null;
}

export default function KehadiranPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [logs, setLogs]             = useState<AttendanceLog[]>([]);
  const [loading, setLoading]       = useState(true);
  const [dateFrom, setDateFrom]     = useState(() => { const d = new Date(); d.setDate(1); return d.toISOString().split('T')[0]!; });
  const [dateTo, setDateTo]         = useState(() => new Date().toISOString().split('T')[0]!);
  const [statusFilter, setStatusFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ org_id: orgId, date_from: dateFrom, date_to: dateTo, limit: '50' });
    if (statusFilter) params.set('status', statusFilter);
    const res  = await fetch(`/api/attendance?${params}`);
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
      {/* Page header */}
      <div className="border-4 border-ink bg-paper shadow-mid px-6 py-5">
        <h1 className="font-serif text-2xl font-black text-ink">Kehadiran</h1>
        <p className="text-sm text-ink-soft">Rekap clock-in dan clock-out pekerja</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs font-black uppercase tracking-widest text-ink-soft">Dari</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={INPUT_CLS} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-black uppercase tracking-widest text-ink-soft">Sampai</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={INPUT_CLS} />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={INPUT_CLS}
        >
          <option value="">Semua Status</option>
          {Object.entries(STATUS_MAP).map(([v, { label }]) => (
            <option key={v} value={v}>{label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="border-4 border-ink bg-paper shadow-mid overflow-x-auto">
        {/* Table header */}
        <div className="border-b-4 border-ink bg-ink">
          <div className="grid grid-cols-6 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-paper">
            <span>Pekerja</span>
            <span>Tanggal</span>
            <span>Clock In</span>
            <span>Clock Out</span>
            <span>Durasi</span>
            <span>Status</span>
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-ink-soft">Memuat data kehadiran...</p>
        ) : logs.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-soft">Tidak ada data kehadiran pada periode ini.</p>
        ) : (
          <div>
            {logs.map((log, i) => {
              const s = STATUS_MAP[log.status] ?? { label: log.status, cls: 'bg-paper border-2 border-ink text-ink' };
              return (
                <div
                  key={log.id}
                  className={`grid grid-cols-6 items-center px-5 py-4 hover:bg-paper-2 transition-colors ${i !== 0 ? 'border-t-2 border-ink' : ''}`}
                >
                  <span className="text-sm font-bold text-ink">#{log.worker_id.slice(0, 8)}</span>
                  <span className="text-xs text-ink-soft">
                    {new Date(log.clock_in).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <span className="text-sm font-bold text-ink">
                    {new Date(log.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="text-sm text-ink">
                    {log.clock_out ? new Date(log.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—'}
                  </span>
                  <span className="text-sm text-ink-soft">{formatDuration(log.clock_in, log.clock_out)}</span>
                  <span className={`inline-block w-fit px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${s.cls}`}>
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
