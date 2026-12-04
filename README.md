# GaweanID — Indonesian Informal Services Marketplace (B2C & B2B)

![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Turborepo](https://img.shields.io/badge/Turborepo-Monorepo-EF4444?logo=turborepo&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20PostGIS-3ECF8E?logo=supabase&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-Workspace-F69220?logo=pnpm&logoColor=white)

**GaweanID** is a fullstack TypeScript monorepo connecting Indonesian informal service workers (technicians, handymen, cleaners, and field staff) with **B2C customers** and **B2B organizations**. Built as a collaborative university software engineering team project, the platform covers end-to-end marketplace discovery, geo-location matching, real-time messaging, escrow payment & dispute resolution, KTP identity verification, and B2B workforce operations (GPS geofenced attendance, shift scheduling, and payroll).

---

## My Role & Key Contributions (`Backend & Fullstack Engineer`)

Within the 3-person engineering team, my primary focus was designing and implementing core backend APIs, PostgreSQL/PostGIS migrations, Supabase Row-Level Security (RLS) policies, and fullstack workflows across these modules:

- **PostGIS Geo-Matching Engine:** Implemented radius-based worker-to-job matching using PostGIS spatial queries and the job application workflow.
- **Real-Time In-App Chat:** Built conversations, messaging, typing presence indicators, and strict Row-Level Security (RLS) policies on top of Supabase Realtime.
- **Dispute Resolution & Escrow Refund Integration:** Implemented dispute filing with evidence uploads, admin review endpoints, and escrow refund orchestration.
- **KTP Identity Verification Pipeline:** Built secure KTP/selfie upload flows using Supabase Storage, time-limited signed URLs, and an admin verification review queue.
- **GPS Attendance & Geofencing:** Implemented B2B clock-in/clock-out tracking with geographic geofencing validation and attendance status detection.
- **Shift Scheduling with Conflict Detection:** Built weekly shift scheduling supporting `RRULE` recurrence patterns and overlap/conflict detection.
- **Admin & Settings Modules:** Built admin statistics/user/job/category management APIs, Indonesian service category seed data, and role-specific profile/settings pages.

---

## Architecture Overview

```mermaid
flowchart LR
  Web["apps/web\nNext.js App Router (B2C & B2B)\nPort 3000"] --> API["Next.js Route Handlers\nZod Validation (@gaweanid/types)"]
  Admin["apps/admin\nNext.js Admin Panel\nPort 3001"] --> API
  API --> DB[("Supabase PostgreSQL\nPostGIS · RLS Policies")]
  API --> RT["Supabase Realtime\nChat & Presence"]
  API --> Storage["Supabase Storage\nSigned URLs (KTP & Evidence)"]
  Web --> UI["packages/ui\nShared Component Library"]
  Admin --> UI
```

---

## Core Features

### Phase 1 — Marketplace & Geo-Matching
- **B2C Job Discovery & Applications:** Location-aware worker search powered by PostGIS radius queries and categorized Indonesian service listings.
- **Worker & Client Dashboards:** Availability toggles, applicant tracking, and star ratings/reviews.

### Phase 2 — Trust, Real-Time Communication & Escrow
- **Real-Time Chat:** In-app messaging with live typing presence via Supabase Realtime and RLS-enforced conversation access.
- **Escrow Payments & Disputes:** Virtual account escrow flow, milestone release, evidence-backed dispute resolution, and escrow refunds.
- **KTP Verification & Admin Moderation:** Secure document storage via signed URLs with a dedicated admin verification and dispute review panel.

### Phase 3 — B2B Workforce Management & Analytics
- **B2B Organizations & RBAC:** Multi-user tenant management with `Owner`, `Admin`, `Manager`, and `Viewer` roles.
- **GPS Geofenced Attendance & Shift Scheduling:** Location-verified clock-in/out, recurring `RRULE` shift scheduling with conflict detection, and automated payroll calculation (regular hours + overtime).
- **Notifications & Analytics:** Web Push Notifications and operational analytics dashboards for platform admins and B2B tenants.

---

## Monorepo Structure

```text
GaweanID/
├── apps/
│   ├── web/              # Main B2C & B2B marketplace app (Next.js App Router — port 3000)
│   └── admin/            # Platform administration & moderation panel (Next.js App Router — port 3001)
├── packages/
│   ├── ui/               # Shared React UI component library
│   ├── db/               # Supabase SQL migrations, seeds & generated TypeScript database types
│   ├── types/            # Shared Zod schemas & DTO contracts (@gaweanid/types)
│   └── config/           # Shared TypeScript, ESLint, Tailwind & theme configurations
├── .env.example          # Environment variable template (Supabase URL, keys, push config)
├── turbo.json            # Turborepo pipeline configuration
└── pnpm-workspace.yaml   # pnpm monorepo workspace definition
```

---

## Getting Started Locally

### Prerequisites
- **Node.js** `>= 20` (tested on Node 24)
- **pnpm** `>= 9`
- **Supabase CLI** (for running PostgreSQL + PostGIS + Auth + Storage locally)

### Setup & Run

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Configure environment variables
# Copy .env.example to apps/web/.env.local and apps/admin/.env.local
# and populate your local/hosted Supabase credentials.

# 3. Start local Supabase & apply migrations + seed data
pnpm --filter @gaweanid/db db:start
pnpm --filter @gaweanid/db db:reset

# 4. Run development servers
pnpm dev --filter=@gaweanid/web      # http://localhost:3000
pnpm dev --filter=@gaweanid/admin    # http://localhost:3001
```

### Useful Workspace Scripts

| Command | Description |
| :--- | :--- |
| `pnpm build` | Build all apps and shared packages via Turborepo |
| `pnpm dev` | Run all apps in development mode |
| `pnpm lint` | Lint across all workspace packages |
| `pnpm type-check` | Run TypeScript type checks across the monorepo |
| `pnpm format:check` | Verify code formatting with Prettier |
| `pnpm --filter @gaweanid/db db:types` | Regenerate `database.types.ts` from Supabase schema |

---

## Credits & Attribution

**GaweanID** was built collaboratively as a university software engineering team project by **Nagari**, **Farhan (`Kkapoyyhann` / `Imfarhann`)**, and **Vasco**. This repository is a portfolio fork of [`naxgari/GaweanID`](https://github.com/naxgari/GaweanID) preserving full contributor history.

All Rights Reserved by the GaweanID Team — shared for educational and portfolio review purposes.
