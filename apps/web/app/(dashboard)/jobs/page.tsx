import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
  Card,
  CardContent,
  Input,
  JobCard,
  buttonVariants,
  cn,
} from '@gaweanid/ui';
import type { JobListItem, JobStatus, Urgency } from '@gaweanid/types';

import { getProfile, requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 10;

type StatusTab = 'all' | 'active' | 'done';

const ACTIVE_STATUSES: JobStatus[] = ['open', 'matching', 'assigned', 'in_progress'];
const DONE_STATUSES: JobStatus[] = ['completed', 'reviewed'];

const URGENCY_LABELS: Record<Urgency, string> = {
  urgent: 'Segera',
  normal: 'Hari Ini',
  low: 'Fleksibel',
};

interface SearchParams {
  q?: string;
  category?: string;
  status?: string;
  urgency?: string;
  page?: string;
}

interface CategoryOption {
  id: string;
  name: string;
}

function parseStatusTab(raw: string | undefined): StatusTab {
  if (raw === 'active' || raw === 'done') return raw;
  return 'all';
}

function parseUrgency(raw: string | undefined): Urgency | undefined {
  if (raw === 'low' || raw === 'normal' || raw === 'urgent') return raw;
  return undefined;
}

function parsePage(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/** Build a query string preserving the current filters with overrides. */
function buildQuery(
  current: SearchParams,
  overrides: Partial<Record<keyof SearchParams, string | undefined>>
): string {
  const params = new URLSearchParams();
  const merged: SearchParams = { ...current, ...overrides };
  if (merged.q) params.set('q', merged.q);
  if (merged.category) params.set('category', merged.category);
  if (merged.status && merged.status !== 'all') params.set('status', merged.status);
  if (merged.urgency) params.set('urgency', merged.urgency);
  if (merged.page && merged.page !== '1') params.set('page', merged.page);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export default async function JobsListingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAuth();
  const profile = await getProfile();

  if (!profile) {
    redirect('/masuk');
  }
  if (profile.role === 'ADMIN') {
    redirect('/admin');
  }

  const sp = await searchParams;
  const search = (sp.q ?? '').trim();
  const categoryId = sp.category?.trim() || undefined;
  const statusTab: StatusTab =
    profile.role === 'WORKER' ? 'all' : parseStatusTab(sp.status);
  const urgency = parseUrgency(sp.urgency);
  const page = parsePage(sp.page);

  const supabase = await getServerSupabase();

  // Categories for the filter dropdown.
  const { data: categoryRows } = await supabase
    .from('categories')
    .select('id, name')
    .eq('is_active', true)
    .order('name', { ascending: true });
  const categories: CategoryOption[] = (categoryRows ?? []).map((c) => ({
    id: c.id,
    name: c.name,
  }));

  // Build the role-aware query against the jobs_with_coords view.
  let query = supabase
    .from('jobs_with_coords')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (profile.role === 'CLIENT') {
    query = query.eq('client_id', profile.id);
  } else {
    // WORKER → only open jobs are listed.
    query = query.eq('status', 'open');
  }

  if (categoryId) {
    query = query.eq('category_id', categoryId);
  }

  if (urgency) {
    query = query.eq('urgency', urgency);
  }

  if (profile.role === 'CLIENT') {
    if (statusTab === 'active') {
      query = query.in('status', ACTIVE_STATUSES);
    } else if (statusTab === 'done') {
      query = query.in('status', DONE_STATUSES);
    }
  }

  if (search) {
    // Escape % and , characters that are special inside `or` filters.
    const escaped = search.replace(/[%,]/g, ' ');
    query = query.or(
      `title.ilike.%${escaped}%,description.ilike.%${escaped}%`
    );
  }

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;
  const jobs = (data ?? []) as JobListItem[];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const isWorker = profile.role === 'WORKER';
  const heading = isWorker ? 'Cari Pekerjaan' : 'Pekerjaan Saya';
  const subheading = isWorker
    ? 'Temukan pekerjaan terbuka yang cocok untuk Anda.'
    : 'Pantau seluruh pekerjaan yang Anda posting.';

  const emptyMessage = isWorker
    ? 'Belum ada pekerjaan tersedia'
    : 'Belum ada pekerjaan';
  const emptyHint = isWorker
    ? 'Cek kembali nanti untuk peluang baru.'
    : 'Mulai dengan memposting pekerjaan pertama Anda.';

  const currentParams: SearchParams = {
    q: search || undefined,
    category: categoryId,
    status: statusTab,
    urgency,
    page: String(safePage),
  };

  const statusTabs: { value: StatusTab; label: string }[] = [
    { value: 'all', label: 'Semua' },
    { value: 'active', label: 'Aktif' },
    { value: 'done', label: 'Selesai' },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
          <p className="text-sm text-muted-foreground">{subheading}</p>
        </div>
        {!isWorker ? (
          <Link href="/jobs/new" className={buttonVariants()}>
            Posting Pekerjaan
          </Link>
        ) : null}
      </header>

      <Card>
        <CardContent className="space-y-4 py-4">
          <form
            method="get"
            action="/jobs"
            className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]"
          >
            <div className="space-y-1">
              <label htmlFor="q" className="sr-only">
                Cari
              </label>
              <Input
                id="q"
                name="q"
                placeholder="Cari berdasarkan judul atau deskripsi"
                defaultValue={search}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="category" className="sr-only">
                Kategori
              </label>
              <select
                id="category"
                name="category"
                defaultValue={categoryId ?? ''}
                className="flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 py-1 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
              >
                <option value="">Semua kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="urgency" className="sr-only">
                Urgensi
              </label>
              <select
                id="urgency"
                name="urgency"
                defaultValue={urgency ?? ''}
                className="flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 py-1 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
              >
                <option value="">Semua urgensi</option>
                <option value="urgent">{URGENCY_LABELS.urgent}</option>
                <option value="normal">{URGENCY_LABELS.normal}</option>
                <option value="low">{URGENCY_LABELS.low}</option>
              </select>
            </div>
            {!isWorker ? (
              <input type="hidden" name="status" value={statusTab} />
            ) : null}
            <div className="flex items-center gap-2">
              <button type="submit" className={buttonVariants()}>
                Filter
              </button>
              <Link
                href="/jobs"
                className={buttonVariants({ variant: 'outline' })}
              >
                Reset
              </Link>
            </div>
          </form>

          {!isWorker ? (
            <fieldset className="flex flex-wrap gap-2 border-t border-border pt-4">
              <legend className="sr-only">Filter status</legend>
              {statusTabs.map((tab) => {
                const active = statusTab === tab.value;
                return (
                  <Link
                    key={tab.value}
                    href={`/jobs${buildQuery(currentParams, { status: tab.value, page: '1' })}`}
                    className={cn(
                      'border-2 border-ink px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all shadow-thin',
                      active
                        ? 'bg-terracotta text-cream shadow-mid'
                        : 'bg-paper text-ink hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid'
                    )}
                    aria-current={active ? 'page' : undefined}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </fieldset>
          ) : null}
        </CardContent>
      </Card>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          Gagal memuat daftar pekerjaan. Silakan coba lagi.
        </div>
      ) : null}

      {jobs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <p className="text-base font-semibold text-foreground">{emptyMessage}</p>
            <p className="text-sm text-muted-foreground">{emptyHint}</p>
            {!isWorker ? (
              <Link href="/jobs/new" className={buttonVariants()}>
                Posting Pekerjaan
              </Link>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <JobCard
                key={job.id}
                href={`/pekerjaan/${job.id}`}
                job={{
                  id: job.id,
                  title: job.title,
                  category_name: job.category_name,
                  address_text: job.address_text,
                  budget_min: job.budget_min,
                  budget_max: job.budget_max,
                  urgency: job.urgency,
                  status: job.status,
                  created_at: job.created_at,
                }}
              />
            ))}
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            currentParams={currentParams}
          />
        </>
      )}
    </div>
  );
}

interface PaginationProps {
  page: number;
  totalPages: number;
  currentParams: SearchParams;
}

function buildPageNumbers(page: number, totalPages: number): number[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  return Array.from(pages)
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);
}

function Pagination({ page, totalPages, currentParams }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = buildPageNumbers(page, totalPages);
  const prevPage = Math.max(1, page - 1);
  const nextPage = Math.min(totalPages, page + 1);
  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  return (
    <nav
      aria-labelledby="pagination-label"
      className="flex flex-wrap items-center justify-center gap-2 pt-2"
    >
      <span id="pagination-label" className="sr-only">
        Navigasi halaman
      </span>
      {prevDisabled ? (
        <span
          aria-disabled="true"
          className={cn(
            buttonVariants({ variant: 'outline', size: 'sm' }),
            'pointer-events-none opacity-50'
          )}
        >
          Sebelumnya
        </span>
      ) : (
        <Link
          href={`/jobs${buildQuery(currentParams, { page: String(prevPage) })}`}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          Sebelumnya
        </Link>
      )}

      {pages.map((p, idx) => {
        const showEllipsisBefore = idx > 0 && p - pages[idx - 1]! > 1;
        const isActive = p === page;
        return (
          <span key={p} className="flex items-center gap-2">
            {showEllipsisBefore ? (
              <span className="px-1 text-sm text-muted-foreground" aria-hidden="true">
                …
              </span>
            ) : null}
            <Link
              href={`/jobs${buildQuery(currentParams, { page: String(p) })}`}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                buttonVariants({ variant: isActive ? 'default' : 'outline', size: 'sm' }),
                'min-w-9'
              )}
            >
              {p}
            </Link>
          </span>
        );
      })}

      {nextDisabled ? (
        <span
          aria-disabled="true"
          className={cn(
            buttonVariants({ variant: 'outline', size: 'sm' }),
            'pointer-events-none opacity-50'
          )}
        >
          Berikutnya
        </span>
      ) : (
        <Link
          href={`/jobs${buildQuery(currentParams, { page: String(nextPage) })}`}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          Berikutnya
        </Link>
      )}
    </nav>
  );
}
