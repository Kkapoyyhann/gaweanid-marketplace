'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import {
  Card,
  CardContent,
  CategoryBadge,
  DistanceBadge,
  buttonVariants,
  cn,
  formatIDR,
} from '@gaweanid/ui';
import type { NearbyJob, NearbyJobsResponse, CategoryResponse } from '@gaweanid/types';

const ALL_CATEGORIES = '__all__';

interface CategoriesApiResponse {
  data?: CategoryResponse[];
}

/** Indonesian relative time, e.g. "2 jam lalu", "Baru saja". */
function relativeTimeId(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diffMs = Date.now() - then;
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} hari lalu`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth} bulan lalu`;
  return `${Math.floor(diffMonth / 12)} tahun lalu`;
}

/** Budget range label tolerating null bounds. */
function budgetLabel(min: number | null, max: number | null): string {
  if (min != null && max != null) {
    return min === max ? formatIDR(min) : `${formatIDR(min)} – ${formatIDR(max)}`;
  }
  if (min != null) return `Mulai ${formatIDR(min)}`;
  if (max != null) return `Hingga ${formatIDR(max)}`;
  return 'Nego';
}

/**
 * Pekerjaan Tersedia (T21) — open jobs within the worker's service radius,
 * fetched client-side from /api/matches/nearby. A category dropdown (sourced
 * from /api/categories) filters the fetched list client-side.
 */
export function NearbyJobs() {
  const [jobs, setJobs] = useState<NearbyJob[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [nearbyRes, categoriesRes] = await Promise.all([
          fetch('/api/matches/nearby', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
        ]);

        if (!nearbyRes.ok) {
          throw new Error('Gagal memuat pekerjaan terdekat');
        }

        const nearbyBody = (await nearbyRes.json()) as NearbyJobsResponse;
        const categoriesBody = categoriesRes.ok
          ? ((await categoriesRes.json()) as CategoriesApiResponse)
          : { data: [] };

        if (cancelled) return;
        setJobs(nearbyBody.data ?? []);
        setCategories(categoriesBody.data ?? []);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat pekerjaan terdekat');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Only show categories that actually appear in the nearby jobs, falling back
  // to the full category list when none match yet.
  const filterOptions = useMemo(() => {
    const present = new Set(
      jobs.map((j) => j.category_name).filter((name): name is string => Boolean(name))
    );
    const fromJobs = categories.filter((c) => present.has(c.name));
    return fromJobs.length > 0 ? fromJobs : categories;
  }, [jobs, categories]);

  const visibleJobs = useMemo(() => {
    if (selectedCategory === ALL_CATEGORIES) return jobs;
    return jobs.filter((j) => j.category_name === selectedCategory);
  }, [jobs, selectedCategory]);

  return (
    <section className="space-y-4" data-testid="nearby-jobs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Pekerjaan Tersedia
          </h2>
          <p className="text-sm text-muted-foreground">
            Pekerjaan terbuka di sekitar wilayah layanan Anda.
          </p>
        </div>

        <div className="space-y-1">
          <label htmlFor="nearby-category" className="sr-only">
            Filter kategori
          </label>
          <select
            id="nearby-category"
            name="category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            data-testid="nearby-category-filter"
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-56"
          >
            <option value={ALL_CATEGORIES}>Semua kategori</option>
            {filterOptions.map((category) => (
              <option key={category.id} value={category.name}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-xl border border-border bg-muted/40"
              aria-hidden="true"
            />
          ))}
        </div>
      ) : visibleJobs.length === 0 ? (
        <Card>
          <CardContent
            className="flex flex-col items-center justify-center gap-2 py-12 text-center"
            data-testid="nearby-jobs-empty"
          >
            <p className="text-base font-semibold text-foreground">
              Tidak ada pekerjaan di sekitar Anda saat ini
            </p>
            <p className="text-sm text-muted-foreground">
              Coba lagi nanti atau perluas radius layanan Anda di profil.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleJobs.map((job) => (
            <Card
              key={job.id}
              data-testid="job-card"
              className="flex flex-col transition-colors hover:border-primary/50"
            >
              <CardContent className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="line-clamp-2 text-sm font-semibold text-foreground">
                    {job.title}
                  </h3>
                  {job.category_name ? (
                    <CategoryBadge category={job.category_name} className="shrink-0" />
                  ) : null}
                </div>

                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {job.description}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <DistanceBadge km={job.distance_m / 1000} />
                  <span className="text-xs text-muted-foreground">
                    {relativeTimeId(job.created_at)}
                  </span>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-sm font-semibold text-foreground">
                    {budgetLabel(job.budget_min, job.budget_max)}
                  </span>
                  <Link
                    href={`/pekerjaan/${job.id}`}
                    className={cn(buttonVariants({ size: 'sm' }))}
                  >
                    Lihat Detail
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
