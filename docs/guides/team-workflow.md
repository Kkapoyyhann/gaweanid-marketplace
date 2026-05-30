# Panduan Alur Kerja Tim GaweanID

Dokumen ini adalah "kontrak kerja" tim. Tujuannya supaya 5 orang bisa bekerja paralel tanpa
saling bentrok dan tanpa miskomunikasi.

> 📌 Wajib dibaca semua anggota tim sebelum mulai task pertama.

---

## 1. Peran & Tanggung Jawab Tim

| Peran | Anggota | Domain | Fokus Phase 1 |
|-------|---------|--------|---------------|
| **UI/UX Designer** | Member A | Generate desain via Google Stitch | T6 — design prompts |
| **Frontend Developer** | Member B | Implementasi UI Next.js + Tailwind | T12, T13, T17, T18, T20, T21, T22, T24 |
| **Backend Dev A** | Member C | Auth + Users + Profiles | T9, T14 |
| **Backend Dev B** | Member D | Jobs + Matching + Categories | T10, T15, T16, T19 |
| **Backend Dev C** | Member E | Reviews + Payments + Admin | T11, T23 |

Detail lengkap per peran ada di [`planning/05-roles.md`](../../planning/05-roles.md).

---

## 2. Roadmap Fase

```
Phase 0 (fondasi)  →  Phase 1 (core)  →  Phase 2 (trust)  →  Phase 3 (B2B)
   T1-T8                T9-T25            T26-T34            T35-T43
```

| Fase | Outcome |
|------|---------|
| **Phase 0** | Monorepo + DB schema + design prompts + dokumentasi siap |
| **Phase 1** | Marketplace inti bisa diakses publik (login, post job, match, review) |
| **Phase 2** | Chat real-time, escrow Xendit, verifikasi KTP, dispute |
| **Phase 3** | Akun B2B, GPS attendance, shift, payroll otomatis |

⚠️ **Jangan lompat ke Phase 2 sebelum Phase 1 selesai dan ter-deploy.**

---

## 3. Sprint / Cycle Structure

Kita pakai **siklus 1 minggu**.

| Hari | Aktivitas |
|------|-----------|
| **Senin pagi** | Sprint planning 30 menit (lewat Google Meet). Bagi task dari board ke setiap orang. |
| **Selasa – Kamis** | Ngoding fokus. Daily standup di WA jam 09:00. |
| **Jumat siang** | Demo singkat + retrospektif 30 menit. Setiap orang share progress + blocker. |
| **Jumat sore** | Update GitHub Project board. Plan task untuk minggu depan. |

---

## 4. Task Assignment Flow

Kita pakai GitHub Projects (kanban) dengan kolom:

```
Backlog  →  Todo  →  In Progress  →  Review  →  Done
```

| Kolom | Artinya |
|-------|---------|
| **Backlog** | Task semua fase yang belum dijadwalkan |
| **Todo** | Task untuk sprint minggu ini |
| **In Progress** | Sedang dikerjakan (max 2 task per orang) |
| **Review** | PR sudah dibuat, menunggu reviewer |
| **Done** | PR sudah di-merge ke `main` |

Aturan:
- Task di-assign saat sprint planning, bukan grab sendiri.
- Kalau blocked, **pindah kartu kembali ke Todo + tag blocker** + ping di WA.
- Maksimum **2 task in progress** per orang. Selesaikan dulu, baru ambil baru.

---

## 5. Communication Plan

### Daily Standup di WhatsApp

Setiap **hari kerja jam 09:00**, kirim pesan ini di grup tim:

```
🟢 Standup [Nama] - [Tanggal]
Kemarin: [apa yang dikerjakan]
Hari ini: [rencana hari ini]
Blocker: [ada kendala? "-" kalau tidak ada]
```

Contoh:
```
🟢 Standup Budi - 5 Mar 2026
Kemarin: selesai T9 RLS policies, PR #12 menunggu review
Hari ini: mulai T14 user profile API
Blocker: -
```

### Weekly Sync Meeting (Jumat siang, 30 menit)

Agenda:
1. Demo singkat fitur yang selesai (5 menit per orang).
2. Highlight blocker minggu ini.
3. Plan task minggu depan (assign dari Backlog ke Todo).
4. Retrospektif singkat: 1 hal yang berjalan baik, 1 hal yang perlu diperbaiki.

### Channel Komunikasi

| Channel | Untuk | Response time |
|---------|-------|---------------|
| **WhatsApp grup** | Standup, blocker, pertanyaan cepat | < 4 jam saat jam kerja |
| **GitHub PR comments** | Review kode, diskusi teknis | < 24 jam |
| **Google Meet** | Sprint planning + Friday sync | Sesuai jadwal |

---

## 6. GitHub Project Board Setup

Setup awal (dilakukan sekali oleh team lead):

1. Di repo GitHub → tab **Projects** → **New project** → pilih template **Board**.
2. Tambah kolom: Backlog, Todo, In Progress, Review, Done.
3. Tambah label: `phase-0`, `phase-1`, `phase-2`, `phase-3`, `frontend`, `backend`, `ui-ux`,
   `urgent`, `blocked`.
4. Convert task dari `planning/tasks/` jadi issue. Naming: `T9 — Auth System (Email + Phone OTP + RLS)`.
5. Auto-link issue ke board.

---

## 7. Code Review Guidelines

Saat me-review PR teman, cek hal-hal ini:

### Wajib
- [ ] **Berfungsi**: clone branch, jalankan `pnpm dev`, coba fitur secara manual.
- [ ] **Mobile responsive**: Chrome DevTools → 375px width → tidak ada layout pecah.
- [ ] **Bahasa Indonesia**: semua label UI dalam Bahasa Indonesia.
- [ ] **Tidak ada `console.log`** yang ketinggalan.
- [ ] **Tidak ada hardcoded data** — selalu dari API atau env.
- [ ] **TypeScript bersih**: `pnpm type-check` lulus.
- [ ] **Lint bersih**: `pnpm lint` lulus.

### Untuk Backend
- [ ] Semua endpoint pakai Zod validation.
- [ ] Semua tabel punya RLS policy.
- [ ] Test cross-user access (user A tidak bisa akses data user B).
- [ ] Pakai `requireAuth()` / `requireAdmin()` di endpoint terproteksi.

### Untuk Frontend
- [ ] Pakai komponen dari `packages/ui` — tidak buat dari nol.
- [ ] Pakai types dari `packages/types` — tidak duplikat.
- [ ] Loading state dan error state ada di setiap halaman.

### Etika Review
- ✅ Comment yang membangun: "Bisa pakai `RatingStars` dari `packages/ui` di sini?"
- ❌ Hindari: "Ini salah" tanpa penjelasan.
- Approve hanya kalau yakin kode siap di-merge.

---

## 8. Definition of Done — Checklist Per Task

Task baru dianggap **DONE** kalau **semua** ini terpenuhi:

- [ ] Kode di-implement sesuai "Apa yang harus dilakukan" di task file.
- [ ] Tidak melanggar "Yang TIDAK boleh dilakukan" di task file.
- [ ] Sudah di-test manual di browser (mobile + desktop).
- [ ] Acceptance criteria di task file terpenuhi.
- [ ] PR dibuat dengan deskripsi yang jelas.
- [ ] PR di-review oleh minimal 1 anggota tim lain.
- [ ] CI lulus (lint, type-check, build).
- [ ] PR di-merge ke `main`.
- [ ] Task card di GitHub Project dipindah ke kolom Done.

---

## 9. Conflict Resolution — Kalau Stuck

Kalau kamu stuck > 30 menit di satu masalah:

1. **Tanya di WA grup** — describe masalah singkat, paste error message.
2. Kalau dalam 2 jam tidak ada respons → **tag team lead** secara langsung.
3. Kalau team lead juga bingung → **buka issue GitHub** dengan label `help-wanted`.
4. Kalau masalah desain produk (bukan teknis) → tunggu sync meeting Jumat.

⚠️ **Jangan diam saja.** Tim tidak bisa bantu kalau tidak tahu kamu stuck.

---

## 10. Environment Setup

Setiap anggota tim wajib install:

| Tool | Versi | Untuk |
|------|-------|-------|
| **Node.js** | 20+ | Runtime |
| **pnpm** | 10+ | Package manager (kita TIDAK pakai npm/yarn) |
| **VS Code** | latest | Editor |
| **GitHub Desktop** | latest | Git GUI (lihat `github-desktop-guide.md`) |
| **Supabase CLI** | latest | Local Supabase + migrations |
| **Docker Desktop** | latest | Diperlukan oleh Supabase CLI |

Setup awal:
```bash
# Sekali saja
git clone https://github.com/<org>/gaweanid
cd gaweanid
pnpm install
cp .env.example .env.local   # isi dengan kredensial dari team lead

# Tiap kali mau coding
pnpm dev   # jalankan apps/web di localhost:3000
```

---

## 11. Template Pesan WhatsApp

### Mulai task baru
```
Mau mulai T15 (Geo-Matching). Branch: feature/geo-matching-engine.
Estimasi 2 hari.
```

### Minta review
```
PR #18 untuk T15 sudah siap review:
https://github.com/<org>/gaweanid/pull/18

Yang berubah: tambah endpoint POST /api/matches/find dengan PostGIS query.
```

### Lapor blocker
```
🚧 Blocked di T17: butuh API /api/jobs dari T10 (belum di-merge).
Sementara kerjain T18 dulu.
```

### Selesai task
```
✅ T15 sudah merged ke main.
Task selanjutnya untuk saya: T16 (Category Management).
```

---

## 12. Eskalasi

Urutan eskalasi kalau ada konflik atau masalah serius:

1. Diskusi 1-on-1 antara anggota yang bersangkutan.
2. Kalau tidak selesai → bawa ke standup grup.
3. Kalau tidak selesai → tag team lead di WA.
4. Kalau menyangkut keputusan produk besar → tunggu sync meeting Jumat.

Goal: setiap masalah harus ada keputusan dalam **48 jam**.
