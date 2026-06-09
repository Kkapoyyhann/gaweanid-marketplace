'use client';

import React from 'react';
import { SiteHeader, SiteFooter } from '../_components/site-header-footer';
import { CheckCircleIcon, SparklesIcon } from '../_components/landing-icons';

export default function PanduanPage() {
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
      <main className="flex-1 w-full relative z-10 max-w-[1200px] mx-auto pt-16 pb-24" style={{ padding: '4rem clamp(1.25rem, 4vw, 4rem)' }}>
        
        {/* Page Header */}
        <div className="mb-16">
          <div className="inline-flex items-center gap-2 bg-indigo text-cream font-bold text-xs tracking-widest uppercase px-4 py-2 border-2 border-ink rounded-full shadow-thin mb-6 rotate-1">
            <span className="w-2 h-2 rounded-full bg-saffron" />
            Dokumentasi
          </div>
          <h1 className="font-serif text-5xl md:text-6xl text-ink leading-tight mb-6">
            Panduan <span className="brush text-ink">Penggunaan</span>
          </h1>
          <p className="text-xl font-medium text-ink-soft max-w-2xl leading-relaxed">
            Semua yang perlu Anda ketahui tentang cara mencari jasa, menjadi mitra, hingga memastikan keamanan setiap transaksi.
          </p>
        </div>

        <div className="grid md:grid-cols-[240px_1fr] gap-12 md:gap-20 items-start">
          {/* Sticky Sidebar Nav */}
          <aside className="sticky top-32 hidden md:flex flex-col gap-4">
            <nav className="flex flex-col gap-2">
               <a href="#klien" className="text-lg font-bold text-ink hover:text-terracotta hover:translate-x-1 transition-all">Untuk Klien</a>
               <a href="#mitra" className="text-lg font-bold text-ink hover:text-terracotta hover:translate-x-1 transition-all">Untuk Mitra</a>
               <a href="#keamanan" className="text-lg font-bold text-ink hover:text-terracotta hover:translate-x-1 transition-all">Keamanan & Pembayaran</a>
               <a href="#faq" className="text-lg font-bold text-ink hover:text-terracotta hover:translate-x-1 transition-all">FAQ Umum</a>
            </nav>
            
            <div className="mt-8 bg-saffron border-2 border-ink p-4 rounded-md shadow-[4px_4px_0_var(--ink)] rotate-2">
               <h4 className="font-serif font-bold text-xl mb-2">Butuh Bantuan?</h4>
               <p className="text-sm font-medium mb-4">Tim support kami siap membantu Anda 24/7.</p>
               <a href="mailto:support@gaweanid.com" className="inline-block bg-paper font-bold text-sm border-2 border-ink px-4 py-2 hover:-translate-y-1 hover:shadow-thin transition-all">
                 Hubungi Kami
               </a>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="space-y-24">
             
             {/* Section 1 */}
             <section id="klien" className="scroll-mt-32">
                <div className="flex items-center gap-3 mb-6">
                   <div className="w-12 h-12 bg-rose border-2 border-ink rounded-full flex items-center justify-center shadow-thin -rotate-3">
                      <span className="font-serif font-black text-2xl text-ink">1</span>
                   </div>
                   <h2 className="font-serif text-3xl font-bold text-ink">Panduan Untuk Klien</h2>
                </div>
                
                <div className="bg-paper border-2 border-ink rounded-lg p-6 md:p-8 shadow-thick">
                   <h3 className="font-serif text-xl font-bold mb-4">Cara Memesan Jasa</h3>
                   <ul className="space-y-4 mb-8">
                     <li className="flex gap-4">
                        <CheckCircleIcon className="w-6 h-6 shrink-0 text-jade" />
                        <div>
                           <strong className="block mb-1 text-lg">Pilih Kategori</strong>
                           <p className="text-ink-soft font-medium text-base leading-relaxed">Cari layanan yang Anda butuhkan di halaman utama. Anda bisa mencari spesifik dari Servis AC, Pipa, hingga Tukang Bangunan.</p>
                        </div>
                     </li>
                     <li className="flex gap-4">
                        <CheckCircleIcon className="w-6 h-6 shrink-0 text-jade" />
                        <div>
                           <strong className="block mb-1 text-lg">Buat Posting Pekerjaan</strong>
                           <p className="text-ink-soft font-medium text-base leading-relaxed">Jelaskan masalah atau kebutuhan Anda secara detail. Tambahkan foto jika perlu agar Mitra bisa memperkirakan biaya dengan akurat.</p>
                        </div>
                     </li>
                     <li className="flex gap-4">
                        <CheckCircleIcon className="w-6 h-6 shrink-0 text-jade" />
                        <div>
                           <strong className="block mb-1 text-lg">Pilih Mitra & Sepakati Harga</strong>
                           <p className="text-ink-soft font-medium text-base leading-relaxed">Mitra akan mengirimkan tawaran. Anda bisa melihat profil, rating, dan ulasan mereka sebelum memilih.</p>
                        </div>
                     </li>
                   </ul>
                   
                   <div className="bg-paper-2 border-2 border-dashed border-ink/40 p-5 rounded-md mt-6">
                     <strong className="block mb-2 flex items-center gap-2 text-lg"><SparklesIcon className="w-5 h-5 text-terracotta" /> Tips Pro</strong>
                     <p className="text-base font-medium text-ink-soft">Selalu diskusikan estimasi waktu dan biaya tambahan (seperti sparepart) di awal agar tidak ada biaya tersembunyi.</p>
                   </div>
                </div>
             </section>

             {/* Section 2 */}
             <section id="mitra" className="scroll-mt-32">
                <div className="flex items-center gap-3 mb-6">
                   <div className="w-12 h-12 bg-jade border-2 border-ink rounded-full flex items-center justify-center shadow-thin rotate-3">
                      <span className="font-serif font-black text-2xl text-cream">2</span>
                   </div>
                   <h2 className="font-serif text-3xl font-bold text-ink">Panduan Untuk Mitra</h2>
                </div>
                
                <div className="bg-paper border-2 border-ink rounded-lg p-6 md:p-8 shadow-thick">
                   <h3 className="font-serif text-xl font-bold mb-4">Cara Mendapatkan Pekerjaan</h3>
                   <ul className="space-y-4">
                     <li className="flex gap-4">
                        <div className="w-7 h-7 shrink-0 rounded-full bg-saffron border-2 border-ink text-sm font-bold flex items-center justify-center">A</div>
                        <div>
                           <strong className="block mb-1 text-lg">Lengkapi Profil</strong>
                           <p className="text-ink-soft font-medium text-base leading-relaxed">Pastikan foto profil jelas, deskripsi pengalaman lengkap, dan identitas sudah diverifikasi untuk membangun kepercayaan Klien.</p>
                        </div>
                     </li>
                     <li className="flex gap-4">
                        <div className="w-7 h-7 shrink-0 rounded-full bg-saffron border-2 border-ink text-sm font-bold flex items-center justify-center">B</div>
                        <div>
                           <strong className="block mb-1 text-lg">Beri Tawaran yang Kompetitif</strong>
                           <p className="text-ink-soft font-medium text-base leading-relaxed">Saat melihat pekerjaan baru, berikan tawaran harga yang wajar dan jelaskan apa saja yang termasuk dalam harga tersebut.</p>
                        </div>
                     </li>
                     <li className="flex gap-4">
                        <div className="w-7 h-7 shrink-0 rounded-full bg-saffron border-2 border-ink text-sm font-bold flex items-center justify-center">C</div>
                        <div>
                           <strong className="block mb-1 text-lg">Bekerja Profesional</strong>
                           <p className="text-ink-soft font-medium text-base leading-relaxed">Datang tepat waktu, kerjakan dengan rapi, dan bersihkan area setelah selesai. Rating bintang 5 akan sangat membantu Anda mendapatkan pekerjaan selanjutnya.</p>
                        </div>
                     </li>
                   </ul>
                </div>
             </section>

             {/* Section 3 */}
             <section id="keamanan" className="scroll-mt-32">
                <div className="flex items-center gap-3 mb-6">
                   <div className="w-12 h-12 bg-terracotta border-2 border-ink rounded-full flex items-center justify-center shadow-thin -rotate-2">
                      <span className="font-serif font-black text-2xl text-cream">3</span>
                   </div>
                   <h2 className="font-serif text-3xl font-bold text-ink">Keamanan & Pembayaran</h2>
                </div>
                
                <div className="grid sm:grid-cols-2 gap-6">
                   <div className="bg-paper border-2 border-ink rounded-lg p-6 shadow-[4px_4px_0_var(--ink)] hover:-translate-y-1 transition-all">
                      <h4 className="font-bold text-xl mb-3">Verifikasi Identitas</h4>
                      <p className="text-base font-medium text-ink-soft">Semua Mitra kami wajib melalui proses verifikasi identitas (KTP) dan background check sebelum bisa menerima pekerjaan.</p>
                   </div>
                   <div className="bg-paper border-2 border-ink rounded-lg p-6 shadow-[4px_4px_0_var(--ink)] hover:-translate-y-1 transition-all">
                      <h4 className="font-bold text-xl mb-3">Sistem Ulasan</h4>
                      <p className="text-base font-medium text-ink-soft">Klien dapat memberikan ulasan dan rating setelah pekerjaan selesai. Mitra dengan rating buruk secara konsisten akan ditangguhkan.</p>
                   </div>
                   <div className="bg-paper border-2 border-ink rounded-lg p-6 shadow-[4px_4px_0_var(--ink)] hover:-translate-y-1 transition-all">
                      <h4 className="font-bold text-xl mb-3">Pembayaran</h4>
                      <p className="text-base font-medium text-ink-soft">Pembayaran dilakukan secara langsung antara Klien dan Mitra (cash/transfer) setelah pekerjaan diselesaikan. Sepakati di awal untuk kenyamanan bersama.</p>
                   </div>
                   <div className="bg-paper border-2 border-ink rounded-lg p-6 shadow-[4px_4px_0_var(--ink)] hover:-translate-y-1 transition-all">
                      <h4 className="font-bold text-xl mb-3">Penyelesaian Sengketa</h4>
                      <p className="text-base font-medium text-ink-soft">Jika terjadi perselisihan, tim support GaweanID siap menengahi berdasarkan kesepakatan awal di chat platform.</p>
                   </div>
                </div>
             </section>

             {/* Section 4 */}
             <section id="faq" className="scroll-mt-32">
                 <div className="flex items-center gap-3 mb-6">
                   <div className="w-12 h-12 bg-indigo border-2 border-ink rounded-full flex items-center justify-center shadow-thin rotate-2">
                      <span className="font-serif font-black text-2xl text-cream">?</span>
                   </div>
                   <h2 className="font-serif text-3xl font-bold text-ink">FAQ Umum</h2>
                </div>
                
                <div className="bg-paper border-2 border-ink rounded-lg divide-y-2 divide-ink/20 shadow-thick">
                   <div className="p-6 md:p-8">
                      <h4 className="font-bold text-xl mb-2">Apakah aplikasi ini gratis?</h4>
                      <p className="text-base font-medium text-ink-soft">Pendaftaran dan pencarian jasa sepenuhnya gratis untuk Klien. Untuk Mitra, ada biaya platform sebesar 10% dari setiap pekerjaan yang berhasil diselesaikan.</p>
                   </div>
                   <div className="p-6 md:p-8">
                      <h4 className="font-bold text-xl mb-2">Bagaimana jika pekerjaan tidak selesai?</h4>
                      <p className="text-base font-medium text-ink-soft">Jangan lakukan pembayaran penuh sebelum pekerjaan dipastikan selesai sesuai kesepakatan. Jika Mitra menghilang atau wanprestasi, segera laporkan ke pihak support kami.</p>
                   </div>
                   <div className="p-6 md:p-8">
                      <h4 className="font-bold text-xl mb-2">Bisakah saya membatalkan pesanan?</h4>
                      <p className="text-base font-medium text-ink-soft">Bisa, asalkan Mitra belum berangkat menuju lokasi atau belum membeli bahan tambahan untuk pekerjaan Anda.</p>
                   </div>
                </div>
             </section>

          </div>
        </div>

      </main>
      <SiteFooter />
    </div>
  );
}
