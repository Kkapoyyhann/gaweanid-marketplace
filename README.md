# GaweanID

> Marketplace jasa informal Indonesia. Menghubungkan pekerja informal (tukang, teknisi, cleaner)
> dengan klien rumah tangga maupun bisnis (B2B).

## Status

🚧 **Phase 0 — Fondasi** sudah selesai (T1–T8). Phase 1 (core marketplace) belum dimulai.

| Fase | Status | Deliverable |
|------|--------|-------------|
| **Phase 0** | ✅ Selesai | Monorepo, DB schema, design prompts, dokumentasi |
| **Phase 1** | ⏳ Belum dimulai | Auth, job posting, geo-matching, review, admin |
| **Phase 2** | 🔒 Menunggu Phase 1 | Chat, payment, verifikasi, dispute |
| **Phase 3** | 🔒 Menunggu Phase 2 | B2B, attendance, scheduling, payroll |

## Struktur Repo

```
gaweanid/
├── apps/
│   ├── web/                # Next.js public app (port 3000)
│   └── admin/              # Next.js admin panel (port 3001)
├── packages/
│   ├── ui/                 # Shared component library + Tailwind preset
│   ├── db/                 # Supabase client, types, migrations, seed
│   ├── types/              # Shared Zod schemas + DTOs
│   └── config/             # Shared TS / ESLint / Tailwind configs
├── docs/
│   ├── architecture/       # Mermaid diagrams (T2)
│   ├── guides/             # Team workflow, GitHub Desktop guide (T3, T4)
│   └── design/             # Google Stitch prompts (T6)
├── planning/               # Plan kerja tim (split dari .docx)
└── turbo.json, pnpm-workspace.yaml, ...
```

## Prasyarat

- **Node.js 20+**
- **pnpm 10+** (kita TIDAK pakai npm/yarn)
- **Supabase CLI** — untuk database lokal
- **Docker Desktop** — diperlukan oleh Supabase CLI

## Getting Started

```bash
# Clone & install
git clone <repo-url>
cd gaweanid
pnpm install

# Copy env example dan isi nilainya
cp .env.example .env.local
# Untuk masing-masing app:
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local

# Jalankan Supabase lokal (T5)
pnpm --filter @gaweanid/db db:start

# Jalankan apps/web di localhost:3000
pnpm dev --filter=@gaweanid/web

# Atau jalankan semua apps paralel
pnpm dev
```

Kunjungi:
- Web app: http://localhost:3000
- Admin app: http://localhost:3001
- Supabase Studio: http://localhost:54323

## Scripts Top-Level

| Script | Fungsi |
|--------|--------|
| `pnpm build` | Build semua paket |
| `pnpm dev` | Run semua dev servers paralel |
| `pnpm lint` | Lint semua paket |
| `pnpm type-check` | Type-check semua paket |
| `pnpm format` | Prettier format semua file |
| `pnpm clean` | Hapus build artifacts + node_modules |

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, Tailwind CSS, Shadcn/UI patterns
- **Backend**: Next.js Route Handlers, Supabase (Postgres + PostGIS + Auth + Realtime + Storage)
- **Type-safety**: TypeScript end-to-end, Zod for runtime validation
- **Monorepo**: Turborepo + pnpm workspaces
- **Deployment**: Vercel (auto-deploy on merge to `main`)

## Dokumentasi

- [Plan tim lengkap](planning/README.md)
- [Architecture diagrams](docs/architecture/diagrams.md)
- [GitHub Desktop guide](docs/guides/github-desktop-guide.md)
- [Team workflow](docs/guides/team-workflow.md)
- [Stitch design prompts](docs/design/stitch-prompts.md)

## License

Proprietary. © 2026 GaweanID.
