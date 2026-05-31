import Link from 'next/link';
import type { ReactNode } from 'react';

import type { Profile } from '@gaweanid/db';

import { bottomTabItemsForRole, navItemsForRole } from './nav-config';
import { BottomNav, SidebarNav } from './nav';
import { UserDropdown } from './user-dropdown';

export function AppShell({
  profile,
  email,
  children,
}: {
  profile: Profile;
  email: string | null;
  children: ReactNode;
}) {
  const items = navItemsForRole(profile.role);
  const bottomItems = bottomTabItemsForRole(profile.role);
  const homeHref =
    profile.role === 'WORKER'
      ? '/dashboard/pekerja'
      : profile.role === 'ADMIN'
        ? '/admin'
        : '/dashboard';

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={homeHref}
              className="text-lg font-semibold tracking-tight text-primary"
            >
              GaweanID
            </Link>
          </div>
          <UserDropdown
            name={profile.full_name}
            email={email}
            avatarUrl={profile.avatar_url}
          />
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 md:px-6">
        <aside className="sticky top-20 hidden h-[calc(100vh-5rem)] w-56 shrink-0 md:block">
          <SidebarNav items={items} />
        </aside>

        <main className="min-w-0 flex-1 pb-24 md:pb-8">{children}</main>
      </div>

      <BottomNav items={bottomItems} />
    </div>
  );
}
