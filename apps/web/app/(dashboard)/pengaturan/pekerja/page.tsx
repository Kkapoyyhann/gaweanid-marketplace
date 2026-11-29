import { redirect } from 'next/navigation';
import Link from 'next/link';

import { Card, CardContent, CardHeader, CardTitle, buttonVariants } from '@gaweanid/ui';
import type { Category, WorkerProfile } from '@gaweanid/db';

import { getProfile } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { WorkerSettingsForm } from './_components/worker-settings-form';

/**
 * /pengaturan/pekerja — Worker-specific settings (T14/T15 surface).
 * WORKER role only. Edits bio, skills, categories, radius, hourly_rate.
 * Backed by PUT /api/workers/me.
 */
export default async function PengaturanPekerjaPage() {
  const profile = await getProfile();
  if (!profile) redirect('/masuk');
  if (profile.role !== 'WORKER') redirect('/pengaturan');

  const supabase = await getServerSupabase();

  const { data: worker } = await supabase
    .from('worker_profiles')
    .select('id, bio, skills, service_radius_km, hourly_rate')
    .eq('user_id', profile.id)
    .maybeSingle<Pick<WorkerProfile, 'id' | 'bio' | 'skills' | 'service_radius_km' | 'hourly_rate'>>();

  const { data: workerPublic } = await supabase.rpc('get_worker_public', { p_user_id: profile.id }).single();

  const { data: allCategories } = await supabase
    .from('categories')
    .select('id, name, slug, is_active')
    .eq('is_active', true)
    .order('name', { ascending: true });

  let myCategoryIds: string[] = [];
  if (worker?.id) {
    const { data: links } = await supabase
      .from('worker_categories')
      .select('category_id')
      .eq('worker_id', worker.id);
    myCategoryIds = (links ?? []).map((l) => l.category_id);
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Profil Pekerja</h1>
        <p className="text-sm text-muted-foreground">
          Atur kategori layanan, radius kerja, dan tarif yang ditampilkan ke klien.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Detail Pekerja</CardTitle>
        </CardHeader>
        <CardContent>
          {!worker ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Anda belum melengkapi onboarding pekerja. Lengkapi profil, kategori,
                lokasi layanan, dan tarif terlebih dahulu.
              </p>
              <Link href="/profile" className={buttonVariants()}>
                Lengkapi Profil Pekerja
              </Link>
            </div>
          ) : (
            <WorkerSettingsForm
              initial={{
                bio: worker.bio ?? '',
                skills: worker.skills ?? [],
                service_radius_km: worker.service_radius_km ?? 5,
                hourly_rate: worker.hourly_rate ?? null,
                category_ids: myCategoryIds,
                location: workerPublic && workerPublic.lat != null && workerPublic.lng != null
                  ? { lat: workerPublic.lat, lng: workerPublic.lng }
                  : null,
                address_text: profile.address ?? null,
              }}
              categories={(allCategories ?? []) as Pick<Category, 'id' | 'name' | 'slug'>[]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
