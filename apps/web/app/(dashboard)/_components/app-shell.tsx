'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import type { Profile } from '@gaweanid/db';

import { bottomTabItemsForRole, navItemsForRole } from './nav-config';
import { BottomNav, SidebarNav } from './nav';
import { UserDropdown } from './user-dropdown';
import { Avatar } from '@gaweanid/ui';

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
  const homeHref = '/';

  return (
    <div
      className="min-h-screen flex font-sans text-ink relative"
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
      {/* Sidebar - left side column */}
      <aside className="hidden md:flex flex-col w-60 h-screen sticky top-0 border-r-2 border-ink bg-paper shrink-0 z-50">
        {/* Logo at the top of the sidebar */}
        <div className="h-[72px] border-b-2 border-ink px-5 flex items-center bg-paper">
          <Link
            href={homeHref}
            className="text-xl font-serif font-black tracking-tighter text-ink flex items-center gap-2"
          >
            <span className="w-7 h-7 rounded-full bg-terracotta text-cream flex items-center justify-center text-xs border-2 border-ink shadow-thin -rotate-6">
              ✦
            </span>
            Gawean<span className="text-terracotta">ID</span>
          </Link>
        </div>

        {/* Navigation list */}
        <div className="flex-1 p-4 overflow-y-auto">
          <SidebarNav items={items} role={profile.role} />
        </div>

        {/* User chip at bottom */}
        <div className="p-4 border-t-2 border-ink bg-paper-2">
          <Link
            href="/profile"
            className="w-full flex items-center gap-3 p-3 bg-cream border-2 border-ink rounded-md shadow-mid hover:shadow-thin hover:translate-x-[2px] hover:translate-y-[2px] transition-all duration-200 group"
          >
            <div className="relative shrink-0">
              <Avatar
                src={profile.avatar_url}
                name={profile.full_name}
                size={38}
                className="border-2 border-ink bg-paper-2 shadow-thin"
              />
              <span className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full border border-ink flex items-center justify-center text-[10px] font-black bg-terracotta text-cream shadow-thin">
                {profile.role === 'WORKER' ? '⚙' : '✦'}
              </span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <span className="block text-[9px] font-black uppercase tracking-widest text-terracotta mb-0.5">
                {profile.role === 'WORKER' ? 'Pekerja' : 'Klien'}
              </span>
              <p className="text-xs font-black text-ink truncate group-hover:text-terracotta transition-colors">
                {profile.full_name}
              </p>
              {email && (
                <p className="text-[10px] text-ink-soft truncate font-mono mt-0.5">
                  {email}
                </p>
              )}
            </div>
            <span className="text-ink-soft group-hover:text-ink font-bold text-sm transition-transform group-hover:translate-x-0.5 self-center">
              →
            </span>
          </Link>
        </div>
      </aside>

      {/* Right side container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Sticky navbar — matches landing page pill header */}
        <header className="sticky top-3 z-40 px-4 md:px-8">
          <div className="mx-auto flex h-[64px] w-full items-center justify-between px-5 rounded-[999px] bg-paper border-2 border-ink shadow-mid">
            {/* On mobile, show the logo since the sidebar is hidden */}
            <Link
              href={homeHref}
              className="md:hidden text-xl font-serif font-black tracking-tighter text-ink flex items-center gap-2"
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

        {/* Main Content Area */}
        <div className="flex-1 px-4 py-8 md:px-8 max-w-[1280px] w-full mx-auto">
          <main className="min-w-0 flex-1 pb-28 md:pb-10">{children}</main>
        </div>
      </div>

      <BottomNav items={bottomItems} />
    </div>
  );
}
