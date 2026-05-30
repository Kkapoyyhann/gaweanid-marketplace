# Panduan GitHub Desktop — Tim GaweanID

Panduan ramah pemula untuk berkolaborasi memakai **GitHub Desktop** (bukan command
line). Cocok untuk anggota tim yang belum terbiasa dengan Git.

> Bahasa: istilah teknis dalam Bahasa Inggris, penjelasan dalam Bahasa Indonesia.

---

## 1. Setup

1. Unduh **GitHub Desktop** dari [desktop.github.com](https://desktop.github.com) dan install.
2. Buka aplikasi → **File → Options → Accounts → Sign in** dengan akun GitHub kamu.
3. Clone repo GaweanID: **File → Clone repository → URL** → tempel URL repo →
   pilih folder lokal → **Clone**.
4. Pastikan tool pendukung terpasang: Node.js 20+, pnpm, VS Code, Supabase CLI.

---

## 2. Daily Workflow (Loop Harian)

Ulangi 3 langkah ini setiap hari:

1. **Pull (Fetch Origin)** — klik tombol **Fetch origin** di kanan atas untuk
   menarik perubahan terbaru sebelum mulai kerja.
2. **Code** — buka proyek di VS Code, kerjakan tugasmu.
3. **Commit → Push** — tulis pesan commit, klik **Commit to <branch>**, lalu
   **Push origin**.

> 📌 Selalu **Pull dulu** sebelum mulai, supaya tidak konflik dengan kerja teman.

---

## 3. Branch Naming Convention

Format: `feature/[nama-fitur]`

Contoh:
- `feature/login-page`
- `feature/job-api`
- `feature/geo-matching`

---

## 4. Creating a Feature Branch

1. Di GitHub Desktop: **Current Branch → New Branch**.
2. Beri nama sesuai konvensi (`feature/nama-fitur`).
3. Pastikan dibuat dari `main` yang sudah ter-update (pull dulu).
4. Klik **Create Branch** → otomatis pindah ke branch baru.

---

## 5. Making Commits

- Pilih file yang berubah di panel kiri (centang).
- Tulis **Summary** singkat memakai konvensi:
  - `feat(auth): add login page`
  - `fix(job): fix radius calculation`
- Klik **Commit to feature/...**.

> Buat commit kecil dan sering — lebih mudah di-review dan di-rollback.

### Tabel Konvensi Pesan Commit

| Tipe | Makna |
| :--- | :--- |
| `feat` | fitur baru |
| `fix` | perbaikan bug |
| `docs` | dokumentasi |
| `chore` | konfigurasi/tooling |
| `style` | perubahan tampilan/formatting |

---

## 6. Creating Pull Requests

1. Setelah push, klik **Preview Pull Request** atau **Create Pull Request** di
   GitHub Desktop → membuka GitHub di browser.
2. Isi judul + deskripsi PR (apa yang diubah, cara test, screenshot bila perlu).
3. Pilih reviewer dari tim → **Create pull request**.
4. Tunggu review. Setelah disetujui, **Merge** ke `main`.

---

## 7. Handling Merge Conflicts

1. Saat merge/pull, GitHub Desktop akan memberi tahu jika ada **conflict**.
2. Klik **Open in Visual Studio Code**.
3. Di VS Code, pilih bagian yang benar: **Accept Current / Accept Incoming /
   Accept Both**.
4. Simpan file → kembali ke GitHub Desktop → **Continue Merge**.
5. Commit hasil resolusi → Push.

---

## 8. Common Mistakes & Fixes

| Kesalahan | Akibat | Solusi |
| :--- | :--- | :--- |
| Bekerja langsung di `main` | Risiko merusak kode utama | Selalu buat `feature/...` |
| Lupa **Pull** sebelum kerja | Konflik besar | Fetch origin dulu setiap pagi |
| Commit `node_modules` | Repo membengkak | Pastikan ada di `.gitignore` |
| Commit file `.env` | Bocor kredensial | Jangan commit; pakai `.env.example` |

---

## 9. Emergency: Undo Last Commit

- Jika belum push: **Repository menu → Undo** (atau klik kanan commit terakhir di
  tab **History → Undo commit**). Perubahan kembali ke status uncommitted.
- Jika sudah push: koordinasi dengan team lead sebelum melakukan apa pun.

---

## 10. Team Rules

- ⚠️ **Jangan pernah push langsung ke `main`.**
- ⚠️ **Selalu buat Pull Request** dan minta review.
- ⚠️ **Selalu Pull (Fetch origin)** sebelum mulai kerja.
- Gunakan konvensi nama branch dan pesan commit.
- Jangan commit `node_modules`, `.env`, atau file build.
