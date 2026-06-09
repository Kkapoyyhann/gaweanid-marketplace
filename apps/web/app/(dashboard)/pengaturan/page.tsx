import Link from 'next/link';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  buttonVariants,
} from '@gaweanid/ui';

import { getProfile } from '@/lib/auth/server';

/**
 * /pengaturan — Settings hub. Lists the available setting areas based on role.
 * Sub-pages own the actual edit forms.
 */
export default async function PengaturanIndexPage() {
  const profile = await getProfile();
  const isWorker = profile?.role === 'WORKER';

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-ink-soft mb-1 flex items-center gap-2">
          <span className="w-5 h-[2px] bg-rose inline-block" />
          Pengaturan
        </p>
        <h1 className="font-serif text-ink text-3xl md:text-4xl mb-2">
          Konfigurasi <span className="brush text-ink">Akun</span>
        </h1>
        <p className="text-[clamp(0.9rem,1.1vw,1rem)] font-medium text-ink-soft">
          Kelola informasi akun dan preferensi layanan Anda.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="bg-paper border-2 border-ink shadow-thick p-6 flex flex-col justify-between min-h-[180px]">
          <div>
            <h2 className="font-serif text-2xl font-bold text-ink mb-2">Profil Pribadi</h2>
            <p className="text-sm font-medium text-ink-soft">Nama, foto, nomor telepon, dan alamat domisili.</p>
          </div>
          <div className="mt-6">
            <Link
              href="/pengaturan/profil"
              className="inline-flex items-center gap-2 bg-paper-2 text-ink border-2 border-ink px-5 py-2 font-bold text-xs uppercase tracking-wider shadow-thin hover:bg-terracotta hover:text-cream hover:shadow-none transition-all"
            >
              Atur Profil →
            </Link>
          </div>
        </div>

        {isWorker && (
          <div className="bg-saffron border-2 border-ink shadow-thick p-6 flex flex-col justify-between min-h-[180px]">
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink mb-2">Profil Pekerja</h2>
              <p className="text-sm font-medium text-ink/80">Bio, kategori layanan, jangkauan radius, dan tarif.</p>
            </div>
            <div className="mt-6">
              <Link
                href="/pengaturan/pekerja"
                className="inline-flex items-center gap-2 bg-paper text-ink border-2 border-ink px-5 py-2 font-bold text-xs uppercase tracking-wider shadow-thin hover:bg-ink hover:text-cream hover:shadow-none transition-all"
              >
                Atur Profil Pekerja →
              </Link>
            </div>
          </div>
        )}

        <div className="bg-paper border-2 border-ink shadow-thick p-6 flex flex-col justify-between min-h-[180px]">
          <div>
            <h2 className="font-serif text-2xl font-bold text-ink mb-2">Keamanan</h2>
            <p className="text-sm font-medium text-ink-soft">Ubah kata sandi dan pengaturan login.</p>
          </div>
          <div className="mt-6">
            <Link
              href="/lupa-sandi"
              className="inline-flex items-center gap-2 bg-paper-2 text-ink border-2 border-ink px-5 py-2 font-bold text-xs uppercase tracking-wider shadow-thin hover:bg-terracotta hover:text-cream hover:shadow-none transition-all"
            >
              Ubah Kata Sandi →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
