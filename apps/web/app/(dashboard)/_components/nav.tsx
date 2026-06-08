'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { NavItem, NavIcon } from './nav-config';
import { NavIconGlyph } from './nav-icons';
import type { UserRole } from '@gaweanid/db';

function isActive(pathname: string, href: string): boolean {
  if (href === '/dashboard' || href === '/worker' || href === '/admin') {
    return pathname === href;
  }
  if (href === '/jobs') {
    return (
      pathname === '/jobs' ||
      (pathname.startsWith('/jobs/') && pathname !== '/jobs/new' && !pathname.startsWith('/jobs/new/'))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({ items, role }: { items: NavItem[]; role?: UserRole }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
      {/* Eyebrow label */}
      <p className="text-[0.65rem] font-bold uppercase tracking-widest text-ink-soft px-2 pb-2 border-b-2 border-dashed border-ink/20 mb-2">
        Menu Utama
      </p>

      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={[
              'flex items-center gap-3 px-3 py-2.5 text-sm font-bold border-2 transition-all',
              active
                ? 'bg-terracotta text-cream border-ink shadow-thin translate-x-1'
                : 'bg-transparent text-ink border-transparent hover:bg-paper-2 hover:border-ink/30 hover:translate-x-1',
            ].join(' ')}
          >
            <NavIconGlyph name={item.icon} className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
            {active && (
              <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cream" />
            )}
          </Link>
        );
      })}

      {/* CTA shortcut for CLIENT */}
      {role === 'CLIENT' && (
        <Link
          href="/jobs/new"
          className="mt-4 flex items-center justify-center gap-2 bg-terracotta text-cream border-2 border-ink px-3 py-2.5 text-sm font-bold shadow-mid hover:shadow-thin hover:translate-y-1 hover:translate-x-1 transition-all -rotate-1 hover:rotate-0"
        >
          <span className="text-base">+</span> Buat Pekerjaan
        </Link>
      )}
    </nav>
  );
}

export function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-paper md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex flex-col items-center justify-center gap-0.5 px-1 py-3 text-[10px] font-bold transition-colors border-t-4',
                  active
                    ? 'text-terracotta border-terracotta bg-paper-2'
                    : 'text-ink-soft border-transparent hover:text-ink',
                ].join(' ')}
              >
                <NavIconGlyph name={item.icon} className="h-5 w-5" />
                <span className="line-clamp-1 uppercase tracking-wide">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
