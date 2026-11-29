'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  draft:      { label: 'Draft',     cls: 'bg-paper-2 text-ink border-2 border-ink' },
  calculated: { label: 'Dihitung', cls: 'bg-indigo/20 text-indigo border-2 border-indigo' },
  approved:   { label: 'Disetujui',cls: 'bg-jade/20 text-jade border-2 border-jade' },
  paid:       { label: 'Dibayar',  cls: 'bg-ink text-paper border-2 border-ink' },
};

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
}

interface PayrollRecord {
  id: string; worker_id: string; pay_period_start: string; pay_period_end: string;
  total_hours: number; hourly_rate: number; overtime_hours: number;
  total_amount: number; deductions: number; net_amount: number; status: string;
}

export default function PenggajianPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [records, setRecords]     = useState<PayrollRecord[]>([]);
  const [loading, setLoading]     = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [period, setPeriod]       = useState(() => new Date().toISOString().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError]         = useState('');
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ org_id: orgId, limit: '50' });
    if (statusFilter) p.set('status', statusFilter);
    const res  = await fetch(`/api/payroll?${p}`);
    const json = await res.json();
    setRecords(json.data ?? []);
    setLoading(false);
  }, [orgId, statusFilter]);

  useEffect(() => { void load(); }, [load]);

  const handleCalculate = async () => {
    if (!period) return;
    setCalculating(true); setError('');
    try {
      const [year, month] = period.split('-');
      const start   = `${year}-${month}-01`;
      const lastDay = new Date(Number(year), Number(month), 0).getDate();
      const end     = `${year}-${month}-${lastDay.toString().padStart(2, '0')}`;
      const res  = await fetch('/api/payroll/calculate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ org_id: orgId, pay_period_start: start, pay_period_end: end }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? 'Gagal menghitung penggajian');
      else void load();
    } catch { setError('Terjadi kesalahan. Silakan coba lagi.'); }
    finally   { setCalculating(false); }
  };

  const handleApprove = async (id: string) => {
    if (!confirm('Setujui penggajian ini?')) return;
    setApprovingId(id);
    try {
      const res  = await fetch(`/api/payroll/${id}/approve`, { method: 'PUT' });
      if (!res.ok) {
        const json = await res.json().catch(() => ({})) as Record<string, unknown>;
        setError(typeof json.error === 'string' ? json.error : 'Gagal menyetujui penggajian');
        return;
      }
      void load();
    } finally { setApprovingId(null); }
  };

  const totalNet = records.reduce((s, r) => s + (r.net_amount ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-4 border-ink bg-paper shadow-mid px-6 py-5 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-serif text-2xl font-black text-ink">Penggajian</h1>
          <p className="text-sm text-ink-soft">Hitung dan kelola penggajian pekerja</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="month" value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="h-10 border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus:outline-none focus:ring-2 focus:ring-terracotta"
          />
          <button
            onClick={handleCalculate} disabled={calculating}
            className="border-2 border-ink bg-terracotta px-5 py-2 text-sm font-black uppercase tracking-widest text-cream shadow-mid hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-thin transition-all disabled:opacity-50"
          >
            {calculating ? 'Menghitung...' : '⚡ Hitung Penggajian'}
          </button>
        </div>
      </div>

      {error && (
        <div className="border-2 border-destructive bg-destructive/10 px-4 py-3 text-sm font-bold text-destructive">
          {error}
        </div>
      )}

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        {[['', 'Semua'], ['draft', 'Draft'], ['calculated', 'Dihitung'], ['approved', 'Disetujui'], ['paid', 'Dibayar']].map(([v, l]) => (
          <button
            key={v}
            onClick={() => setStatusFilter(v ?? '')}
            className={`border-2 border-ink px-4 py-1.5 text-xs font-black uppercase tracking-widest shadow-thin transition-all ${statusFilter === v ? 'bg-terracotta text-cream shadow-mid' : 'bg-paper text-ink hover:-translate-y-0.5 hover:shadow-mid'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="border-4 border-ink bg-paper shadow-mid overflow-x-auto">
        <div className="border-b-4 border-ink bg-ink min-w-[700px]">
          <div className="grid grid-cols-8 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-paper">
            <span className="col-span-1">Pekerja</span>
            <span className="col-span-2">Periode</span>
            <span className="text-right">Jam</span>
            <span className="text-right">Lembur</span>
            <span className="text-right">Total</span>
            <span className="text-center">Status</span>
            <span className="text-right">Aksi</span>
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-ink-soft">Memuat data penggajian...</p>
        ) : records.length === 0 ? (
          <div className="py-12 text-center space-y-1">
            <p className="text-sm font-bold text-ink">Belum ada catatan penggajian.</p>
            <p className="text-xs text-ink-soft">Pilih periode dan klik &quot;Hitung Penggajian&quot;.</p>
          </div>
        ) : (
          <>
            <div className="min-w-[700px]">
              {records.map((r, i) => {
                const s = STATUS_MAP[r.status] ?? { label: r.status, cls: 'bg-paper border-2 border-ink text-ink' };
                return (
                  <div
                    key={r.id}
                    className={`grid grid-cols-8 items-center px-5 py-4 hover:bg-paper-2 transition-colors ${i !== 0 ? 'border-t-2 border-ink' : ''}`}
                  >
                    <span className="col-span-1 text-sm font-black text-ink">#{r.worker_id.slice(0, 8)}</span>
                    <span className="col-span-2 text-xs text-ink-soft">
                      {new Date(r.pay_period_start).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} –{' '}
                      {new Date(r.pay_period_end).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span className="text-right text-sm text-ink">{r.total_hours}j</span>
                    <span className="text-right text-sm font-bold text-saffron">{r.overtime_hours}j</span>
                    <span className="text-right text-sm font-black text-ink">{formatRupiah(r.net_amount)}</span>
                    <div className="flex justify-center">
                      <span className={`inline-block px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${s.cls}`}>
                        {s.label}
                      </span>
                    </div>
                    <div className="text-right">
                      {r.status === 'calculated' && (
                        <button
                          onClick={() => handleApprove(r.id)}
                          disabled={approvingId === r.id}
                          className="border-2 border-jade bg-jade/10 px-2 py-0.5 text-xs font-black uppercase tracking-wider text-jade hover:bg-jade hover:text-cream transition-colors disabled:opacity-50 disabled:cursor-wait"
                        >
                          {approvingId === r.id ? '...' : 'Setujui'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t-4 border-ink bg-ink px-5 py-3 flex justify-end min-w-[700px]">
              <p className="text-sm font-black text-paper">Total Bersih: {formatRupiah(totalNet)}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
