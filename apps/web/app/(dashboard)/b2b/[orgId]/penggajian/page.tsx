'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'bg-gray-100 text-gray-600' },
  calculated: { label: 'Dihitung', cls: 'bg-blue-100 text-blue-700' },
  approved: { label: 'Disetujui', cls: 'bg-green-100 text-green-700' },
  paid: { label: 'Dibayar', cls: 'bg-black text-white' },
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
  const [records, setRecords] = useState<PayrollRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ org_id: orgId, limit: '50' });
    if (statusFilter) params.set('status', statusFilter);
    const res = await fetch(`/api/payroll?${params}`);
    const json = await res.json();
    setRecords(json.data ?? []);
    setLoading(false);
  }, [orgId, statusFilter]);

  useEffect(() => { void load(); }, [load]);

  const handleCalculate = async () => {
    if (!period) return;
    setCalculating(true); setError('');
    const [year, month] = period.split('-');
    const start = `${year}-${month}-01`;
    const lastDay = new Date(Number(year), Number(month), 0).getDate();
    const end = `${year}-${month}-${lastDay.toString().padStart(2, '0')}`;
    const res = await fetch('/api/payroll/calculate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ org_id: orgId, pay_period_start: start, pay_period_end: end }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.message ?? 'Gagal menghitung penggajian'); } else { void load(); }
    setCalculating(false);
  };

  const handleApprove = async (id: string) => {
    if (!confirm('Setujui penggajian ini?')) return;
    await fetch(`/api/payroll/${id}/approve`, { method: 'PUT' });
    void load();
  };

  const totalNet = records.reduce((s, r) => s + (r.net_amount ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Penggajian</h1>
          <p className="text-sm text-muted-foreground">Hitung dan kelola penggajian pekerja</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)}
            className="h-10 rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta" />
          <button onClick={handleCalculate} disabled={calculating}
            className="border-2 border-ink bg-terracotta px-4 py-2 text-sm font-bold text-cream shadow-mid transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-thin disabled:opacity-50">
            {calculating ? 'Menghitung...' : '⚡ Hitung Penggajian'}
          </button>
        </div>
      </div>

      {error && <div className="rounded-md bg-destructive/10 border border-destructive/30 px-4 py-3 text-sm text-destructive">{error}</div>}

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {[['', 'Semua'], ['draft', 'Draft'], ['calculated', 'Dihitung'], ['approved', 'Disetujui'], ['paid', 'Dibayar']].map(([v, l]) => (
          <button key={v} onClick={() => setStatusFilter(v ?? '')}
            className={`border-2 border-ink px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all shadow-thin ${statusFilter === v ? 'bg-terracotta text-cream shadow-mid' : 'bg-paper text-ink hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid'}`}>
            {l}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-x-auto">
        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Memuat data penggajian...</div>
        ) : records.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            <p>Belum ada catatan penggajian.</p>
            <p className="text-xs mt-1">Pilih periode dan klik &ldquo;Hitung Penggajian&rdquo;.</p>
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/30">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Pekerja</th>
                  <th className="px-4 py-3 text-left font-medium">Periode</th>
                  <th className="px-4 py-3 text-right font-medium">Jam</th>
                  <th className="px-4 py-3 text-right font-medium">Lembur</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 text-right font-medium">Bersih</th>
                  <th className="px-4 py-3 text-center font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {records.map((r) => {
                  const s = STATUS_MAP[r.status] ?? { label: r.status, cls: 'bg-gray-100' };
                  return (
                    <tr key={r.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">#{r.worker_id.slice(0, 8)}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {new Date(r.pay_period_start).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} –{' '}
                        {new Date(r.pay_period_end).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3 text-right">{r.total_hours}j</td>
                      <td className="px-4 py-3 text-right text-orange-600">{r.overtime_hours}j</td>
                      <td className="px-4 py-3 text-right">{formatRupiah(r.total_amount)}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatRupiah(r.net_amount)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${s.cls}`}>{s.label}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status === 'calculated' && (
                          <button onClick={() => handleApprove(r.id)} className="text-xs text-primary hover:underline font-medium">
                            Setujui
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="px-4 py-3 border-t bg-muted/20 flex justify-end">
              <p className="text-sm font-semibold">Total Bersih: {formatRupiah(totalNet)}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
