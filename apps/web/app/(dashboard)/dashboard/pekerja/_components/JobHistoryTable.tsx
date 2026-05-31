'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Card, CardContent, StatusBadge, buttonVariants, cn, formatIDR } from '@gaweanid/ui';
import type { JobStatus } from '@gaweanid/types';

export interface JobHistoryItem {
  id: string;
  title: string;
  client_name: string | null;
  status: JobStatus;
  budget: number | null;
  date: string;
}

interface JobHistoryTableProps {
  jobs: JobHistoryItem[];
  pageSize?: number;
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '-' : dateFormatter.format(d);
}

/**
 * Riwayat Pekerjaan (T21) — past jobs (completed | reviewed | cancelled),
 * newest first, with simple client-side pagination. Rows navigate to the job
 * detail page. Status colors come from the shared StatusBadge.
 */
export function JobHistoryTable({ jobs, pageSize = 10 }: JobHistoryTableProps) {
  const router = useRouter();
  const [page, setPage] = useState<number>(1);

  const totalPages = Math.max(1, Math.ceil(jobs.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pageJobs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return jobs.slice(start, start + pageSize);
  }, [jobs, safePage, pageSize]);

  if (jobs.length === 0) {
    return (
      <Card>
        <CardContent
          className="flex flex-col items-center justify-center gap-2 py-12 text-center"
          data-testid="job-history-empty"
        >
          <p className="text-base font-semibold text-foreground">Belum ada riwayat</p>
          <p className="text-sm text-muted-foreground">
            Pekerjaan yang telah selesai atau dibatalkan akan muncul di sini.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3" data-testid="job-history">
      <Card>
        <CardContent className="p-0">
          {/* Table on >=sm; stacked cards on mobile for readability. */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 font-medium">Judul</th>
                  <th className="px-4 py-3 font-medium">Klien</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Pembayaran</th>
                </tr>
              </thead>
              <tbody>
                {pageJobs.map((job) => (
                  <tr
                    key={job.id}
                    data-testid="job-history-row"
                    onClick={() => router.push(`/pekerjaan/${job.id}`)}
                    className="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-accent/5"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDate(job.date)}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{job.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {job.client_name ?? '-'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-foreground">
                      {job.budget != null ? formatIDR(job.budget) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-border sm:hidden">
            {pageJobs.map((job) => (
              <li key={job.id}>
                <button
                  type="button"
                  onClick={() => router.push(`/pekerjaan/${job.id}`)}
                  data-testid="job-history-row"
                  className="flex w-full flex-col gap-2 p-4 text-left transition-colors hover:bg-accent/5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-foreground">{job.title}</span>
                    <StatusBadge status={job.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{formatDate(job.date)}</span>
                    <span>{job.client_name ?? '-'}</span>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {job.budget != null ? formatIDR(job.budget) : '-'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {totalPages > 1 ? (
        <nav className="flex items-center justify-between gap-2" aria-label="Navigasi halaman">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'disabled:pointer-events-none disabled:opacity-50'
            )}
          >
            Sebelumnya
          </button>
          <span className="text-sm text-muted-foreground">
            Halaman {safePage} dari {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'disabled:pointer-events-none disabled:opacity-50'
            )}
          >
            Berikutnya
          </button>
        </nav>
      ) : null}
    </div>
  );
}
