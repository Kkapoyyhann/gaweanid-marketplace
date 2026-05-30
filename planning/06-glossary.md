# Glosarium

## Infrastruktur & Tools

| Istilah | Definisi |
| :---- | :---- |
| Monorepo | Satu repository Git yang berisi semua kode proyek (frontend, backend, shared). Ibarat satu gedung kantor untuk semua divisi, bukan gedung terpisah-pisah. |
| Turborepo | Tool untuk mengelola monorepo — otomatis menjalankan build/test hanya untuk kode yang berubah. |
| pnpm | Package manager (pengelola library) yang lebih cepat dan hemat disk daripada npm. |
| Vercel | Platform hosting/deployment — tempat website kita di-upload supaya bisa diakses publik. |
| CI/CD | Continuous Integration/Deployment — sistem otomatis yang menjalankan tes dan deploy kode setiap ada perubahan. |
| CDN | Content Delivery Network — jaringan server di berbagai lokasi supaya website lebih cepat diakses. |

## Frontend

| Istilah | Definisi |
| :---- | :---- |
| Next.js | Framework React untuk membuat website full-stack. Ini 'mesin' utama website GaweanID. |
| Tailwind CSS | Library CSS utility-class — menulis style langsung di HTML, bukan di file CSS terpisah. |
| Shadcn/UI | Kumpulan komponen UI siap pakai (tombol, form, dialog) yang bisa di-copy langsung ke proyek. |
| SSR | Server-Side Rendering — halaman di-render di server dulu baru dikirim ke browser. Lebih cepat dan SEO-friendly. |
| Google Stitch | Tool AI untuk men-generate desain UI dari deskripsi teks. Designer kita pakai ini untuk buat mockup. |
| Responsive Design | Desain yang menyesuaikan tampilan di HP, tablet, dan desktop secara otomatis. |

## Backend & Database

| Istilah | Definisi |
| :---- | :---- |
| Supabase | Backend-as-a-service — menyediakan database PostgreSQL, auth, storage, dan realtime. Ibarat 'backend instant' tanpa perlu setup server sendiri. |
| PostgreSQL | Database relasional yang kita pakai (lewat Supabase). Tempat semua data user, job, review disimpan. |
| PostGIS | Ekstensi PostgreSQL untuk data geospasial — menghitung jarak antar lokasi, mencari pekerja terdekat. |
| RLS (Row Level Security) | Kebijakan keamanan di level baris database. Misalnya: user hanya bisa lihat/edit data miliknya sendiri. Ini WAJIB di semua tabel. |
| API | Application Programming Interface — 'pintu komunikasi' antara frontend dan backend. Frontend minta data lewat API. |
| API Route | File di Next.js yang menangani request HTTP (GET, POST, dll). Ibarat 'resepsionis' yang menerima dan memproses permintaan. |
| Migration | File SQL yang mengubah struktur database secara bertahap dan terlacak. Seperti 'catatan renovasi' database. |
| Zod | Library validasi data di TypeScript — memastikan data yang masuk ke API sesuai format (misal: email harus valid, usia harus angka). |
| Webhook | URL yang dipanggil otomatis oleh sistem eksternal saat ada event. Misal: Xendit memanggil webhook kita saat pembayaran berhasil. |
| Cron Job | Tugas terjadwal yang berjalan otomatis pada waktu tertentu (misal: setiap jam, setiap hari). |

## Auth & Security

| Istilah | Definisi |
| :---- | :---- |
| OTP | One-Time Password — kode sekali pakai yang dikirim ke HP/email untuk verifikasi login. |
| JWT | JSON Web Token — 'kartu identitas digital' yang diberikan setelah login. Dipakai untuk membuktikan siapa kamu di setiap request. |
| Middleware | Kode yang berjalan sebelum request sampai ke halaman/API. Dipakai untuk cek: apakah user sudah login? apakah punya izin? |
| OAuth | Sistem login lewat akun pihak ketiga (Google, GitHub). Di Phase 1 kita BELUM pakai ini. |

## Proses & Kolaborasi

| Istilah | Definisi |
| :---- | :---- |
| Git | Sistem version control — mencatat semua perubahan kode supaya bisa di-rollback dan dikerjakan paralel. |
| Branch | 'Cabang' kode terpisah untuk mengerjakan fitur tanpa mengganggu kode utama (main). |
| Pull Request (PR) | Permintaan untuk menggabungkan (merge) kode dari branch kamu ke branch utama. Harus di-review dulu oleh teman tim. |
| GitHub Flow | Strategi branching sederhana: buat branch → kerjakan → buat PR → review → merge ke main. |
| Sprint | Siklus kerja berdurasi tetap (kita pakai 1 minggu). Senin planning, Selasa-Kamis ngoding, Jumat demo. |
| Wave | Kelompok task yang bisa dikerjakan paralel. Misal Wave 1.1 berarti batch pertama di Phase 1\. |
