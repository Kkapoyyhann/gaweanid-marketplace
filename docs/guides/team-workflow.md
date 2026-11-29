# Panduan Alur Kerja & Manajemen Tim — GaweanID

Kontrak kerja tim: peran, sprint, komunikasi, dan Definition of Done. Semua anggota
wajib membaca dokumen ini sebelum mulai.

---

## 1. Team Roles & Responsibilities

| Peran | Anggota | Domain | Fokus Phase 1 |
| :--- | :--- | :--- | :--- |
| UI/UX Designer | Member A | Desain semua halaman via Google Stitch | Generate desain dari prompt |
| Frontend Developer | Member B | Implementasi UI dari desain Stitch | Semua halaman user (Next.js + Tailwind) |
| Backend Dev A | Member C | Auth + Users + Profiles | Supabase Auth, user CRUD, RLS |
| Backend Dev B | Member D | Jobs + Matching + Categories | Job CRUD, PostGIS matching |
| Backend Dev C | Member E | Reviews + Payments + Admin | Rating, admin API, (nanti) escrow |

---

## 2. Phase Roadmap

- **Phase 0 — Fondasi**: monorepo, dokumentasi, schema DB, design prompts.
- **Phase 1 — Core Marketplace** *(PRIORITAS)*: auth, job posting, matching, review, admin.
- **Phase 2 — Trust**: chat, escrow payment, verifikasi identitas, dispute.
- **Phase 3 — B2B & Skala**: organisasi, attendance, scheduling, payroll, analitik.

Checkpoint: setiap akhir fase ada integration test + deployment sebelum lanjut.

---

## 3. Sprint / Cycle Structure

Siklus 1 minggu:
- **Senin** — planning (bagi task per wave).
- **Selasa–Kamis** — eksekusi (ngoding + review).
- **Jumat** — demo + retrospektif singkat.

---

## 4. Task Assignment Flow

Task bergerak melalui kolom:

`Backlog → Todo → In Progress → Review → Done`

Cek dependency matrix (Bagian 3) sebelum mengambil task. Jangan mulai task yang
dependency-nya belum selesai.

---

## 5. Communication Plan

- **Daily standup** di grup WhatsApp (pakai template di bawah).
- **Weekly sync** (Jumat): demo progress, bahas blocker, rencana minggu depan.
- Pertanyaan teknis cepat → grup WA. Diskusi panjang → thread/PR comment.

### Template Standup WhatsApp

```
🟢 Standup [Nama] - [Tanggal]
Kemarin: [apa yang dikerjakan]
Hari ini: [rencana hari ini]
Blocker: [ada kendala?]
```

---

## 6. GitHub Project Board Setup

Gunakan **GitHub Projects** (kanban) dengan kolom:

`Backlog · Todo · In Progress · Review · Done`

Setiap task = satu kartu, di-assign ke satu orang, diberi label fase/wave.

---

## 7. Code Review Guidelines

Yang dicek saat review PR:
- Berfungsi di mobile (375px).
- Mengikuti konvensi penamaan branch & commit.
- Tidak ada `console.log` yang tertinggal.
- Label UI dalam Bahasa Indonesia.
- TypeScript tanpa error, tidak ada `as any`.
- RLS policy ada untuk setiap tabel baru (backend).

---

## 8. Definition of Done per Task

Checklist sebelum task ditandai selesai:
- [ ] Kode berfungsi sesuai acceptance criteria.
- [ ] Sudah dites manual (atau QA scenario lulus).
- [ ] PR dibuat dengan deskripsi jelas.
- [ ] Sudah di-review minimal 1 anggota.
- [ ] Di-merge ke `main` tanpa konflik.

---

## 9. Conflict Resolution

Saat buntu:
1. Tanya di grup WhatsApp.
2. Jika belum terselesaikan → eskalasi ke team lead.
3. Untuk konflik kode (Git) → ikuti panduan GitHub Desktop, Bagian 7.

---

## 10. Environment Setup

Tool wajib:
- Node.js 20+
- pnpm
- VS Code
- GitHub Desktop
- Supabase CLI

Langkah awal: `pnpm install` di root, salin `.env.example` → `.env.local`, lalu
`pnpm dev --filter=@gaweanid/web`.
