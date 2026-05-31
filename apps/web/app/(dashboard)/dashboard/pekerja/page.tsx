import { redirect } from 'next/navigation';
import Link from 'next/link';

import {
  Badge,
  Card,
  CardContent,
  StatusBadge,
  buttonVariants,
  type JobStatusValue,
} from '@gaweanid/ui';
import type { JobListItem } from '@gaweanid/types';

import { getProfile, getUser } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { AvailabilityToggle } from './_components/availability-toggle';
import { NearbyJobs } from './_components/nearby-jobs';
import { EarningsSummary } from './_components/earnings-summary';
import { Toaster } from '../../pekerjaan/[id]/_components/toast';

export default async function WorkerDashboardPage() {
  const user = await getUser();
  if (!user) redirect('/masuk');

  const profile = await getProfile();
  if (!profile) redirect('/masuk');
  if (profile.role !== 'WORKER') redirect('/dashboard');

  const supabase = await getServerSupabase();

  // Worker availability.
  const { data: workerProfile } = await supabase
    .from('worker_profiles')
    .select('is_available')
    .eq('user_id', user.id)
    .maybeSingle<{ is_available: boolean }>();

  // Active jobs (assigned/in_progress) for this worker.
  const { data: activeRows } = await supabase
    .from('jobs_with_coords')
    .select('*')
    .eq('assigned_worker_id', user.id)
    .in('status', ['assigned', 'in_progress'])
    .order('updated_at', { ascending: false })
    .returns<JobListItem[]>();

  // Job history (completed/reviewed/cancelled), latest 10.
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

  return (
    <div className="space-y-8">
      <Toaster />

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Halo, {profile.full_name?.split(' ')[0] ?? 'Pekerja'}
          </h1>
          <p className="text-sm text-muted-foreground">Kelola pekerjaan dan ketersediaan Anda.</p>
        </div>
        <AvailabilityToggle initial={workerProfile?.is_available ?? false} />
      </header>

      <NearbyJobs />

      {/* Active jobs */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Pekerjaan Aktif</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground" data-testid="active-jobs-empty">
            Tidak ada pekerjaan aktif saat ini
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {active.map((job) => (
              <Card key={job.id} data-testid="active-job-card">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{job.title}</p>
                    <StatusBadge status={job.status as JobStatusValue} />
                  </div>
                  <p className="text-xs text-muted-foreground">{job.client_name ?? 'Klien'}</p>
                  <Link
                    href={`/pekerjaan/${job.id}`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    Lihat Detail
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <EarningsSummary />

      {/* Job history */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Riwayat Pekerjaan</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada riwayat pekerjaan</p>
        ) : (
          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead className="border-b text-left text-muted-foreground">
                  <tr>
                    <th className="p-3 font-medium">Tanggal</th>
                    <th className="p-3 font-medium">Judul</th>
                    <th className="p-3 font-medium">Klien</th>
                    <th className="p-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((job) => (
                    <tr key={job.id} className="border-b last:border-0">
                      <td className="p-3 text-muted-foreground">
                        {new Date(job.updated_at).toLocaleDateString('id-ID')}
                      </td>
                      <td className="p-3">
                        <Link href={`/pekerjaan/${job.id}`} className="text-primary hover:underline">
                          {job.title}
                        </Link>
                      </td>
                      <td className="p-3 text-muted-foreground">{job.client_name ?? '-'}</td>
                      <td className="p-3">
                        <StatusBadge status={job.status as JobStatusValue} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
