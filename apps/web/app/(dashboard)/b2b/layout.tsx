import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

import type { OrganizationResponse } from '@gaweanid/types';

interface B2BLayoutProps {
  children: ReactNode;
  params?: Promise<{ orgId?: string }>;
}

const B2B_NAV = [
  { href: '', label: 'Beranda' },
  { href: '/anggota', label: 'Anggota' },
  { href: '/kehadiran', label: 'Kehadiran' },
  { href: '/jadwal', label: 'Jadwal' },
  { href: '/penggajian', label: 'Penggajian' },
  { href: '/analytics', label: 'Analytics' },
  { href: '/pengaturan', label: 'Pengaturan' },
];

export default async function B2BLayout({ children }: B2BLayoutProps) {
  await requireAuth();
  const supabase = await getServerSupabase();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/masuk');

  const { data: orgs } = await supabase
    .from('organizations')
    .select('id, name, business_type')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: true });

  // If no orgs, redirect to create page (but only if not already on /b2b/buat)
  if (!orgs || orgs.length === 0) {
    redirect('/b2b/buat');
  }

  const firstOrg = orgs[0] as OrganizationResponse;

  return (
    <div className="space-y-6">
      {/* Org selector header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard Organisasi</h1>
          <p className="text-sm text-muted-foreground">Kelola organisasi dan tim Anda</p>
        </div>
        <Link
          href="/b2b/buat"
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
        >
          + Buat Organisasi
        </Link>
      </div>

      {/* Org tabs */}
      {orgs.length > 1 && (
        <div className="flex flex-wrap gap-2 border-b border-border pb-2">
          {orgs.map((org) => (
            <Link
              key={org.id}
              href={`/b2b/${org.id}`}
              className="border-2 border-ink bg-paper px-3 py-1.5 text-xs font-bold uppercase tracking-wider shadow-thin transition-all hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid"
            >
              {org.name}
            </Link>
          ))}
        </div>
      )}

      {/* Sub-nav for the first org (fallback) */}
      <nav className="flex flex-wrap gap-2 border-2 border-ink bg-paper p-2 shadow-thin">
        {B2B_NAV.map((item) => (
          <Link
            key={item.href}
            href={`/b2b/${firstOrg.id}${item.href}`}
            className="border-2 border-ink bg-paper-2 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink shadow-thin transition-all hover:-translate-y-0.5 hover:bg-saffron hover:shadow-mid"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {children}
    </div>
  );
}
