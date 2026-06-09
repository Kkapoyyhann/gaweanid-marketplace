'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

import { Avatar } from '@gaweanid/ui';

import { signOut } from '@/lib/auth/actions';

export function UserDropdown({
  name,
  email,
  avatarUrl,
}: {
  name: string;
  email: string | null;
  avatarUrl?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu pengguna"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full p-1 hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Avatar src={avatarUrl} name={name} size={32} />
        <span className="hidden text-sm font-medium md:inline">{name}</span>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Menu pengguna"
          className="absolute right-0 top-full z-50 mt-2 w-56 border-2 border-ink bg-paper shadow-mid"
        >
          <div className="border-b-2 border-ink bg-surface px-4 py-3">
            <p className="truncate text-base font-black text-ink tracking-tight">{name}</p>
            {email ? (
              <p className="truncate text-xs font-medium text-ink-soft">{email}</p>
            ) : null}
          </div>
          <div className="flex flex-col py-2">
            <Link
              role="menuitem"
              href="/profile"
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm font-bold text-ink hover:bg-ink hover:text-paper"
            >
              Profil
            </Link>
            <Link
              role="menuitem"
              href="/pengaturan"
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm font-bold text-ink hover:bg-ink hover:text-paper"
            >
              Pengaturan
            </Link>
            <form action={signOut}>
              <button
                role="menuitem"
                type="submit"
                className="block w-full px-4 py-2 text-left text-sm font-bold text-destructive hover:bg-destructive hover:text-paper"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
