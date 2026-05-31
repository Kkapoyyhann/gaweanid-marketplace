'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@gaweanid/ui';

const NAV = [
  { href: '/', label: 'Dashboard' },
  { href: '/pengguna', label: 'Pengguna' },
  { href: '/pekerjaan', label: 'Pekerjaan' },
  { href: '/kategori', label: 'Kategori' },
  { href: '/pengaturan', label: 'Pengaturan' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-4">
      {NAV.map((item) => {
        const active =
          item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'rounded-md px-3 py-2 text-sm font-medium transition-colors',
              active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
