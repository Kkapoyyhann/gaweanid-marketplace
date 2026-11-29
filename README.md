# GaweanID

Marketplace jasa informal Indonesia — menghubungkan pekerja informal (tukang, teknisi, cleaner) dengan klien B2C dan B2B.

Monorepo: **Turborepo + pnpm** · Next.js · Supabase (Auth, DB, Realtime, Storage) · PostGIS · Tailwind / Shadcn-style UI · Vercel.

## Struktur

```
apps/
  web/        Aplikasi utama (Next.js App Router) — port 3000
  admin/      Panel admin (Next.js App Router) — port 3001
packages/
  ui/         Pustaka komponen bersama (tema GaweanID)
  db/         Skema Supabase + migrasi + client bertipe
  types/      Skema Zod + DTO bersama (@gaweanid/types)
  config/     Konfigurasi bersama (TypeScript, ESLint, Tailwind, tema)
planning/     Dokumen perencanaan tim
```

## Prasyarat

- Node.js 20+ (diuji pada Node 24)
- pnpm 11+
- Supabase CLI (untuk database lokal: `supabase start`)

## Mulai

```bash
pnpm install

# Jalankan aplikasi web (port 3000)
pnpm dev --filter=@gaweanid/web

# Jalankan panel admin (port 3001)
pnpm dev --filter=@gaweanid/admin
```

Salin `.env.example` ke `.env.local` di `apps/web` dan `apps/admin`, lalu isi
kredensial Supabase. Jangan pernah commit secret asli.

## Database (packages/db)

```bash
pnpm --filter @gaweanid/db db:start    # supabase start
pnpm --filter @gaweanid/db db:reset    # terapkan migrasi + seed
pnpm --filter @gaweanid/db db:types    # generate ulang database.types.ts
```

## Skrip

| Perintah | Fungsi |
| :--- | :--- |
| `pnpm build` | Build seluruh workspace (Turborepo) |
| `pnpm dev` | Mode dev seluruh app |
| `pnpm lint` | Lint seluruh paket |
| `pnpm type-check` | Pengecekan tipe TypeScript |
| `pnpm format` | Format dengan Prettier |

Lihat `planning/` untuk panduan tim, dependency matrix, dan detail per-tugas.

## Fitur Baru (Phase 2 & Phase 3)

### Phase 2: In-App Chat & Pembayaran Aman
- **Realtime Chat:** Sistem chat real-time menggunakan Supabase Realtime.
- **Sistem Pembayaran:** Escrow payment flow, virtual account, dan release escrow untuk pekerja.
- **Admin Panel:** Panel resolusi sengketa (disputes) dan antrean verifikasi KTP/Selfie.

### Phase 3: B2B SaaS Dashboard & Analytics
- **B2B Organization:** Multi-user access, management role (Owner, Admin, Manager, Viewer).
- **GPS Attendance:** Pencatatan kehadiran clock-in/out berbasis lokasi geografis.
- **Shift Scheduling:** Manajemen shift mingguan dengan deteksi konflik jadwal.
- **Push Notifications:** Integrasi Web Push Notifications.
- **Payroll:** Kalkulasi payroll otomatis berdasarkan data absensi (kehadiran & lembur).
- **Analytics Dashboard:** Visualisasi metrik penting untuk Admin platform dan B2B Tenant.

Just testing something