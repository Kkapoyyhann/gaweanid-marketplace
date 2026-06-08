import Link from 'next/link';
import { redirect } from 'next/navigation';

import { buttonVariants } from '@gaweanid/ui';

import { getProfile, requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

import {
  JobPostingForm,
  type JobPostingFormCategory,
} from '../_components/job-posting-form';

export const dynamic = 'force-dynamic';

/**
 * Job posting page (T17 part B). CLIENT role only — workers/admins are bounced
 * back to the listing. The form itself is a client component; we fetch the
 * category list here on the server and pass it down as props.
 */
export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  await requireAuth();
  const profile = await getProfile();

  if (!profile) {
    redirect('/masuk');
  }

  if (profile.role !== 'CLIENT') {
    redirect('/jobs');
  }

  const supabase = await getServerSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    return (
      <div className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Posting Pekerjaan</h1>
        </header>
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Gagal memuat kategori. Silakan coba lagi nanti.
        </div>
      </div>
    );
  }

  const categories: JobPostingFormCategory[] = (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
  }));
  const sp = await searchParams;
  const requestedCategory = sp.category?.trim();
  const initialCategoryId = categories.find(
    (c) => c.id === requestedCategory || c.slug === requestedCategory
  )?.id;

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b-2 border-ink pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-ink-soft mb-1 flex items-center gap-2">
            <span className="w-5 h-[2px] bg-terracotta inline-block" />
            Posting Pekerjaan
          </p>
          <h1 className="font-serif text-ink mb-1">
            Buat Pekerjaan <span className="brush text-ink">Baru</span>
          </h1>
          <p className="text-sm font-medium text-ink-soft">
            Jelaskan kebutuhan Anda agar pekerja yang tepat bisa membantu.
          </p>
        </div>
        <Link
          href="/jobs"
          className="inline-flex items-center gap-2 bg-transparent text-ink border-2 border-ink px-6 py-2.5 font-bold text-xs uppercase tracking-wider shadow-thin hover:shadow-mid hover:-translate-y-0.5 transition-all self-start sm:self-auto"
        >
          Batal
        </Link>
      </header>

      {categories.length === 0 ? (
        <div className="rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Belum ada kategori tersedia. Silakan hubungi admin.
        </div>
      ) : (
        <JobPostingForm categories={categories} initialCategoryId={initialCategoryId} />
      )}
    </div>
  );
}
