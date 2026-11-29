# Bagian 6 — Panduan Per-Peran

Bagian ini berisi panduan spesifik untuk setiap peran: apa yang harus kamu kuasai, cara kerja, dan task yang jadi fokusmu.

## UI/UX Designer

Sebagai UI/UX Designer, kamu adalah 'mata' tim ini. Kamu yang menentukan bagaimana user akan melihat dan berinteraksi dengan GaweanID. Kamu pakai Google Stitch untuk men-generate desain dari prompt, lalu Frontend Developer akan mengimplementasikannya.

### Prasyarat

* Akses ke Google Stitch (stitch.withgoogle.com)  
* Baca Bagian 1 (Gambaran Umum) untuk memahami konteks proyek  
* Lihat referensi visual: Gojek, Grab, Tokopedia untuk estetika modern Indonesia

### Workflow

Baca prompt di task → Generate desain di Stitch → Export sebagai gambar → Upload ke folder docs/designs/ → Buat PR → Tunggu feedback Frontend

### Tugas per Wave

Wave 0.2  
T6 — Create Google Stitch Design Prompts

**Mengapa task ini penting:** Design prompt memastikan UI yang konsisten tanpa perlu designer membuat setiap pixel manual. Google Stitch akan men-generate design berdasarkan prompt ini.

Wave 2.1  
T29 — Google Stitch Prompts for Phase 2 Pages

**Mengapa task ini penting:** Design prompt Phase 2 memastikan halaman baru (chat, payment, dispute) konsisten dengan desain Phase 1\.

Wave 3.1  
T38 — Google Stitch Prompts for Phase 3 Pages (B2B Dashboard, Attendance, Scheduling, Payroll)

**Mengapa task ini penting:** Design prompt Phase 3 memastikan halaman B2B dashboard, attendance, scheduling konsisten dengan desain sebelumnya.

### Tips

* Desain mobile-first — mayoritas user Indonesia pakai HP  
* Gunakan Bahasa Indonesia untuk semua label UI  
* Koordinasi dengan Frontend Developer sebelum finalisasi — tanyakan apakah desainnya feasible  
* Jangan terlalu detail di Phase 1 — fokus pada fungsi, bukan keindahan

### Peringatan

* Jangan mulai desain Phase 2 sebelum Phase 1 selesai di-implement  
* Jangan ubah design system (warna, font) tanpa diskusi tim

## Frontend Developer

Sebagai Frontend Developer, kamu adalah 'jembatan' antara desain dan backend. Kamu mengubah desain Stitch menjadi halaman web yang fungsional menggunakan Next.js dan Tailwind. Kamu juga integrasi dengan API yang dibuat Backend Developer.

### Prasyarat

* Node.js dan pnpm ter-install  
* Familiar dengan React, Next.js App Router, dan Tailwind CSS  
* Akses ke Supabase project (untuk environment variables)  
* Desain dari UI/UX Designer (task T6) sebagai referensi

### Workflow

Ambil desain dari Designer → Buat komponen React → Integrasikan dengan API Backend → Test di browser (HP + desktop) → Buat PR

### Tugas per Wave

Wave 1.1  
T12 — Landing Page + Auth Pages

**Mengapa task ini penting:** Landing page adalah kesan pertama user. Auth pages (login/register) adalah pintu masuk — harus berfungsi sempurna dan mudah dipakai di HP.

T13 — Shared Layout + Navigation

**Mengapa task ini penting:** Layout dan navigasi yang konsisten membuat user tidak bingung. Navbar, sidebar, dan footer yang sama di setiap halaman \= pengalaman yang profesional.

Wave 1.2  
T17 — Job Posting Form + Job Listing Page

**Mengapa task ini penting:** Form posting job dan halaman listing adalah inti UX untuk klien. Harus intuitif — klien harus bisa posting job dalam \< 2 menit.

T18 — Worker Profile + Client Dashboard

**Mengapa task ini penting:** Dashboard klien dan profil pekerja adalah halaman yang paling sering dikunjungi. Pekerja melihat profil mereka, klien melihat riwayat job.

Wave 1.3  
T20 — Job Detail Page + Apply/Accept Flow

**Mengapa task ini penting:** Halaman detail job + alur apply/accept adalah momen krusial di marketplace — di sinilah pekerja dan klien 'bertemu'. UX harus jelas dan tidak membingungkan.

T21 — Worker Dashboard + Earnings Summary

**Mengapa task ini penting:** Dashboard pekerja menampilkan semua job aktif, earnings, dan statistik. Ini motivasi utama pekerja untuk tetap aktif di platform.

T22 — Review/Rating UI Components

**Mengapa task ini penting:** UI review/rating harus mudah dan cepat — kalau ribet, user tidak akan memberikan review, dan sistem reputasi tidak bekerja.

Wave 1.4  
T24 — Admin Panel (Users, Jobs, Categories)

**Mengapa task ini penting:** Admin panel adalah 'ruang kontrol' platform. Bisa melihat semua user, job, kategori, dan mengambil tindakan (ban user, hapus job, dll).

Wave 2.2  
T30 — Chat UI — Daftar Percakapan & Halaman Chat

**Mengapa task ini penting:** Chat UI harus real-time, responsif, dan familiar (mirip WhatsApp). Ini fitur yang paling sering dipakai setelah matching.

T31 — Payment & Checkout Flow UI

**Mengapa task ini penting:** Payment flow harus sangat jelas dan aman — user harus paham berapa yang dibayar, kapan, dan ke siapa. Kesalahan di sini \= kehilangan kepercayaan user.

T33 — Admin Disputes Panel + Worker Verification Queue

**Mengapa task ini penting:** Admin harus bisa melihat dan menangani dispute + antrian verifikasi. Ini 'customer service' internal platform.

Wave 3.2  
T41 — B2B SaaS Dashboard

**Mengapa task ini penting:** B2B dashboard adalah 'command center' untuk perusahaan — lihat semua pekerja, job, attendance, payroll dalam satu tempat.

T42 — Analytics Dashboard — Admin & B2B Reporting

**Mengapa task ini penting:** Analytics dashboard memberikan insight berbasis data — berapa job per bulan, rata-rata rating, revenue trend. Ini yang membuat keputusan bisnis informed.

### Tips

* Selalu cek responsive view — buka Chrome DevTools dan test di ukuran 375px (HP)  
* Gunakan komponen dari packages/ui/ (Shadcn) — jangan buat komponen dari nol  
* Type-safety: pakai types dari packages/db/ — jangan buat type sendiri  
* Loading state dan error handling di SETIAP halaman — jangan biarkan blank

### Peringatan

* Jangan hardcode data — selalu ambil dari API  
* Jangan skip TypeScript error — fix semua sebelum PR  
* Jangan buat halaman tanpa memastikan API-nya sudah tersedia dari Backend

## Backend Dev A (Auth + Users)

Kamu bertanggung jawab atas 'gerbang keamanan' GaweanID — sistem autentikasi dan manajemen user. Setiap user yang login, setiap request yang diproteksi, melewati kode yang kamu tulis. Ini area paling sensitif dari segi keamanan.

### Prasyarat

* Supabase CLI ter-install (supabase login, supabase start)  
* Pahami konsep RLS (Row Level Security) — baca glossarium  
* Pahami Supabase Auth flow: email signup, phone OTP, session cookies  
* Baca skema database di Appendix A (terutama tabel profiles, worker_profiles)

### Workflow

Tulis migration SQL → Implement API route → Tulis RLS policy → Test dengan curl/Supabase CLI → Test cross-user access (RLS) → Buat PR

### Tugas per Wave

Wave 1.1  
T9 — Auth System — Email + Phone OTP + RLS

**Mengapa task ini penting:** Auth adalah gerbang utama aplikasi. Tanpa sistem login yang aman, tidak ada fitur lain yang bisa diakses. RLS memastikan setiap user hanya bisa akses data miliknya sendiri.

Wave 1.2  
T14 — User Profiles CRUD + Worker Onboarding

**Mengapa task ini penting:** Profil user dan onboarding pekerja menentukan kualitas data di marketplace. Pekerja harus bisa mengisi keahlian, area layanan, dan tarif — ini yang dilihat klien.

Wave 2.1  
T26 — Real-Time Chat System (Supabase Realtime)

**Mengapa task ini penting:** Chat real-time memungkinkan klien dan pekerja berkomunikasi langsung tanpa WhatsApp. Ini meningkatkan kepercayaan dan mengurangi friction.

T28 — Worker Identity Verification (KTP Upload)

**Mengapa task ini penting:** Verifikasi KTP meningkatkan kepercayaan di platform — klien tahu bahwa pekerja sudah diverifikasi identitasnya.

Wave 3.1  
T39 — Push Notification System

**Mengapa task ini penting:** Push notification memastikan pekerja tidak ketinggalan job baru dan klien dapat update status. Tanpa notif, user harus buka app terus-menerus.

### Tips

* RLS adalah NON-NEGOTIABLE — setiap tabel HARUS punya policy  
* Test negatif: pastikan user A TIDAK bisa akses data user B  
* Session pakai cookie (@supabase/ssr), BUKAN localStorage  
* Middleware harus catch semua route yang perlu auth

### Peringatan

* JANGAN PERNAH disable RLS 'sementara' untuk testing  
* Jangan simpan password atau token di kode — pakai environment variables  
* Jangan buat custom JWT — pakai Supabase Auth bawaan

## Backend Dev B (Jobs + Matching)

Kamu membangun 'inti mesin' marketplace — sistem job posting dan matching pekerja. Ketika klien posting pekerjaan, kode kamu yang menentukan pekerja mana yang dihubungi. Kamu juga mengelola lifecycle job dari open sampai completed.

### Prasyarat

* Pahami PostGIS — fungsi ST_DWithin, ST_MakePoint, GEOGRAPHY(POINT, 4326)  
* Baca skema database di Appendix A (tabel jobs, job_applications, categories)  
* Install Supabase CLI dan pastikan PostGIS extension aktif  
* Baca Zod validation pattern di Appendix B

### Workflow

Baca task → Tulis API route + Zod validation → Query dengan PostGIS → Test matching dengan koordinat → Test edge case (radius 0, no workers) → Buat PR

### Tugas per Wave

Wave 1.1  
T10 — Job Posting + Listing APIs

**Mengapa task ini penting:** Job posting adalah fitur inti marketplace — ini yang membuat klien bisa 'memposting pekerjaan'. Tanpa API ini, tidak ada yang bisa dicocokkan (match) ke pekerja.

Wave 1.2  
T15 — Geo-Matching Engine (PostGIS)

**Mengapa task ini penting:** Geo-matching adalah 'otak' dari marketplace ini — mencocokkan klien dengan pekerja terdekat menggunakan PostGIS. Tanpa ini, marketplace tidak bisa 'bekerja'.

T16 — Category Management + Seed Data

**Mengapa task ini penting:** Kategori layanan (AC, plumbing, cleaning, dll) adalah cara user menavigasi marketplace. Seed data memastikan ada kategori siap pakai sejak awal.

Wave 1.3  
T19 — Job Lifecycle State Machine

**Mengapa task ini penting:** State machine memastikan alur job (open → assigned → in_progress → completed → reviewed) tidak bisa 'loncat' — mencegah bug seperti review sebelum job selesai.

Wave 3.1  
T35 — B2B Organization Accounts & Multi-User Access

**Mengapa task ini penting:** Akun B2B memungkinkan perusahaan mengelola banyak user (HR, manager, admin) dalam satu organisasi. Ini buka pasar baru.

T36 — GPS Attendance Tracking System

**Mengapa task ini penting:** GPS attendance membantu perusahaan memantau kehadiran pekerja harian. Fitur ini sangat dibutuhkan kontraktor dan event organizer.

### Tips

* SELALU pakai Zod untuk validasi input — jangan percaya data dari frontend begitu saja  
* PostGIS query harus pakai GiST index — tanpa index, query akan lambat  
* Test matching dengan koordinat nyata Indonesia (misal: Jakarta Selatan)  
* Job state machine harus strict — tidak boleh ada transisi yang 'loncat'

### Peringatan

* Jangan hitung jarak di JavaScript — pakai PostGIS ST_DWithin di SQL  
* Jangan skip validasi — satu field yang tidak divalidasi \= satu pintu masuk bug  
* Jangan hardcode radius — harus configurable

## Backend Dev C (Reviews + Payments + Admin)

Kamu menangani 3 area yang saling terkait: sistem review (reputasi), payment (uang), dan admin panel (pengawasan). Area payment khususnya sangat sensitif — kesalahan di sini berdampak langsung ke uang user.

### Prasyarat

* Baca skema database di Appendix A (tabel reviews, transactions)  
* Pahami konsep idempotency untuk payment webhook  
* Baca dokumentasi Xendit (Phase 2)  
* Baca RLS policy pattern di Appendix B

### Workflow

Baca task → Tulis API route → Implement business logic → Tulis RLS policy → Test happy path + error case → Buat PR

### Tugas per Wave

Wave 1.1  
T11 — Review/Rating System APIs

**Mengapa task ini penting:** Review dan rating membangun kepercayaan di marketplace. Pekerja membangun reputasi digital, klien bisa memilih berdasarkan track record.

Wave 1.4  
T23 — Admin Panel APIs

**Mengapa task ini penting:** Admin API diperlukan supaya tim internal bisa mengelola user, job, dan kategori. Tanpa admin panel, tidak ada cara mengawasi platform.

Wave 2.1  
T27 — Escrow Payment System (Xendit Integration)

**Mengapa task ini penting:** Escrow payment melindungi kedua belah pihak — uang klien aman sampai job selesai, pekerja dijamin dibayar setelah job selesai.

Wave 2.2  
T32 — Dispute Resolution System

**Mengapa task ini penting:** Dispute resolution menangani masalah yang pasti akan terjadi — pekerja tidak datang, kualitas buruk, dll. Tanpa ini, user tidak punya jalan keluar.

Wave 3.1  
T37 — Shift Scheduling Engine

**Mengapa task ini penting:** Shift scheduling mengatur jadwal kerja pekerja. Tanpa ini, B2B client harus atur jadwal manual — tidak scalable.

Wave 3.2  
T40 — Automated Payroll Calculation

**Mengapa task ini penting:** Automated payroll menghitung gaji pekerja otomatis berdasarkan shift dan attendance. Ini value proposition utama untuk klien B2B.

### Tips

* Review rating harus di-aggregate secara otomatis (avg_rating di worker_profiles)  
* Admin API harus cek role \= ADMIN di setiap endpoint — jangan hanya di middleware  
* Payment webhook: selalu pakai idempotency key — jangan proses payment dua kali  
* Dispute resolution harus punya clear state machine (open → investigating → resolved)

### Peringatan

* JANGAN PERNAH trust data dari payment webhook tanpa verifikasi signature  
* Jangan biarkan admin endpoint tanpa role check — ini kerentanan keamanan serius  
* Jangan manipulasi rating secara manual — harus selalu dihitung dari data review

## Everyone

Task-task berikut dikerjakan oleh seluruh tim bersama-sama. Ini biasanya task fondasi (Phase 0) dan integration test. Koordinasi penting — pastikan tidak ada yang duplikasi kerjaan.

### Prasyarat

* Semua tool sudah ter-install (Node.js, pnpm, Git, Supabase CLI)  
* Sudah baca Bagian 1 dan Bagian 2 dokumen ini  
* Sudah bergabung di grup WhatsApp tim

### Workflow

Diskusikan di grup → Bagi sub-task kalau perlu → Kerjakan → PR → Review bersama

### Tugas per Wave

Wave 0.1  
T1 — Initialize Monorepo (Turborepo + pnpm)

**Mengapa task ini penting:** Monorepo adalah fondasi proyek ini. Tanpa setup yang benar, semua tim tidak bisa mulai ngoding. Task ini memastikan struktur folder, package manager, dan build system siap dipakai.

T2 — Create Architecture Mermaid Diagrams

**Mengapa task ini penting:** Diagram arsitektur membantu semua anggota tim memahami 'big picture' — bagaimana frontend, backend, dan database saling terhubung. Tanpa ini, setiap orang hanya melihat bagian kecilnya sendiri.

T3 — Create GitHub Desktop Guidebook

**Mengapa task ini penting:** Banyak anggota tim belum terbiasa dengan Git. Guidebook ini mencegah kesalahan fatal seperti push langsung ke main, conflict yang tidak ter-resolve, atau kehilangan kode.

T4 — Create Team Workflow & Management Guide

**Mengapa task ini penting:** Tanpa aturan kerja yang jelas, 5 orang akan bekerja dengan cara berbeda-beda. Task ini membuat 'kontrak kerja' tim — dari sprint cycle sampai format standup.

Wave 0.2  
T5 — Supabase Project + Database Schema + PostGIS

**Mengapa task ini penting:** Database schema adalah 'tulang punggung' seluruh aplikasi. Semua API dan fitur bergantung pada struktur tabel ini. Salah desain di sini \= masalah besar di kemudian hari.

T7 — Shared TypeScript Types + Supabase Client

**Mengapa task ini penting:** Shared types dan Supabase client mencegah duplikasi kode — semua developer pakai client yang sama dengan type yang sama. Ini menghilangkan bug 'tipe data tidak cocok'.

Wave 0.3  
T8 — Shared UI Component Library (Shadcn/UI + Tailwind)

**Mengapa task ini penting:** Komponen UI bersama (tombol, input, card) memastikan tampilan konsisten di seluruh aplikasi. Frontend tidak perlu buat komponen dari nol setiap kali.

Wave 1.4  
T25 — Phase 1 Integration Tests + Deployment

**Mengapa task ini penting:** Integration test memastikan semua fitur Phase 1 bekerja bersama (bukan hanya sendiri-sendiri). Deployment memastikan platform bisa diakses publik.

Wave 2.3  
T34 — Phase 2 Integration Tests + Deployment Update

**Mengapa task ini penting:** Integration test Phase 2 memastikan chat, payment, dan dispute bekerja bersama. Bug di payment \= masalah serius.

Wave 3.3  
T43 — Phase 3 Integration Tests + Final Deployment

**Mengapa task ini penting:** Final integration test memastikan SELURUH platform (Phase 1+2+3) bekerja sempurna sebelum launch.

Wave —  
F1 — **Plan Compliance Audit** — oracle

**Mengapa task ini penting:** Audit memastikan implementasi sesuai dengan rencana di dokumen ini. Tidak ada fitur yang terlewat atau salah implementasi.

F2 — **Code Quality Review** — unspecified-high

**Mengapa task ini penting:** Code quality review menemukan technical debt, kode duplikat, dan security issue sebelum production.

F3 — **Full QA — Playwright E2E** — unspecified-high (+ playwright skill)

**Mengapa task ini penting:** E2E test dengan Playwright mensimulasikan user nyata — dari buka website sampai selesai transaksi. Ini penguji terakhir.

F4 — **Scope Fidelity Check** — deep

**Mengapa task ini penting:** Scope fidelity check memastikan kita membangun APA YANG DIMINTA, bukan apa yang kita 'kira' diminta.

### Tips

* Untuk task 'Everyone', tunjuk satu orang sebagai lead — yang lain bantu review  
* Jangan semua orang edit file yang sama — bagi per-file atau per-folder

### Peringatan

* Jangan mulai task solo tanpa koordinasi — bisa bentrok
