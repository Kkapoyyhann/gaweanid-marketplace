import Link from 'next/link';

import {
  CalendarIcon,
  CategoryIconName,
  CATEGORY_ICONS,
  CheckCircleIcon,
  SearchIcon,
  StarIcon,
} from './_components/landing-icons';

/**
 * Mirrors the seed data in packages/db/seed/index.ts so the landing page
 * is reliable before the categories API exists. Once T16 ships, this list
 * will be replaced with a server-side fetch from /api/categories.
 */
const CATEGORIES: { name: string; slug: string; icon: CategoryIconName; description: string }[] = [
  {
    name: 'Servis AC',
    slug: 'servis-ac',
    icon: 'snowflake',
    description: 'Perawatan & perbaikan pendingin ruangan',
  },
  {
    name: 'Pipa & Ledeng',
    slug: 'pipa-ledeng',
    icon: 'wrench',
    description: 'Instalasi pipa, keran, dan saluran air',
  },
  {
    name: 'Listrik',
    slug: 'listrik',
    icon: 'zap',
    description: 'Instalasi & perbaikan kelistrikan',
  },
  {
    name: 'Kebersihan',
    slug: 'kebersihan',
    icon: 'sparkles',
    description: 'Bersih-bersih rumah, kantor, kos',
  },
  {
    name: 'Tukang Bangunan',
    slug: 'tukang-bangunan',
    icon: 'hammer',
    description: 'Renovasi & konstruksi rumah',
  },
  {
    name: 'Cat & Finishing',
    slug: 'cat-finishing',
    icon: 'paintbrush',
    description: 'Pengecatan dinding & finishing',
  },
  {
    name: 'Taman & Landscape',
    slug: 'taman-landscape',
    icon: 'leaf',
    description: 'Perawatan taman & penataan lanskap',
  },
  {
    name: 'Pindahan',
    slug: 'pindahan',
    icon: 'truck',
    description: 'Angkut & pindahan barang',
  },
];

const HOW_IT_WORKS = [
  {
    Icon: SearchIcon,
    title: 'Cari',
    body: 'Pilih kategori jasa yang Anda butuhkan dan lihat pekerja terpercaya di sekitar.',
  },
  {
    Icon: CalendarIcon,
    title: 'Pesan',
    body: 'Atur jadwal, sepakati harga, dan pesan langsung lewat aplikasi.',
  },
  {
    Icon: CheckCircleIcon,
    title: 'Selesai',
    body: 'Bayar setelah pekerjaan beres, lalu beri ulasan untuk membantu pengguna lain.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Dewi A.',
    role: 'Klien — Jakarta',
    rating: 5,
    quote:
      'Cari teknisi AC jam 7 malam, jam 9 sudah selesai. Harganya jelas, tukangnya ramah. Sangat membantu.',
  },
  {
    name: 'Rian P.',
    role: 'Klien — Bandung',
    rating: 5,
    quote:
      'Renovasi dapur saya selesai tepat waktu. Tukangnya sudah terverifikasi, jadi tidak perlu khawatir.',
  },
  {
    name: 'Bu Sari',
    role: 'Pekerja — Surabaya',
    rating: 5,
    quote:
      'Sejak gabung GaweanID, jadwal saya selalu penuh. Pembayaran cepat dan klien jelas alamatnya.',
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <CategoryShowcase />
        <Testimonials />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-xl font-bold tracking-tight text-primary">
          GaweanID
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="#cara-kerja" className="hover:text-foreground">
            Cara Kerja
          </a>
          <a href="#kategori" className="hover:text-foreground">
            Kategori
          </a>
          <a href="#testimoni" className="hover:text-foreground">
            Testimoni
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <CtaLink href="/masuk" variant="ghost" size="sm">
            Masuk
          </CtaLink>
          <CtaLink href="/daftar" variant="default" size="sm">
            Daftar
          </CtaLink>
        </div>
      </div>
    </header>
  );
}

/**
 * Internal helper: render a CTA that uses the shared Button styles but is
 * a real anchor tag. The shared Button component renders <button>; we wrap
 * it with Link to keep semantics + prefetching.
 */
function CtaLink({
  href,
  variant,
  size = 'lg',
  children,
  className,
}: {
  href: string;
  variant: 'default' | 'accent' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  children: React.ReactNode;
  className?: string;
}) {
  const styles: Record<typeof variant, string> = {
    default: 'bg-primary text-primary-foreground hover:bg-primary-700',
    accent: 'bg-accent text-accent-foreground hover:bg-accent-600',
    outline: 'border border-input bg-background hover:bg-muted',
    ghost: 'hover:bg-muted',
  };
  const sizes: Record<typeof size, string> = {
    default: 'h-10 px-4',
    sm: 'h-9 px-3 text-sm',
    lg: 'h-11 px-8 text-base',
  };
  return (
    <Link
      href={href}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        styles[variant],
        sizes[size],
        className ?? '',
      ].join(' ')}
    >
      {children}
    </Link>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border bg-gradient-to-br from-primary-50 via-white to-accent-50">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
        <div className="flex flex-col justify-center">
          <p className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-primary-100 px-3 py-1 text-xs font-medium text-primary-800">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            Marketplace jasa informal Indonesia
          </p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl md:text-6xl">
            Temukan Jasa Terpercaya di{' '}
            <span className="text-primary">Sekitarmu</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Hubungkan dengan tukang, teknisi, dan pekerja terverifikasi di kota Anda.
            Cepat, aman, dan harga jelas dari awal.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <CtaLink href="/daftar" variant="default">
              Cari Jasa
            </CtaLink>
            <CtaLink href="/daftar" variant="accent">
              Daftar Jadi Pekerja
            </CtaLink>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircleIcon className="h-4 w-4 text-primary" />
              Pekerja terverifikasi
            </li>
            <li className="flex items-center gap-2">
              <CheckCircleIcon className="h-4 w-4 text-primary" />
              Harga transparan
            </li>
            <li className="flex items-center gap-2">
              <CheckCircleIcon className="h-4 w-4 text-primary" />
              Bahasa Indonesia
            </li>
          </ul>
        </div>
        <HeroIllustration />
      </div>
    </section>
  );
}

function HeroIllustration() {
  return (
    <div className="relative hidden md:block">
      <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/10 to-accent/10" />
      <div className="relative grid h-full grid-cols-2 gap-4 p-6">
        {CATEGORIES.slice(0, 4).map(({ name, icon }) => {
          const IconComp = CATEGORY_ICONS[icon];
          return (
            <div
              key={name}
              className="flex flex-col items-start justify-end gap-3 rounded-2xl border border-border bg-white p-5 shadow-sm"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary">
                <IconComp className="h-6 w-6" />
              </span>
              <span className="text-sm font-semibold text-foreground">{name}</span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <StarIcon className="h-3.5 w-3.5 text-accent" />
                4.9 · pekerja terdekat
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HowItWorks() {
  return (
    <section id="cara-kerja" className="border-b border-border py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            Cara Kerja
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Tiga langkah selesai
          </h2>
          <p className="mt-4 text-muted-foreground">
            Dari cari pekerja sampai pekerjaan beres, semua di satu aplikasi.
          </p>
        </div>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map(({ Icon, title, body }, idx) => (
            <li
              key={title}
              className="relative flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-muted-foreground">
                  Langkah {idx + 1}
                </span>
              </div>
              <h3 className="text-xl font-semibold text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function CategoryShowcase() {
  return (
    <section id="kategori" className="border-b border-border bg-muted/40 py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            Kategori
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Layanan paling sering dipakai
          </h2>
          <p className="mt-4 text-muted-foreground">
            Delapan kategori untuk kebutuhan rumah, kantor, dan acara Anda.
          </p>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {CATEGORIES.map(({ name, slug, icon, description }) => {
            const IconComp = CATEGORY_ICONS[icon];
            return (
              <li key={slug}>
                <Link
                  href="/daftar"
                  className="group flex h-full flex-col items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary hover:bg-primary-50"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-100 text-primary group-hover:bg-primary group-hover:text-primary-foreground">
                    <IconComp className="h-5 w-5" />
                  </span>
                  <span className="text-base font-semibold text-foreground">{name}</span>
                  <span className="text-xs text-muted-foreground">{description}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Testimonials() {
  return (
    <section id="testimoni" className="border-b border-border py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            Testimoni
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Cerita dari pengguna kami
          </h2>
        </div>
        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map(({ name, role, rating, quote }) => (
            <li
              key={name}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
              <div
                role="img"
                aria-label={`${rating} dari 5 bintang`}
                className="flex items-center gap-1 text-accent"
              >
                {Array.from({ length: rating }, (_, idx) => `star-${idx}`).map((starKey) => (
                  <StarIcon key={starKey} className="h-4 w-4" />
                ))}
              </div>
              <p className="text-sm leading-relaxed text-foreground">&ldquo;{quote}&rdquo;</p>
              <div className="mt-auto">
                <p className="text-sm font-semibold text-foreground">{name}</p>
                <p className="text-xs text-muted-foreground">{role}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="bg-primary py-16 text-primary-foreground sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 text-center sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Siap mulai? Daftar gratis hari ini.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base text-primary-100">
          Sebagai klien atau pekerja, akun GaweanID gratis selamanya.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <CtaLink href="/daftar" variant="accent">
            Daftar Sekarang
          </CtaLink>
          <CtaLink
            href="/masuk"
            variant="outline"
            className="border-primary-200 bg-transparent text-primary-foreground hover:bg-primary-700"
          >
            Saya sudah punya akun
          </CtaLink>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card py-12 text-sm">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="text-xl font-bold text-primary">GaweanID</p>
          <p className="mt-3 max-w-md text-muted-foreground">
            Marketplace jasa informal yang menghubungkan pekerja terpercaya dengan klien
            di seluruh Indonesia.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Layanan</p>
          <ul className="mt-3 space-y-2 text-muted-foreground">
            <li>
              <a href="#kategori" className="hover:text-foreground">
                Kategori jasa
              </a>
            </li>
            <li>
              <a href="#cara-kerja" className="hover:text-foreground">
                Cara kerja
              </a>
            </li>
            <li>
              <Link href="/daftar" className="hover:text-foreground">
                Daftar jadi pekerja
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Akun</p>
          <ul className="mt-3 space-y-2 text-muted-foreground">
            <li>
              <Link href="/masuk" className="hover:text-foreground">
                Masuk
              </Link>
            </li>
            <li>
              <Link href="/daftar" className="hover:text-foreground">
                Daftar
              </Link>
            </li>
            <li>
              <Link href="/lupa-sandi" className="hover:text-foreground">
                Lupa kata sandi
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 w-full max-w-6xl border-t border-border px-4 pt-6 sm:px-6">
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} GaweanID. Dibangun untuk pekerja Indonesia.
        </p>
      </div>
    </footer>
  );
}
