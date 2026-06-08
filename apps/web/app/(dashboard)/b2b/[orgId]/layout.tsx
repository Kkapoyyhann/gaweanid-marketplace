import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const NAV_ITEMS = [
  { href: '', label: 'Beranda', icon: 'home' },
  { href: '/anggota', label: 'Anggota', icon: 'users' },
  { href: '/kehadiran', label: 'Kehadiran', icon: 'clock' },
  { href: '/jadwal', label: 'Jadwal', icon: 'calendar' },
  { href: '/penggajian', label: 'Penggajian', icon: 'wallet' },
  { href: '/analytics', label: 'Analytics', icon: 'bar-chart' },
  { href: '/pengaturan', label: 'Pengaturan', icon: 'settings' },
];

export default async function B2BLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgId: string }>;
}) {
  await requireAuth();
  const { orgId } = await params;
  const supabase = await getServerSupabase();

  const { data: org } = await supabase
    .from('organizations')
    .select('id, name, business_type')
    .eq('id', orgId)
    .single();

  if (!org) notFound();

  const { data: allOrgs } = await supabase
    .from('organizations')
    .select('id, name')
    .order('created_at', { ascending: true });

  const BUSINESS_TYPE_LABELS: Record<string, string> = {
    cleaning_service: 'Jasa Kebersihan',
    construction: 'Konstruksi',
    maintenance: 'Pemeliharaan',
    catering: 'Katering',
    other: 'Lainnya',
  };

  return (
    <div className="flex gap-6">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col gap-4 w-56 shrink-0">
        {/* Org Switcher */}
        <div className="rounded-lg border bg-card p-3 space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">Organisasi</p>
          <select
            defaultValue={orgId}
            onChange={(e) => { window.location.href = `/b2b/${e.target.value}`; }}
            className="w-full rounded-none border-2 border-ink bg-paper px-2 py-1.5 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
          >
            {(allOrgs ?? []).map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground px-1">
            {BUSINESS_TYPE_LABELS[org.business_type] ?? 'Organisasi'}
          </p>
        </div>

        {/* Nav */}
        <nav className="rounded-lg border bg-card p-2 space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={`/b2b/${orgId}${item.href}`}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <span className="text-base">{getNavIcon(item.icon)}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/b2b/buat"
          className="text-xs text-primary hover:underline px-1"
        >
          + Buat organisasi baru
        </Link>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}

function getNavIcon(icon: string) {
  const icons: Record<string, string> = {
    home: '🏠', users: '👥', clock: '🕐', calendar: '📅',
    wallet: '💰', 'bar-chart': '📊', settings: '⚙️',
  };
  return icons[icon] ?? '•';
}
