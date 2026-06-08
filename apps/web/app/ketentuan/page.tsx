import Link from 'next/link';

export const metadata = {
  title: 'Ketentuan Layanan | GaweanID',
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-ink">
      <Link href="/" className="text-sm font-bold text-terracotta hover:underline">
        ← Kembali ke beranda
      </Link>
      <h1 className="mt-8 font-serif text-4xl font-black">Ketentuan Layanan</h1>
      <div className="mt-8 space-y-5 text-sm leading-7 text-ink-soft">
        <p>
          GaweanID mempertemukan klien dan pekerja informal. Klien bertanggung jawab
          menjelaskan kebutuhan pekerjaan dengan jelas, sementara pekerja bertanggung
          jawab menjalankan pekerjaan sesuai kesepakatan.
        </p>
        <p>
          Pembayaran aman ditahan sampai pekerjaan selesai. Jika terjadi masalah,
          pengguna dapat menggunakan proses sengketa agar tim admin meninjau bukti
          dan menentukan penyelesaian yang adil.
        </p>
        <p>
          Akun yang menyalahgunakan platform, memberikan informasi palsu, atau
          melanggar keselamatan pengguna dapat dibatasi atau dinonaktifkan.
        </p>
      </div>
    </main>
  );
}
