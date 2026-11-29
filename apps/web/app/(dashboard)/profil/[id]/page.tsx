import { notFound } from 'next/navigation';
import Link from 'next/link';

import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PriceDisplay,
  buttonVariants,
} from '@gaweanid/ui';

import { getProfile } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { buildCategoryJobHref } from '@/lib/routes';
import { ReviewList } from './_components/review-list';

interface PageProps {
  params: Promise<{ id: string }>;
}

interface WorkerCategory {
  id: string;
  name: string;
  slug: string;
}

interface WorkerPublic {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  skills: string[] | null;
  service_radius_km: number;
  hourly_rate: number | null;
  is_available: boolean;
  rating_avg: number;
  rating_count: number;
  categories: WorkerCategory[];
}

export default async function WorkerProfilePage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await getServerSupabase();

  const { data } = await supabase.rpc('get_worker_public', { p_user_id: id });
  const worker = (data?.[0] ?? null) as WorkerPublic | null;

  if (!worker) {
    notFound();
  }

  const viewer = await getProfile();
  const isClient = viewer?.role === 'CLIENT';

  const categories = Array.isArray(worker.categories) ? worker.categories : [];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <Avatar name={worker.full_name} src={worker.avatar_url} size={72} />
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{worker.full_name}</h1>
              <Badge variant={worker.is_available ? 'success' : 'secondary'}>
                {worker.is_available ? 'Tersedia' : 'Tidak Tersedia'}
              </Badge>
            </div>
            {worker.hourly_rate != null ? (
              <PriceDisplay amount={worker.hourly_rate} suffix="/jam" />
            ) : null}
            <p className="text-sm text-muted-foreground">
              Radius layanan: {worker.service_radius_km} km
            </p>
          </div>
          {isClient ? (
            <Link href={buildCategoryJobHref(categories[0]?.slug)} className={buttonVariants()}>
              Buat Pekerjaan
            </Link>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Bio */}
          {worker.bio ? (
            <Card>
              <CardHeader>
                <CardTitle>Tentang</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground">{worker.bio}</p>
              </CardContent>
            </Card>
          ) : null}

          {/* Reviews */}
          <Card>
            <CardHeader>
              <CardTitle>Ulasan</CardTitle>
            </CardHeader>
            <CardContent>
              <ReviewList
                userId={worker.user_id}
                ratingAvg={Number(worker.rating_avg) || 0}
                ratingCount={worker.rating_count}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar: categories */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Kategori Layanan</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {categories.length > 0 ? (
                categories.map((c) => (
                  <Badge key={c.id} variant="secondary" data-testid="category-badge">
                    {c.name}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Belum ada kategori</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
