**GaweanID — Panduan Pengembangan Tim**

Marketplace Jasa Informal Indonesia

Tanggal: 4 Maret 2026  •  Versi: 1.0

# Cara Membaca Dokumen Ini

Dokumen ini cukup tebal — tapi kamu TIDAK perlu baca semuanya sekaligus. Berikut panduan supaya kamu bisa langsung ke bagian yang paling relevan buat kamu.

## Kalau Kamu Baru Gabung Tim

Mulai dari Bagian 1 untuk memahami konteks proyek, lalu lanjut ke Bagian 2 supaya tahu aturan kerja tim. Setelah itu, lihat Bagian 6 untuk tahu fokus tugas sesuai peranmu.

## Kalau Kamu Mau Langsung Ngerjain Task

Buka Bagian 3 untuk cek dependency dan wave, lalu ke Bagian 5 untuk detail task. Pastikan dependency-mu sudah selesai sebelum mulai.

## Kalau Kamu Bingung dengan Istilah Teknis

Langsung ke Glosarium. Di situ ada definisi singkat semua istilah teknis yang sering muncul di dokumen ini.

## Simbol & Format yang Dipakai

| Simbol | Arti | Contoh |
| :---- | :---- | :---- |
| ⚠️ | Peringatan/larangan | Jangan lakukan ini |
| 🧪 | Skenario QA | Test dengan curl / Playwright |
| 📌 | Catatan penting | Wajib dibaca |
| kode | Nama file/perintah | pnpm dev |
| **tebal** | Penekanan penting | FOKUS PHASE 1 |

# Bagian 1 — Gambaran Umum Proyek

GaweanID adalah marketplace yang menghubungkan pekerja informal (tukang, teknisi, cleaner) dengan klien yang membutuhkan jasa mereka. Indonesia punya 80+ juta pekerja informal, tapi mereka sulit ditemukan dan tidak punya sistem reputasi digital.  
Di bagian ini kamu akan memahami:

* Masalah apa yang kita selesaikan dan untuk siapa  
* Siapa saja anggota tim dan peran masing-masing  
* Tech stack yang kita pakai dan alasannya  
* Gambaran besar dari 3 fase pengembangan  
* Arsitektur sistem secara visual

📌 Bagian ini wajib dibaca oleh semua anggota tim sebelum mulai ngoding.

## Apa itu GaweanID

* Connects informal service workers with clients who need their services  
* Solves information asymmetry: workers lack visibility/reputation, clients lack trust/transparency  
* Targets Indonesia's 80M+ informal workers (58-60% of workforce per BPS data)  
* Supports B2C (households) and B2B (UMKM, contractors, event organizers)

**Quick Summary**: Build "GaweanID", a two-sided marketplace connecting informal service workers (tukang, teknisi, cleaner, etc.) with clients (B2C households + B2B businesses) in Indonesia. Using Next.js + Supabase + PostGIS + Tailwind, deployed on Vercel. Google Stitch for design generation, GitHub Desktop for team collaboration.

## Struktur Tim

| Peran | Anggota | Domain | Fokus Phase 1 |
| :---- | :---- | :---- | :---- |
| **UI/UX Designer** | Member A | Design all pages via Google Stitch | Generate designs from provided prompts |
| **Frontend Developer** | Member B | Implement UI from Stitch designs | All user-facing pages (Next.js + Tailwind) |
| **Backend Dev A** | Member C | Auth + Users + Profiles | Supabase Auth, user CRUD, RLS policies |
| **Backend Dev B** | Member D | Jobs + Matching + Categories | Job CRUD, PostGIS matching, categories |
| **Backend Dev C** | Member E | Reviews + Payments + Admin | Rating system, admin APIs, (later) escrow |

## Ringkasan Tech Stack

* PostgreSQL + PostGIS is industry standard for geo-queries (used by Gojek, Grab)  
* Supabase provides built-in auth, realtime, PostGIS, and RLS (row-level security)  
* "The Boring Stack" (Next.js + Supabase + Tailwind) is optimal for small teams  
* GitHub Flow (feature branches) is simplest branching strategy  
* Xendit/Midtrans handle Indonesian payment methods (OVO, GoPay, QRIS, VA)  
* Sharetribe & Cocorico as reference marketplace architectures \#\#\# Metis Review **Identified Gaps (addressed):**  
* **Matching model**: Defaulted to broadcast (notify 5 nearest workers within radius) — matches user's original spec  
* **Worker availability**: Phase 1 uses simple online/offline toggle + service radius  
* **Auth method**: Email + phone OTP (Supabase supports both; phone is critical for Indonesian market)  
* **Geocoding**: Pin-drop on map (client selects location) for Phase 1; no geocoding API needed  
* **Service taxonomy**: Fixed categories managed by admin (AC, plumbing, electrical, cleaning, etc.)  
* **Pricing**: Worker-set rates per service category for Phase 1 (simplest model)  
* **Phase 1 payments**: NO real money — cash-on-delivery only. Record payment status. Real escrow \= Phase 2  
* **Identity verification**: Deferred to Phase 2 (KTP selfie verification)  
* **B2B multi-org**: Deferred to Phase 3  
* **RLS enforcement**: Mandatory — role-based policies per table from day one  
* **Geo standard**: GEOGRAPHY(POINT, 4326) + ST_DWithin + GiST index  
* **Payment webhook safety**: Idempotency keys + event table (Phase 2)

## Ringkasan Fase

### Phase 1

* User registration (email + phone OTP) with role selection (client/worker)  
* Worker profiles with skills, service areas, rates, and ratings  
* Job posting with location pin-drop and category selection  
* Smart matching: broadcast to nearest 5 workers within configurable radius  
* Job lifecycle: open → assigned → in_progress → completed → reviewed  
* Rating & review system with aggregated scores  
* Basic admin panel (user management, job oversight, category management)  
* Responsive web design (mobile-first for Indonesian market)

### Phase 2

* Real-time chat between client and worker (Supabase Realtime)  
* Escrow payment via Xendit/Midtrans (QRIS, OVO, GoPay, VA)  
* Worker identity verification (KTP selfie)  
* Dispute resolution system  
* Enhanced admin (disputes, verification queue, transaction monitoring)

### Phase 3

* B2B organization accounts with multi-user access  
* GPS attendance tracking for daily workers  
* Shift scheduling and management  
* Automated payroll calculation  
* B2B SaaS dashboard with analytics  
* Push notification system

## Diagram Arsitektur

Arsitektur Sistem  
![Diagram untuk Arsitektur Sistem][image1]  
*Diagram ini menunjukkan bagaimana frontend, backend (Supabase), dan database saling terhubung.*  
Graf Dependensi Proyek  
![Diagram untuk Graf Dependensi Proyek][image2]  
*Panah menunjukkan ketergantungan antar task. Ikuti arah panah untuk tahu urutan pengerjaan.*  
Lini Masa Proyek  
![Diagram untuk Lini Masa Proyek][image3]  
*Lini masa ini menunjukkan estimasi durasi setiap fase dan wave.*  
Jalur Kritis  
![Diagram untuk Jalur Kritis][image4]  
*Jalur merah adalah task-task yang jika terlambat, akan menggeser jadwal keseluruhan proyek.*

## Panduan Visual

* Color scheme: Modern Indonesian tech — Primary: deep blue (\#1E40AF), Accent: warm orange (\#F97316), Background: clean white/light gray  
* Typography: Inter or Plus Jakarta Sans (Indonesian-friendly font)
