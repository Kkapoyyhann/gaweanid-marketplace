import { redirect } from 'next/navigation';
import Link from 'next/link';

import { requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { buttonVariants, Card, CardContent } from '@gaweanid/ui';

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
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-md w-full">
        <CardContent className="flex flex-col items-center gap-6 py-12 text-center">
          <div className="rounded-full bg-primary/10 p-6">
            <svg className="h-12 w-12 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
            </svg>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Kelola Bisnis Anda</h1>
            <p className="text-muted-foreground text-sm">
              Buat organisasi untuk mengelola pekerja, jadwal kehadiran, dan penggajian secara terpusat.
            </p>
          </div>
          <Link href="/b2b/buat" className={buttonVariants({ size: 'lg' })}>
            Buat Organisasi
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
