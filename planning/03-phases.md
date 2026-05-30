# Bagian 4 — Panduan Per-Fase

Proyek ini dibagi menjadi 4 fase (Phase 0-3). Setiap fase punya tujuan dan deliverable yang jelas. Bagian ini memberi 'peta' sebelum kamu masuk ke detail per-task di Bagian 5\.

* Phase 0 — Fondasi: Setup monorepo, dokumentasi, database schema, design prompts  
* Phase 1 — Core Marketplace: Auth, job posting, matching, review, admin (INI PRIORITAS\!)  
* Phase 2 — Trust: Chat, payment, verifikasi identitas, dispute  
* Phase 3 — B2B: Organisasi, attendance tracking, scheduling, payroll

📌 Fokus kita sekarang: Phase 0 lalu Phase 1\. Jangan lompat ke Phase 2/3 sebelum Phase 1 selesai.

## Phase 0 — Fondasi & Dokumentasi

Menyiapkan semua infrastruktur dan dokumentasi supaya tim bisa mulai ngoding dengan teratur.  
Durasi: Dikerjakan oleh semua anggota tim secara paralel.  
Outcome: Setelah Phase 0 selesai: monorepo siap, database ter-setup, design prompts tersedia, dan semua panduan tertulis.

Tujuan: Menyiapkan semua infrastruktur dan dokumentasi supaya tim bisa mulai ngoding dengan teratur. Durasi: Dikerjakan oleh semua anggota tim secara paralel. Outcome: Setelah Phase 0 selesai: monorepo siap, database ter-setup, design prompts tersedia, dan semua panduan tertulis.

* T1 — Initialize Monorepo (Turborepo + pnpm) (Everyone)  
* T2 — Create Architecture Mermaid Diagrams (Everyone)  
* T3 — Create GitHub Desktop Guidebook (Everyone)  
* T4 — Create Team Workflow & Management Guide (Everyone)  
* T5 — Supabase Project + Database Schema + PostGIS (Everyone)  
* T6 — Create Google Stitch Design Prompts (Everyone)  
* T7 — Shared TypeScript Types + Supabase Client (Everyone)  
* T8 — Shared UI Component Library (Shadcn/UI + Tailwind) (Everyone)

## Phase 1 — Core Marketplace (PRIORITAS UTAMA)

Membangun fitur inti marketplace: user bisa register, posting job, di-match dengan pekerja terdekat, dan memberikan review.  
Durasi: Ini adalah fase terpanjang dan terpenting. Dikerjakan oleh semua developer sesuai perannya.  
Outcome: Setelah Phase 1 selesai: website bisa diakses publik, klien bisa posting job dan di-match, pekerja bisa menerima job dan membangun reputasi.

Tujuan: Membangun fitur inti marketplace: user bisa register, posting job, di-match dengan pekerja terdekat, dan memberikan review. Durasi: Ini adalah fase terpanjang dan terpenting. Dikerjakan oleh semua developer sesuai perannya. Outcome: Setelah Phase 1 selesai: website bisa diakses publik, klien bisa posting job dan di-match, pekerja bisa menerima job dan membangun reputasi.

* T9 — Auth System — Email + Phone OTP + RLS (Backend Dev A (Auth + Users))  
* T10 — Job Posting + Listing APIs (Backend Dev B (Jobs + Matching))  
* T11 — Review/Rating System APIs (Backend Dev C (Reviews + Payments + Admin))  
* T12 — Landing Page + Auth Pages (Frontend Developer)  
* T13 — Shared Layout + Navigation (Frontend Developer)  
* T14 — User Profiles CRUD + Worker Onboarding (Backend Dev A (Auth + Users))  
* T15 — Geo-Matching Engine (PostGIS) (Backend Dev B (Jobs + Matching))  
* T16 — Category Management + Seed Data (Backend Dev B (Jobs + Matching))  
* T17 — Job Posting Form + Job Listing Page (Frontend Developer)  
* T18 — Worker Profile + Client Dashboard (Frontend Developer)  
* T19 — Job Lifecycle State Machine (Backend Dev B (Jobs + Matching))  
* T20 — Job Detail Page + Apply/Accept Flow (Frontend Developer)  
* T21 — Worker Dashboard + Earnings Summary (Frontend Developer)  
* T22 — Review/Rating UI Components (Frontend Developer)  
* T23 — Admin Panel APIs (Backend Dev C (Reviews + Payments + Admin))  
* T24 — Admin Panel (Users, Jobs, Categories) (Frontend Developer)  
* T25 — Phase 1 Integration Tests + Deployment (Everyone)

## Phase 2 — Trust & Komunikasi

Menambahkan fitur yang meningkatkan kepercayaan: chat langsung, pembayaran aman (escrow), dan verifikasi identitas.  
Durasi: Dimulai setelah Phase 1 selesai dan ter-deploy.  
Outcome: Setelah Phase 2 selesai: user bisa chat, bayar lewat platform, dan pekerja terverifikasi.

Tujuan: Menambahkan fitur yang meningkatkan kepercayaan: chat langsung, pembayaran aman (escrow), dan verifikasi identitas. Durasi: Dimulai setelah Phase 1 selesai dan ter-deploy. Outcome: Setelah Phase 2 selesai: user bisa chat, bayar lewat platform, dan pekerja terverifikasi.

* T26 — Real-Time Chat System (Supabase Realtime) (Backend Dev A (Auth + Users))  
* T27 — Escrow Payment System (Xendit Integration) (Backend Dev C (Reviews + Payments + Admin))  
* T28 — Worker Identity Verification (KTP Upload) (Backend Dev A (Auth + Users))  
* T29 — Google Stitch Prompts for Phase 2 Pages (UI/UX Designer)  
* T30 — Chat UI — Daftar Percakapan & Halaman Chat (Frontend Developer)  
* T31 — Payment & Checkout Flow UI (Frontend Developer)  
* T32 — Dispute Resolution System (Backend Dev C (Reviews + Payments + Admin))  
* T33 — Admin Disputes Panel + Worker Verification Queue (Frontend Developer)  
* T34 — Phase 2 Integration Tests + Deployment Update (Everyone)

## Phase 3 — B2B & Skala

Membuka pasar baru untuk perusahaan (B2B) dengan fitur organisasi, attendance tracking, scheduling, dan payroll otomatis.  
Durasi: Dimulai setelah Phase 2 selesai.  
Outcome: Setelah Phase 3 selesai: perusahaan bisa mengelola pekerja harian lewat platform.

Tujuan: Membuka pasar baru untuk perusahaan (B2B) dengan fitur organisasi, attendance tracking, scheduling, dan payroll otomatis. Durasi: Dimulai setelah Phase 2 selesai. Outcome: Setelah Phase 3 selesai: perusahaan bisa mengelola pekerja harian lewat platform.

* T35 — B2B Organization Accounts & Multi-User Access (Backend Dev B (Jobs + Matching))  
* T36 — GPS Attendance Tracking System (Backend Dev B (Jobs + Matching))  
* T37 — Shift Scheduling Engine (Backend Dev C (Reviews + Payments + Admin))  
* T38 — Google Stitch Prompts for Phase 3 Pages (B2B Dashboard, Attendance, Scheduling, Payroll) (UI/UX Designer)  
* T39 — Push Notification System (Backend Dev A (Auth + Users))  
* T40 — Automated Payroll Calculation (Backend Dev C (Reviews + Payments + Admin))  
* T41 — B2B SaaS Dashboard (Frontend Developer)  
* T42 — Analytics Dashboard — Admin & B2B Reporting (Frontend Developer)  
* T43 — Phase 3 Integration Tests + Final Deployment (QA)  
* F1 — **Plan Compliance Audit** — oracle (Everyone)  
* F2 — **Code Quality Review** — unspecified-high (Everyone)  
* F3 — **Full QA — Playwright E2E** — unspecified-high (+ playwright skill) (Everyone)  
* F4 — **Scope Fidelity Check** — deep (Everyone)
