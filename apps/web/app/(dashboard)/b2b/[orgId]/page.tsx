import { notFound } from 'next/navigation';
import { requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

function KPICard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="rounded-xl border bg-card p-5 space-y-1">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`text-3xl font-bold ${color ?? 'text-foreground'}`}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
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
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{org.name}</h1>
        <p className="text-sm text-muted-foreground">Ringkasan organisasi Anda</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard label="Total Anggota" value={String(membersResult.count ?? 0)} sub="orang terdaftar" />
        <KPICard label="Hadir Hari Ini" value={String(attendanceResult.count ?? 0)} sub="dari total anggota" color="text-green-600" />
        <KPICard label="Jadwal Minggu Ini" value={String(shiftsResult.count ?? 0)} sub="shift aktif" color="text-blue-600" />
        <KPICard label="Penggajian Bulan Ini" value={formatRupiah(totalPayroll)} sub="total disetujui" color="text-orange-600" />
      </div>

      {/* Recent Attendance */}
      <div className="rounded-xl border bg-card">
        <div className="px-5 py-4 border-b flex items-center justify-between">
          <h2 className="font-semibold">Kehadiran Terbaru</h2>
          <a href={`/b2b/${orgId}/kehadiran`} className="text-sm text-primary hover:underline">Lihat semua →</a>
        </div>
        <div className="divide-y">
          {(recentAttendance.data ?? []).length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">Belum ada data kehadiran</p>
          ) : (
            (recentAttendance.data ?? []).map((log, i) => {
              const clockIn = new Date(log.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
              const clockOut = log.clock_out ? new Date(log.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—';
              const statusMap: Record<string, { label: string; cls: string }> = {
                on_time: { label: 'Tepat Waktu', cls: 'bg-green-100 text-green-700' },
                late: { label: 'Terlambat', cls: 'bg-yellow-100 text-yellow-700' },
                early_leave: { label: 'Pulang Awal', cls: 'bg-orange-100 text-orange-700' },
                absent: { label: 'Tidak Hadir', cls: 'bg-red-100 text-red-700' },
              };
              const s = statusMap[log.status] ?? { label: log.status, cls: 'bg-gray-100 text-gray-600' };
              return (
                <div key={i} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                      {log.worker_id.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">Pekerja #{log.worker_id.slice(0, 8)}</p>
                      <p className="text-xs text-muted-foreground">{clockIn} – {clockOut}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${s.cls}`}>{s.label}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
