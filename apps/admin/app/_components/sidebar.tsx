'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Badge, cn } from '@gaweanid/ui';

type NavItem = {
  href: string;
  label: string;
  badgeKey?: string;
};

const NAV: NavItem[] = [
  { href: '/', label: 'Dashboard' },
  { href: '/pengguna', label: 'Pengguna' },
  { href: '/pekerjaan', label: 'Pekerjaan' },
  { href: '/kategori', label: 'Kategori' },
  { href: '/sengketa', label: 'Sengketa', badgeKey: 'disputes' },
  { href: '/verifikasi', label: 'Verifikasi', badgeKey: 'verifications' },
  { href: '/analytics', label: 'Analytics' },
  { href: '/pengaturan', label: 'Pengaturan' },
];

export function Sidebar({ badges }: { badges?: Record<string, number> }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-4">
      {NAV.map((item) => {
        const active =
          item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        const count = item.badgeKey ? badges?.[item.badgeKey] : undefined;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors',
              active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
            )}
          >
            <span>{item.label}</span>
            {count && count > 0 ? (
              <Badge variant={active ? 'secondary' : 'destructive'}>
                {count > 99 ? '99+' : count}
              </Badge>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
