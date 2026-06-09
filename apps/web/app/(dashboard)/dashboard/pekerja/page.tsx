import { redirect } from 'next/navigation';
import Link from 'next/link';

import { StatusBadge, type JobStatusValue } from '@gaweanid/ui';
import type { JobListItem } from '@gaweanid/types';

import { getProfile, getUser } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { AvailabilityToggle } from './_components/availability-toggle';
import { NearbyJobs } from './_components/nearby-jobs';
import { EarningsSummary } from './_components/earnings-summary';
import { Toaster } from '../../pekerjaan/[id]/_components/toast';

const STATUS_LABELS: Record<string, string> = {
  open: 'Terbuka',
  matching: 'Mencocokkan',
  assigned: 'Ditugaskan',
  in_progress: 'Berlangsung',
  completed: 'Selesai',
  reviewed: 'Diulas',
  cancelled: 'Dibatalkan',
};

const STATUS_STRIPE: Record<string, string> = {
  open: 'bg-saffron',
  matching: 'bg-indigo',
  assigned: 'bg-jade',
  in_progress: 'bg-jade',
  completed: 'bg-paper-2',
  reviewed: 'bg-paper-2',
  cancelled: 'bg-rose',
};

/**
 * Worker dashboard — museum aesthetic with editorial serif headings,
 * bento stat tiles, stamped job cards, and ink-bordered history table.
 */
export default async function WorkerDashboardPage() {
  const user = await getUser();
  if (!user) redirect('/masuk');

  const profile = await getProfile();
  if (!profile) redirect('/masuk');
  if (profile.role !== 'WORKER') redirect('/dashboard');

  const supabase = await getServerSupabase();

  const { data: workerProfile } = await supabase
    .from('worker_profiles')
    .select('is_available, rating_avg, rating_count, total_earnings')
    .eq('user_id', user.id)
    .maybeSingle<{ is_available: boolean; rating_avg: number; rating_count: number; total_earnings: number }>();

  const { data: activeRows } = await supabase
    .from('jobs_with_coords')
    .select('*')
    .eq('assigned_worker_id', user.id)
    .in('status', ['assigned', 'in_progress'])
    .order('updated_at', { ascending: false })
    .returns<JobListItem[]>();

  const { data: historyRows } = await supabase
    .from('jobs_with_coords')
    .select('*')
    .eq('assigned_worker_id', user.id)
    .in('status', ['completed', 'reviewed', 'cancelled'])
    .order('updated_at', { ascending: false })
    .limit(10)
    .returns<JobListItem[]>();

  const active = activeRows ?? [];
  const history = historyRows ?? [];
  const firstName = profile.full_name?.split(' ')[0] ?? 'Pekerja';

  return (
    <div className="space-y-10">
      <Toaster />

      {/* ── Page header ── */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-ink-soft mb-1 flex items-center gap-2">
            <span className="w-5 h-[2px] bg-jade inline-block" />
            Dashboard Pekerja
          </p>
          <h1 className="font-serif text-ink">
            Halo, <span className="brush text-ink">{firstName}!</span>
          </h1>
          <p className="mt-2 text-[clamp(0.9rem,1.1vw,1rem)] font-medium text-ink-soft">
            Kelola pekerjaan dan ketersediaan kamu hari ini.
          </p>
        </div>

        {/* Availability toggle */}
        <div className="flex flex-col items-end gap-1">
          <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft">Status Ketersediaan</p>
          <AvailabilityToggle initial={workerProfile?.is_available ?? false} />
        </div>
      </header>

      {/* ── Bento stat tiles ── */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="relative bg-jade border-2 border-ink shadow-thick overflow-hidden">
          <div className="p-6">
            <p className="text-[0.65rem] font-bold uppercase tracking-widest text-cream/70 mb-4">Pekerjaan Aktif</p>
            <p className="font-serif text-5xl text-cream leading-none">{active.length}</p>
            <p className="mt-3 text-xs font-medium text-cream/80">Sedang berjalan saat ini</p>
          </div>
        </div>

        <div className="relative bg-saffron border-2 border-ink shadow-thick hover:-rotate-1 transition-transform overflow-hidden">
          <div className="p-6">
            <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink/70 mb-4">Rating Kamu</p>
            <p className="font-serif text-5xl text-ink leading-none">
              {workerProfile?.rating_avg?.toFixed(1) ?? '—'}
            </p>
            <p className="mt-3 text-xs font-medium text-ink/80">
              Dari {workerProfile?.rating_count ?? 0} ulasan pelanggan
            </p>
          </div>
        </div>

        <div className="relative bg-terracotta border-2 border-ink shadow-thick overflow-hidden">
          <div className="p-6">
            <p className="text-[0.65rem] font-bold uppercase tracking-widest text-cream/70 mb-4">Pekerjaan Selesai</p>
            <p className="font-serif text-5xl text-cream leading-none">{history.filter(j => ['completed','reviewed'].includes(j.status)).length}</p>
            <p className="mt-3 text-xs font-medium text-cream/80">Total riwayat yang rampung</p>
          </div>
        </div>
      </section>

      {/* ── Nearby jobs (client component) ── */}
      <NearbyJobs />

      {/* ── Active jobs ── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-ink text-2xl">Pekerjaan Aktif</h2>
        </div>

        {active.length === 0 ? (
          <div className="border-2 border-dashed border-ink/30 p-8 text-center" data-testid="active-jobs-empty">
            <p className="font-serif italic text-xl text-ink-soft mb-2">Tidak ada pekerjaan aktif.</p>
            <div className="w-10 h-[2px] bg-ink/20 mx-auto my-3" />
            <p className="text-sm text-ink-soft">Cari pekerjaan baru di bawah ini!</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {active.map((job) => (
              <div key={job.id} data-testid="active-job-card" className="flex flex-col bg-paper border-2 border-ink shadow-thick hover:-translate-y-1 transition-transform overflow-hidden group relative">
                <div className={`h-3 w-full border-b-2 border-ink ${STATUS_STRIPE[job.status] ?? 'bg-paper-2'}`} />
                <div className="p-5 flex-1 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold text-ink text-lg leading-snug group-hover:text-terracotta transition-colors">{job.title}</p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <div className="flex">
                      <StatusBadge status={job.status as JobStatusValue} />
                    </div>
                    <p className="text-sm font-medium text-ink-soft flex items-center gap-2">
                       <span className="w-6 h-6 rounded-full bg-paper-2 border border-ink/30 flex items-center justify-center text-[0.6rem]">👤</span>
                       {job.client_name ?? 'Klien'}
                    </p>
                  </div>
                </div>
                <div className="mt-2 bg-paper-2 border-t-2 border-ink">
                  <Link
                    href={`/pekerjaan/${job.id}`}
                    className="flex w-full items-center justify-between px-5 py-3 text-sm font-bold hover:bg-terracotta hover:text-cream transition-colors"
                  >
                    <span>Buka Pekerjaan</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Earnings summary (client component) ── */}
      <EarningsSummary />

      {/* ── Job history ── */}
      <section className="space-y-4">
        <h2 className="font-serif text-ink text-2xl">Riwayat Pekerjaan</h2>

        {history.length === 0 ? (
          <div className="border-2 border-dashed border-ink/30 p-8 text-center">
            <p className="font-serif italic text-xl text-ink-soft">Belum ada riwayat pekerjaan.</p>
          </div>
        ) : (
          <div className="border-2 border-ink shadow-mid overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-paper-2 border-b-2 border-ink">
                  <th className="p-3 text-left text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft">Tanggal</th>
                  <th className="p-3 text-left text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft">Judul</th>
                  <th className="p-3 text-left text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft hidden sm:table-cell">Klien</th>
                  <th className="p-3 text-left text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft">Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((job, i) => (
                  <tr key={job.id} className={`border-b border-ink/20 last:border-0 ${i % 2 === 0 ? 'bg-paper' : 'bg-paper-2/40'}`}>
                    <td className="p-3 text-xs font-medium text-ink-soft whitespace-nowrap">
                      {new Date(job.updated_at).toLocaleDateString('id-ID')}
                    </td>
                    <td className="p-3">
                      <Link href={`/pekerjaan/${job.id}`} className="font-bold text-ink hover:text-terracotta hover:underline underline-offset-2 text-sm">
                        {job.title}
                      </Link>
                    </td>
                    <td className="p-3 text-sm text-ink-soft hidden sm:table-cell">{job.client_name ?? '—'}</td>
                    <td className="p-3">
                      <span className="text-[0.6rem] font-bold uppercase tracking-widest px-2 py-0.5 border border-ink/30 bg-paper-2">
                        {STATUS_LABELS[job.status] ?? job.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
