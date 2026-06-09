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
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-ink-soft mb-1 flex items-center gap-2">
          <span className="w-5 h-[2px] bg-terracotta inline-block" />
          Profil Saya
        </p>
        <h1 className="font-serif text-ink text-3xl md:text-4xl mb-2">
          Identitas <span className="brush text-ink">Pribadi</span>
        </h1>
        <p className="text-[clamp(0.9rem,1.1vw,1rem)] font-medium text-ink-soft">
          Perbarui informasi akun dan profil layanan Anda.
        </p>
      </header>

      <div className="bg-paper border-2 border-ink shadow-thick p-6 sm:p-8">
        <div className="mb-6 border-b-2 border-ink pb-4">
          <h2 className="font-serif text-2xl font-bold text-ink">Informasi Profil</h2>
        </div>
        <div>
          <ProfileEditForm
            profile={profile}
            workerProfile={workerProfile}
            workerCategoryIds={workerCategoryIds}
            workerLocation={workerLocation}
            categories={categories}
          />
        </div>
      </div>

      {profile.role === 'WORKER' ? <WorkerVerificationPanel /> : null}
    </div>
  );
}
