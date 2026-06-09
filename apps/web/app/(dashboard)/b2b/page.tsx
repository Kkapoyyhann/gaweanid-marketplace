import { redirect } from 'next/navigation';
import Link from 'next/link';

import { requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function B2BIndexPage() {
  await requireAuth();
  const supabase = await getServerSupabase();

  const { data: orgs } = await supabase
    .from('organizations')
    .select('id')
    .order('created_at', { ascending: true })
    .limit(1);

  if (orgs && orgs.length > 0) {
    redirect(`/b2b/${orgs[0]!.id}`);
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-md border-4 border-ink bg-paper shadow-thick p-10 space-y-8 text-center">
        {/* Icon */}
        <div className="mx-auto w-20 h-20 border-4 border-ink bg-terracotta shadow-mid flex items-center justify-center">
          <svg className="h-10 w-10 text-cream" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
          </svg>
        </div>

        <div className="space-y-3">
          <h1 className="font-serif text-3xl font-black text-ink">Kelola Bisnis Anda</h1>
          <p className="text-sm text-ink-soft leading-relaxed">
            Buat organisasi untuk mengelola pekerja, jadwal kehadiran, dan penggajian secara terpusat.
          </p>
        </div>

        <Link
          href="/b2b/buat"
          className="inline-block w-full border-4 border-ink bg-terracotta px-6 py-3 text-sm font-black uppercase tracking-widest text-cream shadow-mid transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none"
        >
          + Buat Organisasi
        </Link>
      </div>
    </div>
  );
}
