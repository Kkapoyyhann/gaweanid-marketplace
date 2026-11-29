'use client';

/* eslint-disable @next/next/no-img-element */

import React, { useState } from 'react';
import Link from 'next/link';
import { buildCategoryJobHref } from '@/lib/routes';
import { SiteHeader, SiteFooter, CtaLink } from './_components/site-header-footer';
import { AnimatedBackground } from './(auth)/animated-bg';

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
  ShieldIcon,
  HelpCircleIcon,
  ChevronDownIcon,
  HammerIcon,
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
          'radial-gradient(ellipse at 85% 5%, rgba(242, 162, 60, 0.25), transparent 45%)', // Saffron
          'radial-gradient(ellipse at 15% 95%, rgba(31, 58, 138, 0.15), transparent 50%)', // Indigo
          'radial-gradient(ellipse at 70% 60%, rgba(209, 75, 44, 0.10), transparent 40%)', // Terracotta
          'radial-gradient(ellipse at 20% 30%, rgba(52, 211, 153, 0.08), transparent 40%)' // Jade
        ].join(', '),
        backgroundSize: '22px 22px, auto, auto, auto, auto',
        backgroundAttachment: 'fixed, fixed, fixed, fixed, fixed'
      }}
    >
      <SiteHeader />
      <main className="flex-1 w-full relative z-10" style={{ padding: '0 clamp(1.25rem, 4vw, 4rem)' }}>
        <Hero />
        <AbstractArtSection />
        <CategoryBento />
        <MetricsStrip />
        <GuaranteeSection />
        <FeaturedWorkers />
        <WorkerAcquisitionSection />
        <HowItWorksStickers />
        <UserGuideSection />
        <TestimonialsBlocky />
        <FAQSection />
        <MuseumFooterStrip />
      </main>
      <SiteFooter />
    </div>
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
              className={`group ${cat.bgColor} ${cat.textColor} relative flex flex-col py-9 px-7 border-2 border-ink rounded-[18px] shadow-thick hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-mid transition-all cursor-pointer`}
            >
              
              <div className="relative z-10 flex-1 flex flex-col items-start text-left">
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
              <div className="absolute -top-4 -right-4 w-12 h-12 bg-cream border-2 border-ink rounded-full shadow-mid flex items-center justify-center rotate-6 z-20">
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

function UserGuideSection() {
  return (
    <section id="panduan" className="py-24 border-t-2 border-dashed border-ink/20 mt-12 relative z-20">
      <div className="bg-terracotta border-2 border-ink shadow-thick rounded-[18px] px-8 py-12 md:py-16 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8 md:gap-16">
        {/* Background Graphic */}
        <div className="absolute -right-20 -bottom-20 opacity-20 pointer-events-none">
           <svg width="400" height="400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-cream"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
        </div>

        <div className="relative z-10 md:w-1/2">
          <div className="inline-flex items-center gap-2 bg-saffron text-ink font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-6 -rotate-2">
            <span className="w-2 h-2 rounded-full bg-cream" />
            Pusat Bantuan
          </div>
          <h2 className="font-serif text-4xl md:text-5xl text-cream mb-6 leading-tight">
            Panduan Penggunaan <span className="text-saffron">Lengkap</span>
          </h2>
          <p className="text-cream/90 text-lg font-medium leading-relaxed mb-8 max-w-lg">
            Masih bingung cara mencari pekerja atau mendapatkan pesanan pertama Anda? Pelajari semua panduan terperinci, tips aman, dan langkah-langkah praktis untuk pengalaman terbaik di GaweanID.
          </p>
          <CtaLink href="/panduan" variant="outline" className="bg-cream text-ink border-2 border-ink hover:bg-saffron hover:shadow-[4px_4px_0_var(--ink)]">
            Baca Panduan Selengkapnya
          </CtaLink>
        </div>

        <div className="relative z-10 w-full md:w-1/2 flex justify-center md:justify-end">
           <div className="relative w-full max-w-[320px] aspect-[4/5] bg-paper-2 border-2 border-ink rounded-md p-6 shadow-[8px_8px_0_var(--ink)] rotate-3">
             <div className="w-full h-4 bg-ink/10 rounded-full mb-4"></div>
             <div className="w-3/4 h-4 bg-ink/10 rounded-full mb-8"></div>
             
             <div className="space-y-4">
                <div className="flex gap-4 items-start">
                   <div className="w-10 h-10 rounded-full bg-rose border-2 border-ink shrink-0"></div>
                   <div className="flex-1">
                      <div className="w-full h-3 bg-ink/20 rounded-full mb-2"></div>
                      <div className="w-5/6 h-3 bg-ink/10 rounded-full"></div>
                   </div>
                </div>
                <div className="flex gap-4 items-start">
                   <div className="w-10 h-10 rounded-full bg-jade border-2 border-ink shrink-0"></div>
                   <div className="flex-1">
                      <div className="w-full h-3 bg-ink/20 rounded-full mb-2"></div>
                      <div className="w-4/6 h-3 bg-ink/10 rounded-full"></div>
                   </div>
                </div>
             </div>
             
             {/* Bookmark ribbon */}
             <div className="absolute -top-1 right-6 w-8 h-12 bg-saffron border-x-2 border-b-2 border-ink" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)' }}></div>
           </div>
        </div>
      </div>
    </section>
  );
}

function GuaranteeSection() {
  return (
    <section className="py-24 border-t-2 border-dashed border-ink/20 mt-12 relative z-20">
      <div className="mb-16">
        <div className="inline-flex items-center gap-2 bg-saffron text-ink font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-4 -rotate-1">
          <ShieldIcon className="w-4 h-4" />
          Aman & Terpercaya
        </div>
        <h2 className="font-serif text-ink text-4xl md:text-5xl">
          Ketenangan Pikiran <span className="brush text-ink">Anda</span>,<br />
          Prioritas Kami.
        </h2>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="bg-paper border-2 border-ink p-8 shadow-thick relative rotate-1 hover:rotate-0 transition-transform">
          <div className="absolute -top-6 -left-4 w-12 h-12 bg-jade border-2 border-ink rounded-full flex items-center justify-center shadow-thin -rotate-12">
            <CheckCircleIcon className="w-6 h-6 text-cream" />
          </div>
          <h3 className="font-serif font-bold text-2xl text-ink mb-3 mt-4">Mitra Terverifikasi KTP</h3>
          <p className="font-medium text-ink-soft text-lg leading-relaxed">
            Semua pekerja yang bergabung telah melewati proses verifikasi identitas (KTP) dan latar belakang yang ketat.
          </p>
        </div>

        <div className="bg-paper-2 border-2 border-ink p-8 shadow-thick relative -rotate-1 hover:rotate-0 transition-transform">
          <div className="absolute -top-6 -left-4 w-12 h-12 bg-terracotta border-2 border-ink rounded-full flex items-center justify-center shadow-thin rotate-6">
            <ShieldIcon className="w-6 h-6 text-cream" />
          </div>
          <h3 className="font-serif font-bold text-2xl text-ink mb-3 mt-4">Garansi Pengerjaan</h3>
          <p className="font-medium text-ink-soft text-lg leading-relaxed">
            Pekerjaan tidak sesuai ekspektasi? Kami memberikan garansi pengerjaan ulang atau kompensasi untuk memastikan kepuasan Anda.
          </p>
        </div>

        <div className="bg-paper border-2 border-ink p-8 shadow-thick relative rotate-2 hover:rotate-0 transition-transform">
          <div className="absolute -top-6 -left-4 w-12 h-12 bg-indigo border-2 border-ink rounded-full flex items-center justify-center shadow-thin -rotate-6">
            <SparklesIcon className="w-6 h-6 text-cream" />
          </div>
          <h3 className="font-serif font-bold text-2xl text-ink mb-3 mt-4">Pembayaran Aman</h3>
          <p className="font-medium text-ink-soft text-lg leading-relaxed">
            Dana ditahan secara aman di sistem kami dan baru akan diteruskan ke pekerja setelah Anda menyetujui bahwa pekerjaan telah selesai.
          </p>
        </div>
      </div>
    </section>
  );
}

function WorkerAcquisitionSection() {
  return (
    <section className="py-24 border-t-2 border-dashed border-ink/20 mt-12 relative z-20">
      <div className="bg-jade border-2 border-ink shadow-thick rounded-[18px] px-8 py-12 md:py-16 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8 md:gap-16 rotate-1">
        
        {/* Background Decorative Pattern */}
        <div className="absolute inset-0 opacity-10 pointer-events-none"
             style={{
               backgroundImage: 'linear-gradient(45deg, #000 25%, transparent 25%, transparent 75%, #000 75%, #000), linear-gradient(45deg, #000 25%, transparent 25%, transparent 75%, #000 75%, #000)',
               backgroundSize: '40px 40px',
               backgroundPosition: '0 0, 20px 20px'
             }}>
        </div>

        <div className="relative z-10 md:w-1/2">
          <div className="inline-flex items-center gap-2 bg-saffron text-ink font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-6 -rotate-2">
            <StarIcon className="w-4 h-4" />
            Untuk Pekerja Ahli
          </div>
          <h2 className="font-serif text-4xl md:text-5xl text-cream mb-6 leading-tight">
            Punya Keahlian? <span className="text-saffron">Waktunya Tambah Penghasilan.</span>
          </h2>
          <p className="text-cream/90 text-lg font-medium leading-relaxed mb-8 max-w-lg">
            Bergabunglah dengan ribuan mitra GaweanID lainnya. Atur jadwal Anda sendiri, pilih pekerjaan yang sesuai, dan dapatkan bayaran tepat waktu tanpa potongan besar.
          </p>
          <CtaLink href={WORKER_SIGNUP_HREF} variant="outline" className="bg-cream text-ink border-2 border-ink hover:bg-saffron hover:shadow-[4px_4px_0_var(--ink)]">
            Gabung Jadi Mitra Sekarang
          </CtaLink>
        </div>

        <div className="relative z-10 w-full md:w-1/2 flex justify-center md:justify-end">
           <div className="relative w-full max-w-[360px] aspect-square bg-paper border-2 border-ink p-2 shadow-[8px_8px_0_var(--ink)] -rotate-3">
             <div className="w-full h-full border-2 border-dashed border-ink flex flex-col items-center justify-center p-6 text-center bg-paper-2">
               <div className="w-20 h-20 bg-terracotta border-2 border-ink rounded-full flex items-center justify-center mb-4 shadow-thin rotate-6">
                 <HammerIcon className="w-10 h-10 text-cream" />
               </div>
               <h3 className="font-serif font-bold text-2xl text-ink mb-2">Fleksibilitas Penuh</h3>
               <p className="font-medium text-ink-soft">Kerja kapan saja, libur kapan saja. Anda adalah bos untuk diri sendiri.</p>
             </div>
           </div>
        </div>
      </div>
    </section>
  );
}

const FAQ_ITEMS = [
  {
    question: 'Bagaimana cara mencari pekerja di GaweanID?',
    answer: 'Cukup pilih kategori jasa yang Anda butuhkan, lihat daftar mitra yang tersedia beserta rating mereka, lalu ajukan pekerjaan. Mitra akan segera merespons permintaan Anda.'
  },
  {
    question: 'Apakah pekerja membawa peralatannya sendiri?',
    answer: 'Ya, mayoritas pekerja akan membawa alat standar mereka. Namun untuk material (seperti cat, sparepart AC, dll) biasanya disediakan oleh klien atau bisa dibeli oleh pekerja dengan biaya yang disepakati.'
  },
  {
    question: 'Bagaimana sistem pembayaran di GaweanID?',
    answer: 'Pembayaran dilakukan melalui platform GaweanID (transfer bank, e-wallet). Dana akan ditahan dengan aman oleh sistem dan baru diteruskan ke pekerja setelah Anda menyatakan pekerjaan selesai dan sesuai.'
  },
  {
    question: 'Apakah saya dikenakan biaya tambahan?',
    answer: 'GaweanID hanya mengenakan biaya platform sebesar 10% untuk biaya operasional dan pemeliharaan sistem. Tidak ada biaya tersembunyi lainnya.'
  },
  {
    question: 'Bagaimana jika pekerja tidak datang atau membatalkan pesanan?',
    answer: 'Jika mitra membatalkan pesanan, dana Anda akan dikembalikan 100%. Tim support kami juga siap membantu mencarikan pekerja pengganti secepat mungkin.'
  }
];

function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="py-24 border-t-2 border-dashed border-ink/20 mt-12 relative z-20">
      <div className="flex flex-col md:flex-row gap-16 items-start">
        <div className="md:w-1/3 sticky top-32">
          <div className="inline-flex items-center gap-2 bg-rose text-ink font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-4 rotate-1">
            <HelpCircleIcon className="w-4 h-4" />
            Tanya Jawab
          </div>
          <h2 className="font-serif text-ink text-4xl md:text-5xl">
            Sering <br/><span className="brush text-ink">Ditanyakan</span>
          </h2>
          <p className="mt-6 text-lg font-medium text-ink-soft leading-relaxed">
            Masih ragu? Temukan jawaban untuk pertanyaan umum tentang layanan kami.
          </p>
        </div>
        
        <div className="md:w-2/3 flex flex-col gap-4">
          {FAQ_ITEMS.map((item, i) => {
            const isOpen = openIndex === i;
            return (
              <div 
                key={i} 
                className={`bg-paper border-2 border-ink transition-all ${isOpen ? 'shadow-thick -translate-y-1' : 'shadow-thin hover:shadow-mid hover:-translate-y-0.5'}`}
              >
                <button 
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  className="w-full flex items-center justify-between p-6 text-left"
                >
                  <span className="font-serif font-bold text-xl text-ink pr-8">{item.question}</span>
                  <div className={`w-10 h-10 shrink-0 bg-saffron border-2 border-ink rounded-full flex items-center justify-center transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                    <ChevronDownIcon className="w-5 h-5 text-ink" />
                  </div>
                </button>
                
                <div 
                  className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96 border-t-2 border-ink' : 'max-h-0'}`}
                >
                  <div className="p-6 bg-paper-2">
                    <p className="text-lg font-medium text-ink-soft leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function AbstractArtSection() {
  return (
    <section 
      className="relative w-screen overflow-hidden border-y-[3px] border-ink bg-terracotta my-12 md:my-24"
      style={{ 
        marginLeft: 'calc(50% - 50vw)', 
        marginRight: 'calc(50% - 50vw)',
        minHeight: 'clamp(28rem, 40vw, 36rem)' 
      }}
    >
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none z-10"></div>
      
      {/* Animated transitioning SVG background from auth layout */}
      <AnimatedBackground />
      
      {/* Text overlay (minimized version of the auth box) */}
      <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none px-4">
        <div className="bg-cream border-[3px] border-ink p-6 md:p-8 shadow-[8px_8px_0_var(--ink)] max-w-md w-full pointer-events-auto">
          <h2 className="font-serif font-black text-4xl md:text-5xl text-ink uppercase tracking-tight mb-3">
            GAWEAN<span className="text-terracotta">ID</span>
          </h2>
          <p className="font-medium text-base md:text-lg text-ink-soft leading-relaxed">
            Platform untuk menemukan talenta terbaik dan mewujudkan proyek impian Anda.
          </p>
        </div>
      </div>
    </section>
  );
}
