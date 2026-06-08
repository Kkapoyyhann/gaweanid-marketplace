import Link from 'next/link';

export const metadata = {
  title: 'Kebijakan Privasi | GaweanID',
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-ink">
      <Link href="/" className="text-sm font-bold text-terracotta hover:underline">
        ← Kembali ke beranda
      </Link>
      <h1 className="mt-8 font-serif text-4xl font-black">Kebijakan Privasi</h1>
      <div className="mt-8 space-y-5 text-sm leading-7 text-ink-soft">
        <p>
          GaweanID menggunakan data akun, profil, lokasi pekerjaan, riwayat transaksi,
          dan komunikasi layanan untuk menjalankan marketplace jasa informal dengan aman.
        </p>
        <p>
          Data identitas pekerja seperti KTP dan selfie hanya digunakan untuk proses
          verifikasi internal, disimpan secara terbatas, dan tidak ditampilkan kepada klien.
        </p>
        <p>
          Pengguna dapat memperbarui profil, mengelola informasi kontak, dan meminta
          bantuan penghapusan data melalui kanal dukungan resmi GaweanID.
        </p>
      </div>
    </main>
  );
}
