import Link from 'next/link';

import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CategoryBadge,
  PriceDisplay,
  RatingSummary,
  RatingStars,
  buttonVariants,
} from '@gaweanid/ui';
import type { Profile, Review } from '@gaweanid/db';

import { getSessionUser } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

interface WorkerCategoryRow {
  id: string;
  name: string;
  slug: string;
}

interface WorkerPublicRow {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  skills: string[] | null;
  service_radius_km: number;
  hourly_rate: number | null;
  is_available: boolean;
  lat: number | null;
  lng: number | null;
  rating_avg: number;
  rating_count: number;
  categories: WorkerCategoryRow[];
}

interface ReviewWithReviewerName {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer_name: string;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function formatReviewDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return DATE_FORMATTER.format(parsed);
}

export default async function WorkerPublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await getServerSupabase();

  const [{ data: workerRows }, viewer, { count: jobsCompleted }] = await Promise.all([
    supabase.rpc('get_worker_public', { p_user_id: id }),
    getSessionUser(supabase),
    supabase
      .from('jobs')
      .select('id', { count: 'exact', head: true })
      .eq('assigned_worker_id', id)
      .in('status', ['completed', 'reviewed']),
  ]);

  const workerRaw = workerRows?.[0] ?? null;

  if (!workerRaw) {
    return (
      <div className="space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Pekerja tidak ditemukan
          </h1>
          <p className="text-sm text-muted-foreground">
            Profil yang Anda cari tidak tersedia atau sudah tidak aktif.
          </p>
        </header>
        <Link href="/jobs" className={buttonVariants({ variant: 'outline' })}>
          Kembali ke daftar pekerjaan
        </Link>
      </div>
    );
  }

  // Normalise the categories JSON column from the RPC.
  const categories: WorkerCategoryRow[] = Array.isArray(workerRaw.categories)
    ? (workerRaw.categories as unknown as WorkerCategoryRow[])
    : [];

  const worker: WorkerPublicRow = {
    user_id: workerRaw.user_id,
    full_name: workerRaw.full_name,
    avatar_url: workerRaw.avatar_url,
    bio: workerRaw.bio,
    skills: workerRaw.skills,
    service_radius_km: workerRaw.service_radius_km,
    hourly_rate: workerRaw.hourly_rate,
    is_available: workerRaw.is_available,
    lat: workerRaw.lat,
    lng: workerRaw.lng,
    rating_avg: workerRaw.rating_avg,
    rating_count: workerRaw.rating_count,
    categories,
  };

  // Reviews: latest 10, joined to reviewer profile names (mirrors the
  // pattern used by /api/reviews/user/[userId]/route.ts).
  const { data: reviewRowsRaw } = await supabase
    .from('reviews')
    .select('id, rating, comment, created_at, reviewer_id')
    .eq('reviewee_id', id)
    .order('created_at', { ascending: false })
    .limit(10)
    .returns<Pick<Review, 'id' | 'rating' | 'comment' | 'created_at' | 'reviewer_id'>[]>();

  const reviewRows = reviewRowsRaw ?? [];
  const reviewerIds = Array.from(new Set(reviewRows.map((r) => r.reviewer_id)));

  let reviewerNameMap = new Map<string, string>();
  if (reviewerIds.length > 0) {
    const { data: reviewerProfiles } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', reviewerIds)
      .returns<Pick<Profile, 'id' | 'full_name'>[]>();
    reviewerNameMap = new Map(
      (reviewerProfiles ?? []).map((p) => [p.id, p.full_name]),
    );
  }

  const reviews: ReviewWithReviewerName[] = reviewRows.map((row) => ({
    id: row.id,
    rating: row.rating,
    comment: row.comment,
    created_at: row.created_at,
    reviewer_name: reviewerNameMap.get(row.reviewer_id) ?? 'Pengguna GaweanID',
  }));

  // CTA visible to clients and unauthenticated visitors. Hidden when a
  // worker views their own profile.
  const isOwner = viewer?.id === worker.user_id;
  const showCreateJobCta = !isOwner && (!viewer || viewer.role === 'CLIENT');

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:gap-6">
          <Avatar
            src={worker.avatar_url}
            name={worker.full_name}
            size={96}
            className="shrink-0"
          />
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {worker.full_name}
              </h1>
              {worker.is_available ? (
                <Badge variant="success" data-testid="availability-badge">
                  Tersedia
                </Badge>
              ) : (
                <Badge variant="secondary" data-testid="availability-badge">
                  Tidak tersedia
                </Badge>
              )}
            </div>
            <RatingSummary
              ratingAvg={worker.rating_avg}
              ratingCount={worker.rating_count}
              jobsCompleted={jobsCompleted}
            />
            {worker.hourly_rate != null ? (
              <div className="text-base">
                <PriceDisplay amount={worker.hourly_rate} suffix="/jam" />
              </div>
            ) : null}
          </div>
          {showCreateJobCta ? (
            <Link href="/jobs/new" className={buttonVariants()}>
              Buat Pekerjaan
            </Link>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Tentang</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {worker.bio ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {worker.bio}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">Belum ada deskripsi.</p>
            )}

            {worker.skills && worker.skills.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-foreground">Keahlian</h3>
                <div className="flex flex-wrap gap-2">
                  {worker.skills.map((skill) => (
                    <Badge key={skill} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Layanan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {worker.categories.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {worker.categories.map((category) => (
                  <CategoryBadge key={category.id} category={category.name} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada kategori layanan.
              </p>
            )}

            <div className="space-y-1 text-sm text-muted-foreground">
              <p>Radius layanan: {worker.service_radius_km} km</p>
              {worker.hourly_rate != null ? (
                <p>
                  Tarif: <PriceDisplay amount={worker.hourly_rate} suffix="/jam" />
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ulasan ({worker.rating_count})</CardTitle>
        </CardHeader>
        <CardContent>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada ulasan untuk pekerja ini.
            </p>
          ) : (
            <ul className="space-y-4">
              {reviews.map((review) => (
                <li
                  key={review.id}
                  data-testid="review-item"
                  className="space-y-2 rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {review.reviewer_name}
                      </span>
                      <RatingStars rating={review.rating} />
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatReviewDate(review.created_at)}
                    </span>
                  </div>
                  {review.comment ? (
                    <p className="text-sm leading-relaxed text-foreground">
                      {review.comment}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
