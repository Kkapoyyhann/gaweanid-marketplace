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
