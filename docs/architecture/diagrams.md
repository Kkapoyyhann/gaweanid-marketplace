# GaweanID — Architecture Diagrams

Diagram-diagram ini menggambarkan arsitektur sistem GaweanID secara visual. Source rendering
pakai [Mermaid](https://mermaid.js.org/syntax/) — bisa langsung di-preview di GitHub atau VS Code
extension.

> Cara baca: arah panah = arah dependensi atau arah aliran data. Diagram dipisah jelas antara
> Phase 1 (sudah dibangun) dan Phase 2/3 (rencana ke depan).

---

## 1. System Architecture (Phase 1)

```mermaid
graph LR
    subgraph Client
        Browser["Browser / Mobile Web"]
    end

    subgraph Vercel
        Web["apps/web<br/>Next.js 14 App Router"]
        Admin["apps/admin<br/>Next.js (Admin)"]
        API["Route Handlers<br/>/api/*"]
    end

    subgraph Supabase
        Auth["Auth<br/>(Email + Phone OTP)"]
        DB[("Postgres<br/>+ PostGIS")]
        RLS["RLS Policies"]
        Storage["Storage<br/>(avatars)"]
    end

    Browser --> Web
    Browser --> Admin
    Web --> API
    Admin --> API
    API --> Auth
    API --> DB
    DB -.enforced by.-> RLS
    Web --> Storage
```

---

## 2. Database ER Diagram (Phase 1)

```mermaid
erDiagram
    profiles ||--o| worker_profiles : "user_id (1:1)"
    profiles ||--o{ jobs : "client_id"
    profiles ||--o{ jobs : "assigned_worker_id"
    profiles ||--o{ job_applications : "worker_id"
    profiles ||--o{ reviews : "reviewer_id"
    profiles ||--o{ reviews : "reviewee_id"
    categories ||--o{ jobs : "category_id"
    categories ||--o{ worker_categories : "category_id"
    worker_profiles ||--o{ worker_categories : "worker_id"
    jobs ||--o{ job_applications : "job_id"
    jobs ||--o{ reviews : "job_id"

    profiles {
        uuid id PK
        user_role role
        text full_name
        text phone
        text avatar_url
    }
    worker_profiles {
        uuid id PK
        uuid user_id FK
        text bio
        text_array skills
        int service_radius_km
        int hourly_rate
        bool is_available
        geography location
        numeric rating_avg
        int rating_count
    }
    categories {
        uuid id PK
        text name
        text slug
        text icon
        bool is_active
    }
    jobs {
        uuid id PK
        uuid client_id FK
        uuid category_id FK
        text title
        text description
        geography location
        int budget_min
        int budget_max
        text urgency
        job_status status
        uuid assigned_worker_id FK
    }
    job_applications {
        uuid id PK
        uuid job_id FK
        uuid worker_id FK
        text status
        int proposed_rate
    }
    reviews {
        uuid id PK
        uuid job_id FK
        uuid reviewer_id FK
        uuid reviewee_id FK
        int rating
        text comment
    }
    worker_categories {
        uuid worker_id FK
        uuid category_id FK
    }
```

---

## 3. Job Lifecycle State Machine (Phase 1)

```mermaid
stateDiagram-v2
    [*] --> open: client posts job
    open --> matching: client triggers match
    open --> cancelled: client cancels
    matching --> open: no workers / retry
    matching --> assigned: client accepts worker
    assigned --> in_progress: worker starts
    assigned --> cancelled: client cancels
    in_progress --> completed: worker marks done
    completed --> reviewed: both reviews submitted
    reviewed --> [*]
    cancelled --> [*]
```

---

## 4. User Flow — Client (Phase 1)

```mermaid
flowchart TD
    A[Daftar / Masuk] --> B[Lengkapi Profil]
    B --> C[Posting Pekerjaan<br/>title + lokasi + budget]
    C --> D[Sistem mencocokkan<br/>5 pekerja terdekat]
    D --> E[Lihat pelamar]
    E --> F[Terima pekerja]
    F --> G[Pekerjaan berlangsung]
    G --> H[Konfirmasi selesai]
    H --> I[Beri ulasan]
    I --> J[Selesai]
```

---

## 5. User Flow — Worker (Phase 1)

```mermaid
flowchart TD
    A[Daftar sebagai Pekerja] --> B[Onboarding<br/>kategori + radius + tarif]
    B --> C[Toggle Tersedia]
    C --> D[Notifikasi job match<br/>atau browse manual]
    D --> E[Lamar / Diterima]
    E --> F[Mulai Pekerjaan]
    F --> G[Selesaikan]
    G --> H[Terima ulasan dari klien]
    H --> I[Rating ter-update]
```

---

## 6. Smart Matching Flow (Phase 1)

```mermaid
sequenceDiagram
    participant Client
    participant API as Next.js API
    participant DB as Postgres + PostGIS
    participant Worker

    Client->>API: POST /api/jobs (title, location, category)
    API->>DB: INSERT INTO jobs (...)
    Client->>API: POST /api/matches/find { job_id }
    API->>DB: SELECT workers WHERE<br/>ST_DWithin(location, job.location, radius)<br/>AND is_available AND category match<br/>ORDER BY distance ASC LIMIT 5
    DB-->>API: 0..5 workers
    API-->>Client: match results
    Client->>API: PATCH application/{id} { status: accepted }
    API->>DB: UPDATE jobs SET status='assigned', assigned_worker_id
    API-->>Worker: (Phase 2 push notif)
```

---

## 7. Payment Flow — Phase 2 Roadmap

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Xendit
    participant Worker
    participant DB

    Note over API,Xendit: Phase 2 — escrow flow
    Client->>API: POST /api/payments/create
    API->>Xendit: createInvoice(amount)
    Xendit-->>API: invoice_url
    API-->>Client: redirect to invoice_url
    Client->>Xendit: pays
    Xendit->>API: webhook { status: PAID }
    API->>DB: UPDATE transaction status=held_in_escrow
    Note over Client,Worker: job completed
    Client->>API: POST /api/payments/release
    API->>Xendit: createDisbursement(worker_account)
    API->>DB: UPDATE transaction status=released
```

---

## 8. Team Git Workflow

```mermaid
flowchart LR
    A[main branch] -->|cabang| B[feature/login-page]
    B -->|commit| B
    B -->|push + PR| C[Pull Request]
    C -->|review tim| D{Approved?}
    D -->|Ya| E[Merge ke main]
    D -->|Tidak| B
    E -->|auto-deploy| F[Vercel preview / production]
```

---

## Catatan Versi

- **Diagram 1–6, 8** menggambarkan Phase 1 yang sedang dikerjakan.
- **Diagram 7** adalah rencana Phase 2 — belum di-implement, tabel `transactions` dan integrasi
  Xendit baru muncul di T27.
- B2B / multi-org / attendance / payroll diagrams akan ditambahkan saat Phase 3 dimulai.
