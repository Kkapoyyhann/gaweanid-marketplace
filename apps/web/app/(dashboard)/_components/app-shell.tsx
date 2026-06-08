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
    <div
      className="min-h-screen font-sans text-ink overflow-x-hidden relative"
      style={{
        backgroundImage: [
          'radial-gradient(circle at 1px 1px, rgba(42, 27, 18, 0.09) 1px, transparent 0)',
          'radial-gradient(ellipse at 92% 0%, rgba(242, 162, 60, 0.14), transparent 38%)',
          'radial-gradient(ellipse at 0% 100%, rgba(31, 58, 138, 0.07), transparent 42%)',
        ].join(', '),
        backgroundSize: '22px 22px, auto, auto',
        backgroundAttachment: 'fixed, scroll, scroll',
        backgroundColor: '#FBF3E2',
      }}
    >
      {/* Sticky navbar — matches landing page pill header */}
      <header className="sticky top-3 z-40 px-4 md:px-8">
        <div className="mx-auto flex h-[64px] w-full max-w-[1280px] items-center justify-between px-5 rounded-[999px] bg-paper border-2 border-ink shadow-mid">
          <Link
            href={homeHref}
            className="text-xl font-serif font-black tracking-tighter text-ink flex items-center gap-2"
          >
            <span className="w-7 h-7 rounded-full bg-terracotta text-cream flex items-center justify-center text-xs border-2 border-ink shadow-thin -rotate-6">
              ✦
            </span>
            Gawean<span className="text-terracotta">ID</span>
          </Link>

          {/* Desktop nav shortcut links */}
          <nav className="hidden md:flex items-center gap-6 text-[0.85rem] font-bold text-ink">
            {items.slice(0, 3).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-terracotta transition-colors relative group"
              >
                {item.label}
                <span className="absolute -bottom-0.5 left-0 w-full h-[2px] bg-saffron origin-left scale-x-0 transition-transform group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>

          <UserDropdown
            name={profile.full_name}
            email={email}
            avatarUrl={profile.avatar_url}
          />
        </div>
      </header>

      {/* Body layout: sidebar + main */}
      <div className="mx-auto flex max-w-[1280px] gap-8 px-4 py-8 md:px-8">
        {/* Sidebar */}
        <aside className="sticky top-24 hidden h-[calc(100vh-6rem)] w-52 shrink-0 md:flex flex-col gap-3">
          <div className="flex-1 border-2 border-ink bg-paper shadow-mid p-3 overflow-y-auto">
            <SidebarNav items={items} role={profile.role} />
          </div>
          {/* User chip at bottom */}
          <div className="border-2 border-ink bg-paper-2 px-3 py-2 shadow-thin">
            <p className="text-xs font-bold uppercase tracking-widest text-ink-soft truncate">
              {profile.role === 'WORKER' ? '⚙ Pekerja' : '✦ Klien'}
            </p>
            <p className="text-sm font-bold text-ink truncate">{profile.full_name}</p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 pb-28 md:pb-10">{children}</main>
      </div>

      <BottomNav items={bottomItems} />
    </div>
  );
}
