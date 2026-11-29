'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { Badge, Card, CardContent, DistanceBadge, PriceDisplay, buttonVariants } from '@gaweanid/ui';

interface NearbyJob {
  id: string;
  title: string;
  category_name: string | null;
  budget_min: number | null;
  budget_max: number | null;
  urgency: string;
  created_at: string;
  distance_m: number;
}

interface Category {
  id: string;
  name: string;
}

export function NearbyJobs() {
  const [jobs, setJobs] = useState<NearbyJob[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json) => setCategories(json.data ?? json ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = category ? `?category=${category}` : '';
    fetch(`/api/matches/nearby${qs}`)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json) => active && setJobs(json.data ?? []))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [category]);

  return (
    <section data-testid="nearby-jobs" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Pekerjaan Tersedia di Sekitar</h2>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter kategori"
          className="rounded-none border-2 border-ink bg-paper px-3 py-1.5 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat...</p>
      ) : jobs.length === 0 ? (
        <p className="text-sm text-muted-foreground" data-testid="nearby-jobs-empty">
          Tidak ada pekerjaan di sekitar Anda saat ini
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {jobs.map((job) => (
            <Card key={job.id} data-testid="job-card">
              <CardContent className="space-y-2 p-4">
                <p className="font-medium">{job.title}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {job.category_name ? <Badge variant="secondary">{job.category_name}</Badge> : null}
                  <DistanceBadge km={job.distance_m / 1000} />
                </div>
                {job.budget_min != null && job.budget_max != null ? (
                  <p className="text-sm">
                    <PriceDisplay amount={job.budget_min} /> – <PriceDisplay amount={job.budget_max} />
                  </p>
                ) : null}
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
  );
}
