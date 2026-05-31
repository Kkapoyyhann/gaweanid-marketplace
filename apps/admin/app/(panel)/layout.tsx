import { requireAdmin } from '@/lib/auth';
import { Sidebar } from '../_components/sidebar';
import { Topbar } from '../_components/topbar';

/**
 * Guarded admin shell: sidebar + topbar. requireAdmin() redirects
 * unauthenticated / non-admin users to /masuk.
 */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r bg-card">
        <div className="px-4 py-4 text-lg font-bold text-primary">GaweanID</div>
        <Sidebar />
      </aside>
      <div className="flex flex-1 flex-col">
        <Topbar name={profile.full_name || 'Admin'} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
