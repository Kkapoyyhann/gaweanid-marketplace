'use client';

/* eslint-disable @next/next/no-img-element */

import React from 'react';
import Link from 'next/link';
import { useUser } from '@/lib/auth/client';
import { buildCategoryJobHref } from '@/lib/routes';

import {
  CalendarIcon,
  CategoryIconName,
  CATEGORY_ICONS,
  CheckCircleIcon,
  SearchIcon,
  StarIcon,
  SparklesIcon,
  MapPinIcon,
  CompassIcon,
} from './_components/landing-icons';

const CLIENT_SIGNUP_HREF = '/daftar?role=CLIENT&next=/jobs/new';
const WORKER_SIGNUP_HREF = '/daftar?role=WORKER&next=/profile';

const CATEGORIES: { name: string; slug: string; icon: CategoryIconName; description: string; bgColor: string; textColor: string; iconBg: string; iconColor: string; image: string }[] = [
  { name: 'Servis AC', slug: 'servis-ac', icon: 'snowflake', description: 'Perawatan dan perbaikan AC rutin.', bgColor: 'bg-rose', textColor: 'text-ink', iconBg: 'bg-terracotta', iconColor: 'text-cream', image: 'https://plus.unsplash.com/premium_vector-1728555238123-a39100411038?q=80&w=800&auto=format&fit=crop' },
  { name: 'Pipa & Ledeng', slug: 'pipa-ledeng', icon: 'wrench', description: 'Instalasi dan perbaikan saluran air.', bgColor: 'bg-saffron', textColor: 'text-ink', iconBg: 'bg-terracotta', iconColor: 'text-cream', image: 'https://plus.unsplash.com/premium_vector-1769172618020-1e2523bce444?q=80&w=800&auto=format&fit=crop' },
  { name: 'Listrik', slug: 'listrik', icon: 'zap', description: 'Instalasi dan perbaikan kelistrikan.', bgColor: 'bg-jade', textColor: 'text-cream', iconBg: 'bg-saffron', iconColor: 'text-ink', image: 'https://images.unsplash.com/vector-1773327306991-a1e4d5ad75ad?q=80&w=800&auto=format&fit=crop' },
  { name: 'Kebersihan', slug: 'kebersihan', icon: 'sparkles', description: 'Layanan bersih-bersih rumah menyeluruh.', bgColor: 'bg-indigo', textColor: 'text-cream', iconBg: 'bg-saffron', iconColor: 'text-ink', image: 'https://plus.unsplash.com/premium_vector-1747390352728-b26268c7be0a?q=80&w=800&auto=format&fit=crop' },
  { name: 'Tukang Bangunan', slug: 'tukang-bangunan', icon: 'hammer', description: 'Renovasi dan perbaikan struktur rumah.', bgColor: 'bg-rose', textColor: 'text-ink', iconBg: 'bg-terracotta', iconColor: 'text-cream', image: 'https://images.unsplash.com/vector-1774917651192-855bf1fa5328?q=80&w=800&auto=format&fit=crop' },
  { name: 'Cat & Finishing', slug: 'cat-finishing', icon: 'paintbrush', description: 'Pengecatan dinding luar dan dalam.', bgColor: 'bg-saffron', textColor: 'text-ink', iconBg: 'bg-terracotta', iconColor: 'text-cream', image: 'https://plus.unsplash.com/premium_vector-1722928711733-39bebed07e33?q=80&w=800&auto=format&fit=crop' },
  { name: 'Taman', slug: 'taman-landscape', icon: 'leaf', description: 'Penataan lanskap dan potong rumput.', bgColor: 'bg-jade', textColor: 'text-cream', iconBg: 'bg-saffron', iconColor: 'text-ink', image: 'https://images.unsplash.com/vector-1759758318971-da3fd8ff0cb7?q=80&w=800&auto=format&fit=crop' },
  { name: 'Pindahan', slug: 'pindahan', icon: 'truck', description: 'Jasa angkut barang aman dan cepat.', bgColor: 'bg-indigo', textColor: 'text-cream', iconBg: 'bg-saffron', iconColor: 'text-ink', image: 'https://images.unsplash.com/vector-1774785392812-fe17db00014b?q=80&w=800&auto=format&fit=crop' },
];

const HOW_IT_WORKS = [
  {
    Icon: SearchIcon,
    title: 'Pilih Layanan',
    body: 'Temukan tenaga ahli di kota Anda tanpa proses berbelit.',
    image: '/landing/pilih-layanan.svg',
    rotation: '-rotate-2',
    bg: 'bg-terracotta'
  },
  {
    Icon: CalendarIcon,
    title: 'Atur Jadwal',
    body: 'Sepakati waktu dan harga langsung di awal.',
    image: '/landing/atur-jadwal.svg',
    rotation: 'rotate-1',
    bg: 'bg-saffron'
  },
  {
    Icon: CheckCircleIcon,
    title: 'Tuntas',
    body: 'Bayar setelah pekerjaan beres, bantu komunitas dengan ulasan.',
    image: '/landing/tuntas.svg',
    rotation: '-rotate-1',
    bg: 'bg-jade'
  },
];

const TESTIMONIALS = [
  { name: 'Dewi A.', role: 'Klien', quote: 'Teknisi AC tiba tepat waktu. Harga transparan sejak awal.', bg: 'bg-paper-2', text: 'text-ink' },
  { name: 'Rian P.', role: 'Klien', quote: 'Renovasi beres tanpa drama. Pekerja sangat profesional.', bg: 'bg-paper', text: 'text-ink' },
  { name: 'Bu Sari', role: 'Mitra', quote: 'Pendapatan saya naik karena jadwal selalu penuh.', bg: 'bg-saffron', text: 'text-ink' },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-ink selection:bg-terracotta/20 selection:text-terracotta overflow-x-hidden relative"
      style={{
        backgroundImage: [
          'radial-gradient(circle at 1px 1px, rgba(42, 27, 18, 0.10) 1px, transparent 0)',
          'radial-gradient(ellipse at 90% 0%, rgba(242, 162, 60, 0.18), transparent 38%)',
          'radial-gradient(ellipse at 0% 100%, rgba(31, 58, 138, 0.08), transparent 42%)'
        ].join(', '),
        backgroundSize: '22px 22px, auto, auto',
        backgroundAttachment: 'fixed, scroll, scroll'
      }}
    >
      <SiteHeader />
      <main className="flex-1 w-full relative z-10" style={{ padding: '0 clamp(1.25rem, 4vw, 4rem)' }}>
        <Hero />
        <CategoryBento />
        <MetricsStrip />
        <FeaturedWorkers />
        <HowItWorksStickers />
        <TestimonialsBlocky />
        <MuseumFooterStrip />
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  const { user, loading } = useUser();

  return (
    <header className="sticky top-4 z-40 px-4 md:px-8 lg:px-12">
      <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between px-6 rounded-pill bg-paper border-2 border-ink shadow-mid">
        <Link href="/" className="text-2xl font-serif font-black tracking-tighter text-ink flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-terracotta text-cream flex items-center justify-center text-sm border-2 border-ink shadow-thin -rotate-6">✦</span>
          Gawean<span className="text-terracotta">ID</span>
        </Link>
        <nav className="hidden items-center gap-8 text-[0.95rem] font-bold text-ink md:flex">
          <a href="#kategori" className="relative group hover:text-terracotta transition-colors">
            Kategori
            <span className="absolute -bottom-1 left-0 w-full h-[3px] bg-saffron origin-left scale-x-0 transition-transform group-hover:scale-x-100" />
          </a>
          <a href="#cara-kerja" className="relative group hover:text-terracotta transition-colors">
            Proses
            <span className="absolute -bottom-1 left-0 w-full h-[3px] bg-saffron origin-left scale-x-0 transition-transform group-hover:scale-x-100" />
          </a>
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
              <CtaLink href="/masuk" variant="ghost">Masuk</CtaLink>
              <CtaLink href={CLIENT_SIGNUP_HREF} variant="primary" className="hidden sm:inline-flex">Daftar</CtaLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function CtaLink({
  href, variant, children, className = '',
}: {
  href: string; variant: 'primary' | 'outline' | 'ghost'; children: React.ReactNode; className?: string;
}) {
  const baseStyles = 'inline-flex min-h-[48px] px-6 items-center justify-center gap-2 rounded-sm font-bold text-[0.95rem] border-2 border-ink transition-all active:translate-y-[3px] active:translate-x-[3px] active:shadow-[1px_1px_0_var(--ink)] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[2px_2px_0_var(--ink)] shadow-mid';
  const styles = {
    primary: 'bg-terracotta text-cream',
    outline: 'bg-paper text-ink',
    ghost: 'border-transparent shadow-none hover:shadow-none hover:translate-y-0 hover:translate-x-0 active:translate-y-0 active:translate-x-0 active:scale-95 bg-transparent text-ink hover:text-terracotta',
  };
  
  return (
    <Link href={href} className={`${baseStyles} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  );
}

function Hero() {
  return (
    <section className="min-h-[85dvh] pt-16 pb-20 grid lg:grid-cols-[1.1fr_1fr] items-center gap-12 lg:gap-20 px-6 md:px-12 lg:px-16">
      <div className="flex flex-col items-start relative z-20">
        <div className="inline-flex items-center gap-2 bg-ink text-cream font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-pill shadow-thin -rotate-2 mb-8">
          <span className="w-2 h-2 rounded-full bg-terracotta shadow-[0_0_0_2px_rgba(209,75,44,0.3)]" />
          Siap Bekerja
        </div>

        <h1 className="font-serif text-ink max-w-[14ch]">
          Pekerja andal, siap bantu <span className="brush text-ink">urusanmu.</span>
        </h1>
        
        <p className="max-w-[540px] text-[clamp(1rem,1.2vw,1.1rem)] font-medium text-ink-soft leading-relaxed">
          Temukan ratusan pekerja informal terampil di sekitarmu. Dari perbaikan rumah hingga jasa harian, semua transparan dan tanpa ribet.
        </p>
        
        <div className="mt-6 flex flex-col sm:flex-row gap-4">
          <CtaLink href={CLIENT_SIGNUP_HREF} variant="primary" className="h-14 px-8 text-lg">Cari Jasa Sekarang</CtaLink>
          <CtaLink href={WORKER_SIGNUP_HREF} variant="outline" className="h-14 px-8 text-lg bg-paper-2">Gabung Mitra</CtaLink>
        </div>

        {/* Hero Proof Pills - Museum Style */}
        <div className="mt-10 flex flex-wrap lg:flex-nowrap gap-3 lg:gap-4 w-full max-w-[800px]" aria-label="Sorotan GaweanID">
          <div className="inline-flex items-center gap-2 bg-terracotta text-cream border-2 border-ink rounded-full px-4 py-2 shadow-mid -rotate-2 hover:rotate-0 transition-transform whitespace-nowrap shrink-0">
            <CompassIcon className="w-5 h-5 shrink-0" />
            <strong className="font-bold text-[0.85rem]">1.2K+ Mitra</strong>
            <span className="font-medium opacity-85 text-[0.7rem] tracking-wide">Mitra Launch</span>
          </div>
          
          <div className="inline-flex items-center gap-2 bg-saffron text-ink border-2 border-ink rounded-full px-4 py-2 shadow-mid rotate-1 hover:rotate-0 transition-transform whitespace-nowrap shrink-0">
            <SparklesIcon className="w-5 h-5 shrink-0" />
            <strong className="font-bold text-[0.85rem]">Tanpa Drama</strong>
            <span className="font-medium opacity-85 text-[0.7rem] tracking-wide">Langsung Beres</span>
          </div>
          
          <div className="inline-flex items-center gap-2 bg-jade text-cream border-2 border-ink rounded-full px-4 py-2 shadow-mid -rotate-1 hover:rotate-0 transition-transform whitespace-nowrap shrink-0">
            <MapPinIcon className="w-5 h-5 shrink-0" />
            <strong className="font-bold text-[0.85rem]">Surabaya Raya</strong>
            <span className="font-medium opacity-85 text-[0.7rem] tracking-wide">Area Awal</span>
          </div>
        </div>
      </div>

      {/* Right column — 3 stacked polaroid cards, positions match museum reference exactly */}
      <div className="relative z-10 w-full mt-10 lg:mt-0">
        <div className="relative" style={{ aspectRatio: '1/1', width: 'min(100%, 520px)', marginLeft: 'auto', marginRight: 'clamp(0rem, 2vw, 1.5rem)' }}>

          {/* polaroid-back: top-left, rotate -9deg, width 52% */}
          <div className="absolute bg-cream border-2 border-ink p-3 transition-transform duration-300 hover:-rotate-6"
            style={{ width: '52%', top: '4%', left: 0, transform: 'rotate(-9deg)', zIndex: 1, boxShadow: '4px 4px 0 #2A1B12' }}>
            <div className="w-full border border-ink overflow-hidden bg-paper-2" style={{ aspectRatio: '1/1' }}>
              <img src="/landing/servis-mesin.svg" alt="Servis Mesin" className="w-full h-full object-cover" />
            </div>
            <p className="text-center pt-2 pb-3 font-serif font-bold text-base">Servis Mesin</p>
          </div>

          {/* polaroid-mid: bottom-left, rotate +6deg, width 50% */}
          <div className="absolute bg-paper-2 border-2 border-ink p-3 transition-transform duration-300 hover:rotate-3"
            style={{ width: '50%', bottom: '6%', left: '14%', transform: 'rotate(6deg)', zIndex: 2, boxShadow: '5px 5px 0 #2A1B12' }}>
            {/* Tape */}
            <div className="absolute" style={{ top: -14, left: '50%', transform: 'translateX(-50%) rotate(-4deg)', width: 86, height: 22, background: 'rgba(242, 162, 60, 0.55)', border: '1px solid rgba(42,27,18,0.35)', zIndex: 4 }} />
            <div className="w-full border border-ink overflow-hidden bg-paper" style={{ aspectRatio: '1/1' }}>
              <img src="/landing/saluran-air.svg" alt="Saluran Air" className="w-full h-full object-cover" />
            </div>
            <p className="text-center pt-2 pb-3 font-serif font-bold text-base">Saluran Air</p>
          </div>

          {/* polaroid-front: top-right, rotate -3deg, width 60% — primary focal card */}
          <div className="absolute bg-paper border-2 border-ink p-3 transition-transform duration-300 hover:-rotate-1"
            style={{ width: '60%', top: '18%', right: 0, transform: 'rotate(-3deg)', zIndex: 3, boxShadow: '8px 8px 0 #2A1B12' }}>
            <div className="w-full border border-ink overflow-hidden bg-paper-2" style={{ aspectRatio: '1/1' }}>
              <img src="/landing/instalasi-listrik.svg" alt="Instalasi Listrik" className="w-full h-full object-cover" />
            </div>
            <p className="text-center pt-2 pb-3 font-serif font-bold text-base">Instalasi Listrik</p>
          </div>

          {/* Rating stamp — top-right, z-index 5 */}
          <div className="absolute flex flex-col items-center justify-center font-serif text-center uppercase tracking-widest leading-tight"
            style={{ top: -8, right: -6, zIndex: 5, width: 108, height: 108, borderRadius: '50%', background: '#D14B2C', color: '#FFF7E5', border: '2.5px dashed #FFF7E5', outline: '2px solid #2A1B12', outlineOffset: 4, transform: 'rotate(12deg)', boxShadow: '4px 4px 0 #2A1B12', fontSize: '0.6rem', padding: '0.5rem' }}>
            <span>Rating</span>
            <strong style={{ fontSize: '1.5rem', fontWeight: 900, lineHeight: 1, letterSpacing: '-0.02em' }}>4.9</strong>
            <span>Rata-Rata</span>
          </div>

        </div>
      </div>
    </section>

  );
}

function CategoryBento() {
  return (
    <section id="kategori" className="py-24">
      <div className="mb-12">
        <div className="inline-flex items-center gap-2 bg-saffron text-ink font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-4 -rotate-1">
          <span className="w-2 h-2 rounded-full bg-terracotta" />
          Kategori Jasa
        </div>
        <h2 className="font-serif text-ink">
          Pilih Bidang <span className="brush text-ink">Keahlian</span>
        </h2>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 auto-rows-fr">
        {CATEGORIES.map((cat, i) => {
          const IconComp = CATEGORY_ICONS[cat.icon];
          return (
            <Link
              key={cat.slug}
              href={buildCategoryJobHref(cat.slug)}
              className={`${cat.bgColor} ${cat.textColor} relative flex flex-col py-9 px-7 border-2 border-ink rounded-[18px] shadow-thick hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-mid transition-all cursor-pointer`}
            >
              <div className="flex-1 flex flex-col items-start text-left">
                <span className={`flex items-center justify-center rounded-full ${cat.iconBg} ${cat.iconColor} border-2 border-ink shadow-thin w-12 h-12 mb-5 rotate-6`}>
                  <IconComp className="w-6 h-6" />
                </span>
                <h3 className={`font-serif font-bold text-2xl mt-auto ${cat.textColor} mb-3`}>
                  {cat.name}
                </h3>
                <p className={`font-medium leading-relaxed ${cat.textColor === 'text-cream' ? 'text-cream/90' : 'text-ink-soft'}`}>
                  {cat.description}
                </p>
              </div>
              
              {/* Overlapping Number Sticker */}
              <div className="absolute -top-4 -right-4 w-12 h-12 bg-cream border-2 border-ink rounded-full shadow-mid flex items-center justify-center rotate-6">
                <span className="font-serif font-black text-ink text-lg leading-none mt-1">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function MetricsStrip() {
  return (
    <section className="relative mt-12 mb-24 z-10">
      <div className="bg-indigo border-2 border-ink shadow-thick rounded-[18px] px-6 py-10 pb-8 relative z-30 flex flex-wrap justify-around gap-8">
        {/* Scalloped top border (covers top border line) */}
        <div 
          className="absolute left-0 right-0 -top-[1px] h-[18px] -translate-y-full z-20"
          style={{
            backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 18' preserveAspectRatio='none'><path d='M0 0 Q10 18 20 0 T40 0 V18 H0 Z' fill='%231F3A8A'/></svg>\")",
            backgroundRepeat: 'repeat-x',
            backgroundSize: '40px 18px'
          }}
        />

        <div className="flex flex-col items-center justify-center">
          <span className="font-serif font-black text-5xl md:text-[3.4rem] mb-3 tracking-tight text-cream leading-none">8</span>
          <span className="text-saffron font-bold text-sm tracking-[0.15em] uppercase">Kategori Jasa</span>
        </div>
        <div className="flex flex-col items-center justify-center">
          <span className="font-serif font-black text-5xl md:text-[3.4rem] mb-3 tracking-tight text-cream leading-none">10%</span>
          <span className="text-saffron font-bold text-sm tracking-[0.15em] uppercase">Biaya Platform</span>
        </div>
        <div className="flex flex-col items-center justify-center">
          <span className="font-serif font-black text-5xl md:text-[3.4rem] mb-3 tracking-tight text-cream leading-none">
            <SearchIcon className="w-12 h-12 inline-block -mt-2" />
          </span>
          <span className="text-saffron font-bold text-sm tracking-[0.15em] uppercase">Cari, Chat, Bayar</span>
        </div>
      </div>
    </section>
  );
}

function HowItWorksStickers() {
  return (
    <section id="cara-kerja" className="py-24 border-t-2 border-dashed border-ink/20 mt-12">
      <div className="mb-12">
        <div className="inline-flex items-center gap-2 bg-terracotta text-cream font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-4 -rotate-1">
          <span className="w-2 h-2 rounded-full bg-saffron" />
          Cara Kerja
        </div>
        <h2 className="font-serif text-ink">
          Proses kerja yang dirancang untuk <span className="brush text-ink">manusia nyata.</span>
        </h2>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {HOW_IT_WORKS.map((step, idx) => {
          return (
            <div 
              key={step.title}
              className="flex flex-col relative"
            >
              {/* Image Block */}
              <div className={`aspect-[4/3] rounded-md border-2 border-ink shadow-thick overflow-hidden mb-8 relative ${step.rotation} transition-transform hover:rotate-0 bg-paper-2`}>
                <img 
                  src={step.image} 
                  className="w-full h-full object-cover"
                  alt={step.title} 
                />
                {/* Sticker Badge */}
                <div className={`absolute -top-3 -right-3 ${step.bg} text-cream font-bold text-xl w-14 h-14 rounded-full border-2 border-ink flex items-center justify-center shadow-thin rotate-12`}>
                  0{idx + 1}
                </div>
              </div>
              
              <h3 className="text-3xl font-serif font-bold text-ink">{step.title}</h3>
              <p className="mt-3 text-lg font-medium text-ink-soft">
                {step.body}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function TestimonialsBlocky() {
  return (
    <section className="py-24 border-t-2 border-dashed border-ink/20">
      <div className="flex flex-col md:flex-row gap-16 items-start">
        <div className="md:w-1/3 sticky top-32">
          <div className="inline-flex items-center gap-2 bg-rose text-ink font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-4 rotate-1">
            <span className="w-2 h-2 rounded-full bg-terracotta" />
            Kata Mereka
          </div>
          <h2 className="font-serif text-ink">
            Dipercaya <span className="brush text-ink">Ribuan</span><br/> Pengguna
          </h2>
          <CtaLink href={CLIENT_SIGNUP_HREF} variant="outline" className="mt-8 bg-paper-2">
            Mulai Posting
          </CtaLink>
        </div>
        
        <div className="md:w-2/3 grid sm:grid-cols-2 gap-6">
          {TESTIMONIALS.map((testi, i) => (
            <div 
              key={testi.name}
              className={`${testi.bg} rounded-md border-2 border-ink p-8 shadow-thick ${i === 2 ? 'sm:col-span-2' : ''} transition-transform hover:-translate-y-1`}
            >
              <div className="flex gap-1 mb-6">
                {[1,2,3,4,5].map(star => <StarIcon key={star} className={`w-5 h-5 ${testi.bg === 'bg-indigo' ? 'text-saffron fill-saffron' : 'text-terracotta fill-terracotta'}`} />)}
              </div>
              <p className={`text-xl font-serif font-bold ${testi.text} leading-snug`}>
                &ldquo;{testi.quote}&rdquo;
              </p>
              <div className="mt-8 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-sm border-2 border-ink ${testi.bg === 'bg-indigo' ? 'bg-cream text-ink' : 'bg-cream text-ink'} flex items-center justify-center font-bold text-xl shadow-thin -rotate-3`}>
                  {testi.name[0]}
                </div>
                <div>
                  <p className={`font-bold ${testi.text}`}>{testi.name}</p>
                  <p className={`text-sm font-medium ${testi.bg === 'bg-indigo' ? 'text-cream/70' : 'text-ink-soft'} uppercase tracking-wider`}>{testi.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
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
            <a href="#kategori" className="text-ink-soft hover:text-terracotta">Layanan</a>
            <a href="#cara-kerja" className="text-ink-soft hover:text-terracotta">Proses</a>
          </div>
          <div className="flex flex-col gap-4">
            <p className="font-serif text-xl text-ink mb-2">Legal</p>
            <Link href="/privasi" className="text-ink-soft hover:text-terracotta">Privasi</Link>
            <Link href="/ketentuan" className="text-ink-soft hover:text-terracotta">Ketentuan</Link>
          </div>
        </div>
      </div>
      <div className="border-t-2 border-ink py-6 text-center text-sm font-bold text-ink-soft bg-paper">
        © {new Date().getFullYear()} GaweanID. 
      </div>
    </footer>
  );
}

function MuseumFooterStrip() {
  return (
    <section className="relative mt-20 mb-10 z-10">
      <div className="bg-indigo border-2 border-ink shadow-thick rounded-[18px] px-8 py-8 relative z-30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:gap-8">
        {/* Scalloped top border (covers top border line) */}
        <div 
          className="absolute left-0 right-0 -top-[1px] h-[18px] -translate-y-full z-20"
          style={{
            backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 18' preserveAspectRatio='none'><path d='M0 0 Q10 18 20 0 T40 0 V18 H0 Z' fill='%231F3A8A'/></svg>\")",
            backgroundRepeat: 'repeat-x',
            backgroundSize: '40px 18px'
          }}
        />

        <div>
          <h3 className="font-serif font-black text-2xl md:text-3xl text-cream tracking-tight leading-none mb-1">
            GaweanID
          </h3>
        </div>
        <div className="md:max-w-md md:text-right">
          <p className="text-cream/90 text-sm font-medium leading-relaxed">
            Menghubungkan kebutuhan harian Anda dengan ribuan pekerja informal terampil dan terpercaya di sekitarmu.
          </p>
        </div>
      </div>
    </section>
  );
}

const FEATURED_WORKERS = [
  {
    name: 'Pak Anton',
    role: 'Ahli Pipa & Saluran',
    rating: '4.9',
    jobs: '120+ Pekerjaan',
    quote: '"Kerjanya sangat rapi dan jujur soal harga sparepart."',
    image: '/landing/worker-anton.svg',
    categorySlug: 'pipa-ledeng',
    color: 'bg-jade',
    rotate: '-rotate-2'
  },
  {
    name: 'Ibu Siti',
    role: 'Asisten Rumah Tangga',
    rating: '5.0',
    jobs: '340+ Pekerjaan',
    quote: '"Sangat teliti, rumah jadi bersih kinclong tanpa disuruh dua kali."',
    image: '/landing/worker-siti.svg',
    categorySlug: 'kebersihan',
    color: 'bg-terracotta',
    rotate: 'rotate-1'
  },
  {
    name: 'Mas Budi',
    role: 'Teknisi Listrik',
    rating: '4.8',
    jobs: '85+ Pekerjaan',
    quote: '"Datang tepat waktu, langsung ketemu masalah konsletnya."',
    image: '/landing/worker-budi.svg',
    categorySlug: 'listrik',
    color: 'bg-saffron',
    rotate: '-rotate-1'
  }
];

function FeaturedWorkers() {
  return (
    <section id="mitra-unggulan" className="py-24 border-t-2 border-dashed border-ink/20 mt-12 relative z-20">
      <div className="mb-16">
        <div className="inline-flex items-center gap-2 bg-jade text-cream font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-4 rotate-1">
          <span className="w-2 h-2 rounded-full bg-saffron" />
          Telah Diverifikasi
        </div>
        <h2 className="font-serif text-ink">
          Katalog Mitra <span className="brush text-ink">Unggulan</span>
        </h2>
        <p className="mt-6 max-w-xl text-[clamp(1rem,1.2vw,1.1rem)] font-medium text-ink-soft leading-relaxed">
          Pekerja dengan rating tertinggi dan rekam jejak terbukti. Bebas rasa was-was karena identitas dan keahlian mereka telah kami verifikasi penuh.
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
        {FEATURED_WORKERS.map((worker, i) => (
          <div key={i} className={`relative bg-paper border-2 border-ink p-4 shadow-thick transition-transform hover:-translate-y-2 ${worker.rotate}`}>
            
            {/* Top Verification Badge */}
            <div className={`absolute -top-4 -right-4 z-10 ${worker.color} text-cream border-2 border-ink rounded-full px-4 py-1.5 shadow-mid rotate-3 flex items-center gap-1.5`}>
              <CheckCircleIcon className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest">Terverifikasi</span>
            </div>

            {/* Photo */}
            <div className="aspect-[4/5] w-full border-2 border-ink overflow-hidden bg-muted mb-4 relative">
              <img src={worker.image} alt={worker.name} className="w-full h-full object-cover" />
              
              {/* Rating overlay inside photo */}
              <div className="absolute bottom-3 left-3 bg-paper border-2 border-ink px-3 py-1 shadow-thin flex items-center gap-1.5">
                <span className="text-saffron">★</span>
                <strong className="font-bold text-sm">{worker.rating}</strong>
                <span className="text-xs font-medium text-ink-soft ml-1">({worker.jobs})</span>
              </div>
            </div>

            {/* Content */}
            <div className="px-1">
              <h3 className="font-serif text-2xl text-ink mb-1">{worker.name}</h3>
              <p className="text-sm font-bold uppercase tracking-widest text-ink-soft mb-4">{worker.role}</p>
              
              <div className="pt-4 border-t-2 border-dashed border-ink/20">
                <p className="font-serif italic text-ink text-[1.05rem] leading-snug">
                  {worker.quote}
                </p>
              </div>
              
              <Link href={buildCategoryJobHref(worker.categorySlug)} className="mt-5 flex w-full items-center justify-center bg-paper-2 border-2 border-ink py-2.5 font-bold text-sm uppercase tracking-widest shadow-thin hover:shadow-none hover:translate-y-1 hover:translate-x-1 transition-all">
                Buat Pekerjaan Serupa
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
