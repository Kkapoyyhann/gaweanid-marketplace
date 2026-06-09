'use client';

import React from 'react';
import Link from 'next/link';
import { useUser } from '@/lib/auth/client';

const CLIENT_SIGNUP_HREF = '/daftar?role=CLIENT&next=/jobs/new';

export function CtaLink({
  href,
  variant,
  children,
  className = '',
}: {
  href: string;
  variant: 'primary' | 'outline' | 'ghost';
  children: React.ReactNode;
  className?: string;
}) {
  const baseStyles =
    'inline-flex min-h-[48px] px-6 items-center justify-center gap-2 rounded-sm font-bold text-[0.95rem] border-2 border-ink transition-all active:translate-y-[3px] active:translate-x-[3px] active:shadow-[1px_1px_0_var(--ink)] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[2px_2px_0_var(--ink)] shadow-mid';
  const styles = {
    primary: 'bg-terracotta text-cream',
    outline: 'bg-paper text-ink',
    ghost:
      'border-transparent shadow-none hover:shadow-none hover:translate-y-0 hover:translate-x-0 active:translate-y-0 active:translate-x-0 active:scale-95 bg-transparent text-ink hover:text-terracotta',
  };

  return (
    <Link href={href} className={`${baseStyles} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function SiteHeader() {
  const { user, loading } = useUser();

  return (
    <header className="sticky top-4 z-40 px-4 md:px-8 lg:px-12">
      <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between px-6 rounded-pill bg-paper border-2 border-ink shadow-mid">
        <Link
          href="/"
          className="text-2xl font-serif font-black tracking-tighter text-ink flex items-center gap-2"
        >
          <span className="w-8 h-8 rounded-full bg-terracotta text-cream flex items-center justify-center text-sm border-2 border-ink shadow-thin -rotate-6">
            ✦
          </span>
          Gawean<span className="text-terracotta">ID</span>
        </Link>
        <nav className="hidden items-center gap-8 text-[0.95rem] font-bold text-ink md:flex">
          <Link href="/#kategori" className="relative group hover:text-terracotta transition-colors">
            Kategori
            <span className="absolute -bottom-1 left-0 w-full h-[3px] bg-saffron origin-left scale-x-0 transition-transform group-hover:scale-x-100" />
          </Link>
          <Link href="/#cara-kerja" className="relative group hover:text-terracotta transition-colors">
            Proses
            <span className="absolute -bottom-1 left-0 w-full h-[3px] bg-saffron origin-left scale-x-0 transition-transform group-hover:scale-x-100" />
          </Link>
          <Link href="/panduan" className="relative group hover:text-terracotta transition-colors">
            Panduan
            <span className="absolute -bottom-1 left-0 w-full h-[3px] bg-saffron origin-left scale-x-0 transition-transform group-hover:scale-x-100" />
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          {loading ? (
            /* Skeleton — prevents layout shift while session loads */
            <>
              <div className="h-10 w-20 rounded-sm bg-ink/10 animate-pulse" />
              <div className="h-10 w-24 rounded-sm bg-ink/10 animate-pulse hidden sm:block" />
            </>
          ) : user ? (
            /* Logged-in state — show dashboard link with avatar initial */
            <CtaLink href="/dashboard" variant="primary" className="gap-2">
              <span className="w-7 h-7 rounded-full bg-cream text-terracotta flex items-center justify-center text-xs font-black border-2 border-cream/60 leading-none">
                {(user.email ?? 'U').charAt(0).toUpperCase()}
              </span>
              Dashboard
            </CtaLink>
          ) : (
            /* Logged-out state — original buttons */
            <>
              <CtaLink href="/masuk" variant="ghost">
                Masuk
              </CtaLink>
              <CtaLink href={CLIENT_SIGNUP_HREF} variant="primary" className="hidden sm:inline-flex">
                Daftar
              </CtaLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-ink bg-paper-2 mt-12 relative z-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-8 lg:px-12 py-20 flex flex-col md:flex-row justify-between items-start gap-16">
        <div className="max-w-md">
          <h2 className="font-serif text-ink leading-[1.05]">
            Saatnya bekerja dengan cara <span className="brush text-ink">baru.</span>
          </h2>
          <CtaLink href={CLIENT_SIGNUP_HREF} variant="primary" className="mt-10">
            Mulai Sekarang
          </CtaLink>
        </div>

        <div className="flex gap-16 text-[0.95rem] font-bold">
          <div className="flex flex-col gap-4">
            <p className="font-serif text-xl text-ink mb-2">Platform</p>
            <a href="#kategori" className="text-ink-soft hover:text-terracotta">
              Layanan
            </a>
            <a href="#cara-kerja" className="text-ink-soft hover:text-terracotta">
              Proses
            </a>
          </div>
          <div className="flex flex-col gap-4">
            <p className="font-serif text-xl text-ink mb-2">Legal</p>
            <Link href="/privasi" className="text-ink-soft hover:text-terracotta">
              Privasi
            </Link>
            <Link href="/ketentuan" className="text-ink-soft hover:text-terracotta">
              Ketentuan
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t-2 border-ink py-6 text-center text-sm font-bold text-ink-soft bg-paper">
        © {new Date().getFullYear()} GaweanID.
      </div>
    </footer>
  );
}
