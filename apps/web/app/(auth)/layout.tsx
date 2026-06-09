import Link from 'next/link';
import { AnimatedBackground } from './animated-bg';

/** Shared split layout for auth pages. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left decorative side */}
      <div className="relative hidden flex-col items-center justify-center border-r-4 border-ink bg-terracotta p-10 overflow-hidden lg:flex">
        {/* Abstract SVG Pattern */}
        <AnimatedBackground />
        
        {/* Content over abstract pattern */}
        <div className="relative z-10 flex w-full max-w-lg flex-col justify-end h-full pb-10">
          <div className="bg-paper p-8 border-4 border-ink shadow-thick">
            <h1 className="text-5xl font-black text-ink font-serif mb-4 uppercase tracking-tight">GaweanID</h1>
            <p className="text-xl text-ink font-medium leading-relaxed">
              Platform untuk menemukan talenta terbaik dan mewujudkan proyek impian Anda.
            </p>
          </div>
        </div>
      </div>

      {/* Right side with the auth card */}
      <div className="flex flex-col items-center justify-center bg-paper p-4 py-10 sm:px-10 lg:p-20">
        <Link href="/" className="mb-8 text-3xl font-black text-primary font-serif uppercase tracking-tight lg:hidden">
          GaweanID
        </Link>
        <div className="w-full max-w-md">{children}</div>
        <Link href="/" className="mt-8 text-sm font-bold text-ink hover:underline">
          ← Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
