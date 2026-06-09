import { notFound } from 'next/navigation';
import { requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  on_time:     { label: 'Tepat Waktu', cls: 'bg-jade/20 text-jade border-2 border-jade' },
  late:        { label: 'Terlambat',   cls: 'bg-saffron/20 text-ink border-2 border-saffron' },
  early_leave: { label: 'Pulang Awal', cls: 'bg-terracotta/20 text-terracotta border-2 border-terracotta' },
  absent:      { label: 'Tidak Hadir', cls: 'bg-destructive/20 text-destructive border-2 border-destructive' },
};

function KPICard({ label, value, sub, accent }: {
  label: string; value: string; sub?: string; accent?: 'terracotta' | 'jade' | 'saffron' | 'indigo';
}) {
  const accentMap = {
    terracotta: 'bg-terracotta text-cream',
    jade:       'bg-jade text-cream',
    saffron:    'bg-saffron text-ink',
    indigo:     'bg-indigo text-cream',
  };
  const bar = accent ? accentMap[accent] : 'bg-ink text-paper';

  return (
    <div className="border-4 border-ink bg-paper shadow-mid overflow-hidden">
      <div className={`px-4 py-1 text-[10px] font-black uppercase tracking-widest ${bar}`}>
        {label}
      </div>
      <div className="px-4 py-5">
        <p className="font-serif text-4xl font-black text-ink leading-none">{value}</p>
        {sub && <p className="mt-1 text-xs text-ink-soft">{sub}</p>}
      </div>
    </div>
  );
}

export default async function B2BOverviewPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  await requireAuth();
  const { orgId } = await params;
  const supabase = await getServerSupabase();

  const { data: org } = await supabase.from('organizations').select('*').eq('id', orgId).single();
  if (!org) notFound();

  const today = new Date().toISOString().split('T')[0]!;
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
  const weekStartStr = weekStart.toISOString().split('T')[0]!;
  const monthStart = `${today.slice(0, 7)}-01`;

  const [membersResult, attendanceResult, shiftsResult, payrollResult, recentAttendance] = await Promise.all([
    supabase.from('org_members').select('id', { count: 'exact', head: true }).eq('org_id', orgId),
    supabase.from('attendance_logs').select('id', { count: 'exact', head: true }).eq('org_id', orgId).gte('clock_in', `${today}T00:00:00`),
    supabase.from('shifts').select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'scheduled').gte('start_time', `${weekStartStr}T00:00:00`),
    supabase.from('payroll_records').select('net_amount').eq('org_id', orgId).eq('status', 'approved').gte('pay_period_start', monthStart),
    supabase.from('attendance_logs').select('worker_id, clock_in, clock_out, status').eq('org_id', orgId).order('clock_in', { ascending: false }).limit(5),
  ]);

  const totalPayroll = (payrollResult.data ?? []).reduce((s, r) => s + (r.net_amount ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-4 border-ink bg-terracotta px-6 py-5 shadow-thick">
        <h1 className="font-serif text-3xl font-black text-cream">{org.name}</h1>
        <p className="mt-1 text-sm font-medium text-cream/80">Ringkasan organisasi Anda</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard label="Total Anggota"       value={String(membersResult.count ?? 0)}  sub="orang terdaftar"   accent="indigo" />
        <KPICard label="Hadir Hari Ini"       value={String(attendanceResult.count ?? 0)} sub="dari total anggota" accent="jade" />
        <KPICard label="Jadwal Minggu Ini"    value={String(shiftsResult.count ?? 0)}   sub="shift aktif"       accent="saffron" />
        <KPICard label="Penggajian Bulan Ini" value={formatRupiah(totalPayroll)}         sub="total disetujui"   accent="terracotta" />
      </div>

      {/* Recent Attendance */}
      <div className="border-4 border-ink bg-paper shadow-mid overflow-hidden">
        <div className="border-b-4 border-ink bg-ink px-5 py-3 flex items-center justify-between">
          <h2 className="font-black uppercase tracking-widest text-paper text-sm">Kehadiran Terbaru</h2>
          <a href={`/b2b/${orgId}/kehadiran`} className="text-xs font-bold text-saffron hover:underline">
            Lihat semua →
          </a>
        </div>

        <div>
          {(recentAttendance.data ?? []).length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-soft">Belum ada data kehadiran</p>
          ) : (
            (recentAttendance.data ?? []).map((log, i) => {
              const clockIn  = new Date(log.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
              const clockOut = log.clock_out ? new Date(log.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—';
              const s = STATUS_MAP[log.status] ?? { label: log.status, cls: 'bg-paper border-2 border-ink text-ink' };
              return (
                <div
                  key={i}
                  className={`flex items-center justify-between px-5 py-4 ${i !== 0 ? 'border-t-2 border-ink' : ''} hover:bg-paper-2 transition-colors`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 border-2 border-ink bg-terracotta flex items-center justify-center text-xs font-black text-cream shadow-thin">
                      {log.worker_id.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink">Pekerja #{log.worker_id.slice(0, 8)}</p>
                      <p className="text-xs text-ink-soft">{clockIn} – {clockOut}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 ${s.cls}`}>
                    {s.label}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
