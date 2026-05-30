# Google Stitch — Design Prompts (Phase 1)

Prompt desain untuk **14 halaman** Phase 1 GaweanID. Setiap prompt siap ditempel ke
[Google Stitch](https://stitch.withgoogle.com).

## Design System (berlaku untuk SEMUA prompt)

- **Warna Primary**: deep blue `#1E40AF`
- **Warna Accent**: warm orange `#F97316`
- **Background**: putih bersih / abu terang
- **Tipografi**: Inter atau Plus Jakarta Sans
- **Pendekatan**: mobile-first responsive (375px → 768px → 1280px)
- **Bahasa**: semua label UI dalam **Bahasa Indonesia**
- **Catatan**: TIDAK ada UI chat, pembayaran, atau verifikasi (itu Phase 2).

---

## 1. Landing Page / Beranda

Buat landing page marketplace jasa informal Indonesia bernama GaweanID. Mobile-first.
Warna primary deep blue `#1E40AF`, accent warm orange `#F97316`, font Inter.

- **Header**: logo "GaweanID", menu (Beranda, Cari Jasa, Masuk, Daftar).
- **Hero**: tagline besar "Temukan Jasa Terpercaya di Sekitarmu", subjudul singkat,
  dua tombol CTA — "Cari Jasa" (primary) dan "Daftar Jadi Pekerja" (accent).
- **How it works**: 3 langkah dengan ikon — "Cari → Pesan → Selesai".
- **Category grid**: 8 kategori (Servis AC, Pipa & Ledeng, Listrik, Kebersihan,
  Tukang Bangunan, Cat & Finishing, Taman & Landscape, Pindahan) dengan ikon.
- **Testimonials**: 3 kartu testimoni (placeholder).
- **Footer**: tautan, kontak, sosial media.

---

## 2. Login Page (Masuk)

Halaman login terpusat dengan kartu di tengah. Mobile-first.

- Tab "Email" dan "Nomor HP".
- Input email + password, atau input nomor HP + tombol "Kirim OTP".
- Field OTP (6 digit) bila login via HP.
- Tombol "Masuk" (primary).
- Tautan "Lupa sandi?" dan "Belum punya akun? Daftar".
- Tanpa tombol login Google/GitHub (Phase 1 hanya email + HP).

---

## 3. Registration Page — Client (Daftar Klien)

Form pendaftaran klien, kartu terpusat.

- Field: Nama Lengkap, Email, Nomor HP, Kata Sandi.
- Pemilih lokasi via pin-drop di peta (pilih lokasi rumah).
- Tombol "Daftar".
- Pemilih peran di atas: "Saya Klien" / "Saya Pekerja".

---

## 4. Registration Page — Worker (Daftar Pekerja)

Form pendaftaran pekerja, multi-langkah.

- Field: Nama Lengkap, Email, Nomor HP, Kata Sandi.
- Pilih kategori layanan (multi-select dari 8 kategori).
- Input keahlian (skills, tag input).
- Radius layanan (slider km).
- Tarif per jam (input Rupiah, prefix "Rp").
- Upload foto profil.
- Pin-drop lokasi di peta.
- Tombol "Daftar Jadi Pekerja".

---

## 5. Client Dashboard (Dashboard Klien)

Dashboard klien setelah login.

- Kartu ringkasan: "Pekerjaan Aktif", "Pekerjaan Selesai", "Total Pengeluaran".
- Tombol menonjol "Buat Pekerjaan Baru" (accent).
- Daftar pekerjaan terbaru (judul, badge kategori, badge status, tanggal).
- Bagian "Pekerja Terdekat" (3 teaser dengan rating).
- Empty state: "Belum ada pekerjaan".

---

## 6. Worker Dashboard (Dashboard Pekerja)

Dashboard pekerja.

- Toggle ketersediaan: "Tersedia" / "Tidak Tersedia" (titik hijau/abu).
- Bagian "Pekerjaan Tersedia di Sekitar" (kartu dengan jarak km, budget).
- Bagian "Pekerjaan Aktif".
- Ringkasan penghasilan: total pekerjaan, total pendapatan, rating rata-rata.
- Tampilan rating dengan bintang.

---

## 7. Job Posting Form (Form Buat Pekerjaan)

Form posting pekerjaan, harus selesai < 2 menit.

- Dropdown kategori.
- Field judul + deskripsi.
- Pin-drop lokasi di peta (Leaflet).
- Input budget (min–max, prefix "Rp").
- Pemilih urgensi: Segera / Hari Ini / Minggu Ini / Fleksibel.
- Tombol "Posting Pekerjaan" (primary).

---

## 8. Job Listing / Cari Jasa

Halaman daftar pekerjaan/jasa.

- Search bar di atas.
- Filter: kategori (dropdown), lokasi, status (tab: Semua/Aktif/Selesai).
- Daftar/grid kartu pekerjaan dengan badge jarak ("2,3 km dari Anda").
- Tampilan berbeda untuk Klien (pekerjaan saya) vs Pekerja (telusuri pekerjaan).
- Pagination bernomor.

---

## 9. Job Detail Page (Detail Pekerjaan)

Halaman detail satu pekerjaan.

- Info lengkap: judul, deskripsi, kategori, budget, tanggal.
- Peta menampilkan lokasi pin + radius.
- Badge status.
- Tombol aksi dinamis: "Lamar Pekerjaan" (pekerja), daftar pelamar (klien).
- Timeline status (vertical stepper).

---

## 10. Worker Profile (Profil Pekerja - Publik)

Halaman profil publik pekerja.

- Hero: foto, nama, bintang rating + jumlah ulasan, badge ketersediaan.
- Badge kategori layanan.
- Tarif (mis. "Rp 150.000/jam").
- Peta area layanan + radius ("Radius layanan: 5 km").
- Daftar ulasan (paginated).
- Tombol "Buat Pekerjaan".
- TIDAK menampilkan email/telepon (privasi).

---

## 11. Admin Dashboard

Dashboard admin.

- Kartu statistik: Total Pengguna, Pekerjaan Aktif, Pekerjaan Selesai, Ulasan, Kategori.
- Feed aktivitas terbaru.
- Tautan cepat ke halaman manajemen.
- Sidebar admin: Dashboard, Pengguna, Pekerjaan, Kategori, Ulasan.

---

## 12. Admin: User Management (Manajemen Pengguna)

- Tabel pengguna: Nama, Email, Peran (badge), Status (badge), Terdaftar, Aksi.
- Search + filter peran (Semua/Client/Worker/Admin).
- Sort: Terbaru/Terlama/Nama.
- Toggle status (aktif/suspend).
- Pagination.

---

## 13. Admin: Job Management (Manajemen Pekerjaan)

- Tabel pekerjaan: Judul, Klien, Pekerja, Kategori, Status (badge berwarna), Tanggal, Aksi.
- Filter status + kategori.
- Aksi: lihat detail, batalkan paksa.

---

## 14. Admin: Category Management (Manajemen Kategori)

- Tabel kategori: Ikon, Nama, Slug, Jumlah Pekerjaan, Status, Aksi.
- Tombol "Tambah Kategori" → modal (nama, slug auto, ikon, deskripsi).
- Edit + toggle status (soft delete).
