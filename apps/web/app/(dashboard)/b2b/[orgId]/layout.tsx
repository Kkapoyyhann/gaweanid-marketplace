import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { requireAuth } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { OrgSwitcher } from './_components/org-switcher';

export const dynamic = 'force-dynamic';

const NAV_ITEMS = [
  { href: '', label: 'Beranda', emoji: '🏠' },
  { href: '/anggota', label: 'Anggota', emoji: '👥' },
  { href: '/kehadiran', label: 'Kehadiran', emoji: '🕐' },
  { href: '/jadwal', label: 'Jadwal', emoji: '📅' },
  { href: '/penggajian', label: 'Penggajian', emoji: '💰' },
  { href: '/analytics', label: 'Analytics', emoji: '📊' },
  { href: '/pengaturan', label: 'Pengaturan', emoji: '⚙️' },
];

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  cleaning_service: 'Jasa Kebersihan',
  construction: 'Konstruksi',
  maintenance: 'Pemeliharaan',
  catering: 'Katering',
  other: 'Lainnya',
};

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

  return (
    <div className="flex gap-6">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col gap-4 w-60 shrink-0">
        {/* Org header card */}
        <div className="border-4 border-ink bg-paper shadow-mid p-4 space-y-3">
          <p className="text-[10px] font-black uppercase tracking-widest text-ink-soft">Organisasi</p>
          <OrgSwitcher orgs={allOrgs ?? []} currentOrgId={orgId} />
          <div className="border-t-2 border-ink pt-2">
            <span className="inline-block border-2 border-ink bg-saffron px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-ink">
              {BUSINESS_TYPE_LABELS[org.business_type] ?? 'Organisasi'}
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="border-4 border-ink bg-paper shadow-mid overflow-hidden">
          {NAV_ITEMS.map((item, idx) => (
            <Link
              key={item.href}
              href={`/b2b/${orgId}${item.href}`}
              className={`flex items-center gap-3 px-4 py-3 text-sm font-bold text-ink transition-all hover:bg-terracotta hover:text-cream ${idx !== NAV_ITEMS.length - 1 ? 'border-b-2 border-ink' : ''}`}
            >
              <span className="text-base">{item.emoji}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/b2b/buat"
          className="border-2 border-ink bg-paper px-4 py-2 text-xs font-black uppercase tracking-widest text-ink shadow-thin text-center transition-all hover:bg-terracotta hover:text-cream hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5"
        >
          + Organisasi Baru
        </Link>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
