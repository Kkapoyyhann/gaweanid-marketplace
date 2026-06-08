import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@gaweanid/ui';
import type { Category, Profile, WorkerCategory, WorkerProfile } from '@gaweanid/db';

import { getServerSupabase } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/auth/server';

import { ProfileEditForm } from './_components/profile-edit-form';
import { WorkerVerificationPanel } from './_components/worker-verification-panel';

export const dynamic = 'force-dynamic';

/**
 * Profile edit page (T18). Server component fetches the caller's profile,
 * worker_profile (when WORKER), worker location, and the active category list,
 * then hands them to the client form.
 */
export default async function ProfilePage() {
  await requireAuth();
  const supabase = await getServerSupabase();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single<Profile>();

  if (!profile) return null;

  let workerProfile: WorkerProfile | null = null;
  let workerCategoryIds: string[] = [];
  let workerLocation: { lat: number; lng: number } | null = null;
  let categories: Pick<Category, 'id' | 'name' | 'slug'>[] = [];

  if (profile.role === 'WORKER') {
    const { data: workerData } = await supabase
      .from('worker_profiles')
      .select(
        'id, user_id, bio, skills, service_radius_km, hourly_rate, is_available, location, rating_avg, rating_count, created_at',
      )
      .eq('user_id', user.id)
      .maybeSingle<WorkerProfile>();
    workerProfile = workerData ?? null;

    if (workerProfile) {
      const { data: linkRows } = await supabase
        .from('worker_categories')
        .select('category_id')
        .eq('worker_id', workerProfile.id)
        .returns<Pick<WorkerCategory, 'category_id'>[]>();
      workerCategoryIds = (linkRows ?? []).map((r) => r.category_id);

      // The shared get_worker_public RPC also returns lat/lng (decoded from
      // the PostGIS column), so reuse it instead of decoding here.
      const { data: publicRows } = await supabase.rpc('get_worker_public', {
        p_user_id: user.id,
      });
      const publicRow = publicRows?.[0];
      if (publicRow && publicRow.lat != null && publicRow.lng != null) {
        workerLocation = { lat: publicRow.lat, lng: publicRow.lng };
      }
    }

    const { data: categoryRows } = await supabase
      .from('categories')
      .select('id, name, slug')
      .eq('is_active', true)
      .order('name', { ascending: true })
      .returns<Pick<Category, 'id' | 'name' | 'slug'>[]>();
    categories = categoryRows ?? [];
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Profil Saya
        </h1>
        <p className="text-sm text-muted-foreground">
          Perbarui informasi akun dan profil layanan Anda.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Informasi Profil</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileEditForm
            profile={profile}
            workerProfile={workerProfile}
            workerCategoryIds={workerCategoryIds}
            workerLocation={workerLocation}
            categories={categories}
          />
        </CardContent>
      </Card>

      {profile.role === 'WORKER' ? <WorkerVerificationPanel /> : null}
    </div>
  );
}
