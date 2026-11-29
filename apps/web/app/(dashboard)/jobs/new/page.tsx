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
    <div className="space-y-12">
      <header className="relative mt-6">
        <div className="bg-indigo border-2 border-ink shadow-thick rounded-[18px] px-6 py-8 sm:px-10 sm:py-10 relative z-30 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          {/* Scalloped top border (covers top border line) */}
          <div 
            className="absolute left-0 right-0 -top-[1px] h-[18px] -translate-y-full z-20"
            style={{
              backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 18' preserveAspectRatio='none'><path d='M0 0 Q10 18 20 0 T40 0 V18 H0 Z' fill='%231F3A8A'/></svg>\")",
              backgroundRepeat: 'repeat-x',
              backgroundSize: '40px 18px'
            }}
          />
          
          <div className="relative z-10">
            <p className="text-xs font-bold uppercase tracking-widest text-saffron mb-3 flex items-center gap-2">
              <span className="w-6 h-[3px] bg-saffron inline-block" />
              Posting Pekerjaan
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold mb-3 leading-tight text-cream">
              Buat Pekerjaan Baru
            </h1>
            <p className="text-sm font-medium text-cream/90 max-w-md">
              Jelaskan kebutuhan Anda agar pekerja yang tepat bisa membantu.
            </p>
          </div>
          
          <div className="relative z-10 self-start sm:self-auto mt-2 sm:mt-0">
            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 bg-paper text-ink border-2 border-ink px-8 py-3.5 font-bold text-xs uppercase tracking-wider shadow-mid hover:shadow-none hover:translate-y-1 hover:translate-x-1 transition-all"
            >
              Batal
            </Link>
          </div>
        </div>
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
