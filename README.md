# GaweanID — Indonesian Informal Services Marketplace (B2C & B2B)

![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Turborepo](https://img.shields.io/badge/Turborepo-Monorepo-EF4444?logo=turborepo&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20PostGIS-3ECF8E?logo=supabase&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-Workspace-F69220?logo=pnpm&logoColor=white)

**GaweanID** is a fullstack TypeScript monorepo connecting Indonesian informal service workers (technicians, handymen, cleaners, and field staff) with **B2C customers** and **B2B organizations**. Built as a collaborative university software engineering team project, the platform unifies **PostGIS geo-location matching**, **job lifecycle state management**, **real-time chat**, **escrow payments & dispute resolution**, **KTP identity verification**, and **B2B workforce operations** (GPS geofenced attendance, recurring shift scheduling, and automated payroll) across a shared Turborepo workspace.

---

## Engineering & Security Highlights

GaweanID was architected around real-world fullstack, geospatial, and security requirements:

- **Database-Level Isolation with Supabase RLS & Multi-Role RBAC:**
  - Enforces access control at both the Next.js middleware/route-handler layer and PostgreSQL **Row-Level Security (RLS)** (`20260304000003_rls_policies.sql`, `20260315000001_chat.sql`), ensuring users can only read or mutate conversations, applications, attendance records, and B2B tenant data they are authorized to access.
  - Supports multi-actor platform roles (`Client`, `Worker`, `Platform Admin`) alongside hierarchical **B2B Organization RBAC** (`Owner`, `Admin`, `Manager`, `Viewer`).
- **Sensitive Document Protection (Private Storage + Signed URLs):**
  - Worker **KTP/selfie identity documents** and **dispute evidence** are stored in private Supabase Storage buckets and served exclusively through time-limited **Signed URLs** to prevent public URL enumeration or unauthorized document leaks.
- **Geospatial Matching & Geofenced Attendance (PostGIS):**
  - Uses **PostgreSQL + PostGIS** spatial queries (`20260312000001_matching.sql`) to match available workers to nearby jobs by geographic radius (`/api/matches/find`, `/api/matches/nearby`).
  - Applies coordinate-based **geofencing** during B2B worker clock-in/clock-out (`/api/attendance/clock-in`, `/api/attendance/clock-out`) to validate on-site presence and detect attendance anomalies.
- **Explicit Job Lifecycle State Machine & Audit Trail:**
  - Job transitions (`open → matched → in_progress → completed → confirmed`) are guarded by server-side state validation and persisted to an append-only `job_status_log` audit trail (`20260310000002_job_status_log.sql`).
- **Shared Contract Validation (`@gaweanid/types` + Zod):**
  - Request payloads, DTOs, and generated Supabase database types (`packages/db`) are shared across `apps/web` and `apps/admin`, guaranteeing end-to-end TypeScript safety and strict runtime input validation.
- **Versioned Additive SQL Migrations (24 Migrations):**
  - All schema evolution — from core marketplace tables through chat, escrow payments, disputes, KTP verification, B2B organizations, shifts, attendance, notifications, and payroll — is managed via 24 deterministic SQL migrations in `packages/db/supabase/migrations/`.

---

## My Role & Key Contributions (`Backend & Fullstack Engineer`)

Within the 3-person engineering team (**48 commits** as `Kkapoyyhann` / `Imfarhann`), I designed and implemented core backend APIs, SQL migrations, RLS policies, and fullstack workflows for:

1. **PostGIS Geo-Matching Engine** (`/api/matches/*`, `20260312000001_matching.sql`) — Radius-based worker discovery, nearby job lookup, and match accept/reject flows.
2. **Real-Time In-App Chat** (`/api/chat/*`, `20260315000001_chat.sql`) — Conversations, message persistence, read receipts, typing presence via Supabase Realtime, and participant-only RLS.
3. **Dispute Resolution & Escrow Refund Integration** (`/api/disputes/*`, `20260318000001_disputes.sql`) — Evidence upload, admin review workflow, and automated escrow refund resolution.
4. **KTP Identity Verification Pipeline** (`20260318000002_worker_verification.sql`) — Private Supabase Storage uploads, time-limited signed URLs, and admin verification review queue.
5. **GPS Attendance & Geofencing** (`/api/attendance/*`, `20260319000001_attendance.sql`) — Clock-in/out endpoints with geofence distance validation and attendance summary reporting.
6. **Shift Scheduling Engine** (`20260320000001_shifts.sql`) — Weekly shift scheduling with `RRULE` recurrence support and schedule conflict/overlap detection.
7. **Admin APIs, Categories & Settings** (`/api/admin/*`, `/api/categories/*`) — Platform statistics, user/job/category moderation APIs, 8 Indonesian service category seeds, and role-specific settings pages.

---

## Architecture Overview

```mermaid
flowchart LR
  Web["apps/web\nNext.js App Router (B2C & B2B)\nPort 3000"] --> MW["Next.js Middleware & Route Handlers\nAuth Check · Zod Validation (@gaweanid/types)"]
  Admin["apps/admin\nNext.js Admin Panel\nPort 3001"] --> MW
  MW --> DB[("Supabase PostgreSQL\n24 Migrations · PostGIS · RLS")]
  MW --> RT["Supabase Realtime\nChat & Typing Presence"]
  MW --> Storage["Supabase Storage\nPrivate Buckets · Signed URLs"]
  Web --> UI["packages/ui\nShared Component Library"]
  Admin --> UI
```

### Role-Based Access Control (RBAC) Matrix

| Capability / API Domain | `Client (B2C)` | `Worker` | `B2B Org` | `Platform Admin` | Enforcement Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Job Posting & Applicant Review (`/api/jobs/*`) | Yes | Read/Apply | Yes | Full | Job owner checks & state-machine transition guards |
| PostGIS Geo-Matching (`/api/matches/*`) | Yes | Yes | Yes | Read | Spatial radius queries (`ST_DWithin`) |
| Real-Time Chat (`/api/chat/*`) | Participants | Participants | Participants | Audit | RLS restricts messages strictly to conversation participants |
| Escrow Payments & Disputes (`/api/disputes/*`) | Own Jobs | Own Jobs | Own Org | Resolve | Admin-only `/review` & `/resolve` with escrow refund trigger |
| KTP Verification & Signed URLs | No | Submit Own | No | Review | Private Storage bucket; short-lived signed URLs |
| GPS Attendance, Shifts & Payroll (`/api/attendance/*`) | No | Clock In/Out | Manage | Analytics | Geofencing validation + B2B `Owner/Admin/Manager/Viewer` roles |
| Platform Moderation & Categories (`/api/admin/*`) | No | No | No | Yes | Admin-only user, job, category & platform stats endpoints |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Monorepo & Tooling** | Turborepo 2.3, pnpm Workspace, TypeScript 5.7, ESLint, Prettier |
| **Frontend Apps** | Next.js (App Router) — `apps/web` (B2C/B2B) & `apps/admin` (Moderation), Tailwind CSS, shared `packages/ui` |
| **Backend & Validation** | Next.js Route Handlers, Zod schemas (`@gaweanid/types`), `RRULE` shift recurrence |
| **Database & Geospatial** | Supabase PostgreSQL, PostGIS (spatial search & geofencing), Row-Level Security (RLS), 24 versioned SQL migrations |
| **Realtime & Storage** | Supabase Realtime (in-app chat & typing presence), Supabase Storage (private KTP & dispute evidence with Signed URLs) |
| **Notifications** | Web Push Notifications & in-app unread notification center |

---

## Monorepo Structure

```text
GaweanID/
├── apps/
│   ├── web/                        # Main B2C & B2B marketplace app (Next.js App Router — port 3000)
│   │   └── app/api/                # 40+ domain API route handlers (jobs, matches, chat, disputes, attendance, admin)
│   └── admin/                      # Platform administration, KTP verification & dispute panel (port 3001)
├── packages/
│   ├── ui/                         # Shared React UI component library
│   ├── db/                         # 24 Supabase SQL migrations, seeds & typed DB client
│   ├── types/                      # Shared Zod schemas & DTO contracts (@gaweanid/types)
│   └── config/                     # Shared TypeScript, ESLint, Tailwind & theme configurations
├── docs/                           # Architecture diagrams, design references & technical guides
├── .env.example                    # Environment variable template (Supabase URL, keys, push config)
├── turbo.json                      # Turborepo task pipeline configuration
└── pnpm-workspace.yaml             # pnpm monorepo workspace definition
```

---

## Getting Started Locally

### Prerequisites
- **Node.js** `>= 20` (tested on Node 24)
- **pnpm** `>= 9`
- **Supabase CLI** (for local PostgreSQL + PostGIS + Auth + Realtime + Storage)

### Setup & Run

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Configure environment variables
# Copy .env.example to apps/web/.env.local and apps/admin/.env.local
# and populate your local or hosted Supabase credentials. Never commit real secrets.

# 3. Start local Supabase & apply all 24 migrations + seed data
pnpm --filter @gaweanid/db db:start
pnpm --filter @gaweanid/db db:reset

# 4. Run development servers
pnpm dev --filter=@gaweanid/web      # http://localhost:3000
pnpm dev --filter=@gaweanid/admin    # http://localhost:3001
```

### Workspace Verification Scripts

| Command | Description |
| :--- | :--- |
| `pnpm build` | Build all apps and shared packages via Turborepo |
| `pnpm dev` | Run all apps concurrently in development mode |
| `pnpm lint` | Run ESLint across all workspace packages |
| `pnpm type-check` | Run strict TypeScript checks across the monorepo |
| `pnpm format:check` | Verify code formatting with Prettier |
| `pnpm --filter @gaweanid/db db:types` | Regenerate `database.types.ts` from the Supabase schema |

---

## Scope & Limitations

- **Payment Simulation / Sandbox:** Escrow and virtual account flows are configured for academic/sandbox demonstration rather than live production financial settlement.
- **Local Infrastructure Dependency:** Full feature execution (PostGIS geo-matching, Realtime chat, private Storage signed URLs) requires a running local Supabase CLI stack or a configured Supabase project.

---

## Credits & Attribution

**GaweanID** was developed collaboratively as a university software engineering team project by **Nagari**, **Farhan (`Kkapoyyhann` / `Imfarhann`)**, and **Vasco**. This repository is a portfolio fork of [`naxgari/GaweanID`](https://github.com/naxgari/GaweanID) preserving full contributor history.

All Rights Reserved by the GaweanID Team — shared for educational and portfolio review purposes.
