# Arsitektur GaweanID — Diagram Mermaid

Dokumen ini berisi 8 diagram arsitektur untuk GaweanID. Diagram Phase 1 dipisahkan
dengan jelas dari fitur Phase 2/3.

---

## 1. System Architecture

Alur tingkat tinggi: browser klien → Next.js (Vercel) → Supabase. Xendit/Midtrans
ditandai sebagai integrasi Phase 2.

```mermaid
graph TD
  Browser["Client Browser (mobile-first)"] -->|HTTPS| Next["Next.js App (Vercel)"]
  Next -->|"@supabase/ssr"| Auth["Supabase Auth (Email + Phone OTP)"]
  Next -->|REST / RPC| DB["Supabase Postgres + PostGIS"]
  Next -->|Realtime channels| RT["Supabase Realtime (Phase 2: Chat)"]
  Next -->|Signed URLs| Storage["Supabase Storage (avatars, KTP - Phase 2)"]
  DB --> PostGIS["PostGIS — ST_DWithin geo-matching"]
  Next -. "Phase 2" .-> Pay["Xendit / Midtrans (Escrow)"]
  Pay -. webhook .-> Next
```

---

## 2. Database ER Diagram

Tabel Phase 1 dan relasinya.

```mermaid
erDiagram
  profiles ||--o| worker_profiles : "has (if WORKER)"
  profiles ||--o{ jobs : "posts (client_id)"
  categories ||--o{ jobs : "categorizes"
  jobs ||--o{ job_applications : "receives"
  profiles ||--o{ job_applications : "applies (worker_id)"
  jobs ||--o{ reviews : "reviewed in"
  profiles ||--o{ reviews : "writes / receives"
  worker_profiles ||--o{ worker_categories : "serves"
  categories ||--o{ worker_categories : "served by"

  profiles {
    uuid id PK
    user_role role
    text full_name
    text phone
    boolean is_active
  }
  worker_profiles {
    uuid id PK
    uuid user_id FK
    int service_radius_km
    int hourly_rate
    geography location
    numeric rating_avg
  }
  categories {
    uuid id PK
    text name
    text slug
    boolean is_active
  }
  jobs {
    uuid id PK
    uuid client_id FK
    uuid category_id FK
    geography location
    job_status status
    uuid assigned_worker_id FK
  }
  job_applications {
    uuid id PK
    uuid job_id FK
    uuid worker_id FK
    text status
  }
  reviews {
    uuid id PK
    uuid job_id FK
    uuid reviewer_id FK
    uuid reviewee_id FK
    int rating
  }
  worker_categories {
    uuid worker_id FK
    uuid category_id FK
  }
```

---

## 3. Job Lifecycle State Machine

Status pekerjaan dan siapa yang memicu transisi (Phase 1).

```mermaid
stateDiagram-v2
  [*] --> open
  open --> matching : CLIENT memicu pencocokan
  open --> cancelled : CLIENT membatalkan
  matching --> assigned : CLIENT menerima pekerja
  matching --> open : tidak ada pekerja / coba lagi
  matching --> cancelled : CLIENT membatalkan
  assigned --> in_progress : WORKER mulai kerja
  assigned --> cancelled : CLIENT membatalkan
  in_progress --> completed : WORKER tandai selesai
  completed --> reviewed : SYSTEM (kedua ulasan masuk)
  reviewed --> [*]
  cancelled --> [*]
```

---

## 4. User Flow — Client (Klien)

```mermaid
flowchart LR
  A["Daftar / Masuk"] --> B["Posting Pekerjaan (pin lokasi)"]
  B --> C["Tinjau Pelamar"]
  C --> D["Tugaskan Pekerja"]
  D --> E["Pantau Progres"]
  E --> F["Konfirmasi Selesai"]
  F --> G["Beri Rating & Ulasan"]
  G --> H["Selesai"]
```

---

## 5. User Flow — Worker (Pekerja)

```mermaid
flowchart LR
  A["Daftar sebagai Pekerja"] --> B["Lengkapi Profil (skill, area, tarif)"]
  B --> C["Aktifkan Ketersediaan"]
  C --> D["Telusuri / Dapat Notif Pekerjaan"]
  D --> E["Lamar Pekerjaan"]
  E --> F["Dikerjakan"]
  F --> G["Tandai Selesai"]
  G --> H["Dapat Rating"]
```

---

## 6. Smart Matching Flow

Pencocokan berbasis PostGIS: broadcast ke 5 pekerja terdekat dalam radius.

```mermaid
sequenceDiagram
  participant C as Client
  participant API as Next.js API
  participant DB as PostGIS
  participant W as Worker(s)

  C->>API: Posting pekerjaan (lokasi + kategori)
  API->>DB: ST_DWithin(location, radius) + filter kategori & is_available
  DB-->>API: Daftar pekerja terdekat (urut jarak)
  API->>W: Broadcast ke 5 pekerja terdekat
  W->>API: Pekerja melamar
  API->>C: Tampilkan daftar pelamar
  C->>API: Pilih pekerja → assigned
```

---

## 7. Payment Flow (Phase 2)

Escrow via Xendit — ditandai jelas sebagai Phase 2.

```mermaid
sequenceDiagram
  participant C as Client
  participant API as Next.js API
  participant X as Xendit
  participant W as Worker

  C->>API: Inisiasi pembayaran (job assigned)
  API->>X: createInvoice(amount)
  X-->>C: Halaman pembayaran (VA / QRIS / e-wallet)
  C->>X: Bayar
  X-->>API: Webhook (x-callback-token) status=PAID
  API->>API: Transaksi → held_in_escrow
  Note over API: Pekerjaan selesai + konfirmasi klien
  API->>X: createDisbursement(worker_payout)
  API->>W: Dana dilepaskan (released)
```

---

## 8. Team Git Workflow

GitHub Flow: feature branch → PR → review → merge → deploy.

```mermaid
flowchart LR
  main["main (protected)"] -->|buat cabang| feat["feature/nama-fitur"]
  feat -->|commit| feat
  feat -->|Pull Request| review["Code Review"]
  review -->|disetujui| merge["Merge ke main"]
  merge -->|auto-deploy| deploy["Vercel (Preview / Production)"]
```
