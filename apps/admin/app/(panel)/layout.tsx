import { requireAdmin } from '@/lib/auth';
import { Sidebar } from '../_components/sidebar';
import { Topbar } from '../_components/topbar';

/**
 * Guarded admin shell: sidebar + topbar. requireAdmin() redirects
 * unauthenticated / non-admin users to /masuk. Badge counts (disputes open,
 * verifications pending) are fetched server-side to show inline count bubbles.
 */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();

  // Fetch badge counts — failures are silently ignored so they never break the shell.
  const WEB_ORIGIN = process.env.NEXT_PUBLIC_WEB_ORIGIN ?? 'http://localhost:3000';
  const badges: Record<string, number> = {};

  try {
    const [disputesRes, verificationsRes] = await Promise.allSettled([
      fetch(`${WEB_ORIGIN}/api/disputes?status=open&limit=1&offset=0`, {
        cache: 'no-store',
        headers: { 'x-admin-server': '1' },
      }),
      fetch(`${WEB_ORIGIN}/api/verification/queue?status=pending&limit=1&page=1`, {
        cache: 'no-store',
        headers: { 'x-admin-server': '1' },
      }),
    ]);

    if (disputesRes.status === 'fulfilled' && disputesRes.value.ok) {
      const json = await disputesRes.value.json().catch(() => null);
      // The disputes list endpoint returns { data, limit, offset } without total count.
      // We use the list length as a rough indicator (capped at 20 by default query).
      if (Array.isArray(json?.data)) badges.disputes = json.data.length;
    }

    if (verificationsRes.status === 'fulfilled' && verificationsRes.value.ok) {
      const json = await verificationsRes.value.json().catch(() => null);
      if (typeof json?.meta?.total === 'number') badges.verifications = json.meta.total;
    }
  } catch {
    // badge fetch failure must never crash the layout
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r bg-card">
        <div className="px-4 py-4 text-lg font-bold text-primary">GaweanID</div>
        <Sidebar badges={badges} />
      </aside>
      <div className="flex flex-1 flex-col">
        <Topbar name={profile.full_name || 'Admin'} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
