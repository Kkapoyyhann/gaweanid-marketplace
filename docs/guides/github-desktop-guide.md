# Panduan GitHub Desktop untuk Tim GaweanID

Panduan ini ditulis untuk anggota tim yang baru pertama kali pakai Git. Kita pakai
**GitHub Desktop** sebagai antarmuka utama — bukan command line — supaya semua orang berada di
halaman yang sama.

> 💡 Kalau kamu sudah terbiasa dengan `git` CLI, silakan tetap pakai. Aturan branching dan PR
> tetap sama.

---

## 1. Setup

1. Install GitHub Desktop dari [desktop.github.com](https://desktop.github.com).
2. Buka aplikasi → **File → Options → Accounts → Sign in to GitHub.com**.
3. Sign in pakai akun GitHub yang sudah diundang ke organisasi GaweanID.
4. **File → Clone Repository → URL** → paste URL repo GaweanID.
5. Pilih lokasi simpan, klik **Clone**.
6. Setelah clone selesai, klik **Open in Visual Studio Code** untuk mulai ngoding.

✅ Cek: kamu seharusnya melihat folder seperti `apps/`, `packages/`, `planning/`, dan `docs/`
di sidebar VS Code.

---

## 2. Daily Workflow — Loop 3 Langkah

Setiap kali mau mulai pekerjaan baru, ulangi 3 langkah ini:

| # | Langkah | Cara di GitHub Desktop |
|---|---------|------------------------|
| 1 | **Pull dulu** | Klik **Fetch origin** di toolbar atas |
| 2 | **Buat branch** | **Branch → New Branch** (lihat aturan di bawah) |
| 3 | **Code → Commit → Push** | Edit file → kembali ke Desktop → tulis pesan commit → **Commit to feature/...** → **Push origin** |

⚠️ **Jangan ngoding di branch `main`.** Selalu buat branch baru dulu.

---

## 3. Aturan Penamaan Branch

Format: `tipe/deskripsi-pendek`

| Tipe | Untuk | Contoh |
|------|-------|--------|
| `feature/` | Fitur baru | `feature/login-page`, `feature/job-posting-form` |
| `fix/` | Perbaikan bug | `fix/radius-calculation`, `fix/login-redirect` |
| `docs/` | Dokumentasi | `docs/update-readme` |
| `chore/` | Tooling / config | `chore/upgrade-deps` |

Aturan singkat:
- Pakai huruf kecil semua.
- Pisah kata dengan tanda hubung (`-`).
- Pendek tapi jelas.
- Hindari spasi, underscore, atau huruf kapital.

---

## 4. Membuat Pesan Commit

Kita pakai konvensi [Conventional Commits](https://www.conventionalcommits.org).

Format: `tipe(scope): deskripsi singkat`

| Tipe | Makna |
|------|-------|
| `feat` | Fitur baru |
| `fix` | Perbaikan bug |
| `docs` | Dokumentasi |
| `chore` | Konfigurasi / tooling |
| `style` | Formatting / styling |
| `refactor` | Refactor tanpa ubah behavior |
| `test` | Tambah / ubah test |

Contoh yang baik:
```
feat(auth): tambah halaman login dengan email
fix(matching): hitung jarak pakai PostGIS bukan haversine
docs(readme): tambah cara setup local dev
chore(deps): upgrade next ke 14.2.13
```

Contoh yang buruk (jangan ditiru):
- ❌ `update`
- ❌ `fix`
- ❌ `WIP`
- ❌ `asdfasdf`

---

## 5. Membuat Pull Request

Setelah push branch, GitHub Desktop akan menunjukkan tombol **Create Pull Request**. Klik itu —
GitHub akan membuka browser ke halaman PR.

Template PR yang baik:

```
## Apa yang berubah
Singkat — 1–2 kalimat.

## Kenapa
Konteks. Task ID kalau ada (misal: "Implementasi T9").

## Checklist
- [ ] Sudah di-test manual
- [ ] Tidak ada console.log yang ketinggalan
- [ ] Label UI dalam Bahasa Indonesia
- [ ] Sudah pull dari main paling baru

## Screenshot (kalau ada perubahan UI)
```

---

## 6. Menangani Merge Conflict

Konflik terjadi ketika ada dua orang ngedit file yang sama di tempat yang sama.

1. Saat klik **Pull origin** atau **Update from main**, GitHub Desktop akan bilang ada konflik.
2. Klik **Open in Visual Studio Code**.
3. VS Code akan menampilkan blok konflik:
   ```
   <<<<<<< HEAD
   kode versi kamu
   =======
   kode versi teman
   >>>>>>> main
   ```
4. Pilih salah satu, atau gabungkan keduanya. Hapus marker `<<<<<<<`, `=======`, `>>>>>>>`.
5. Save file.
6. Kembali ke GitHub Desktop → **Continue merge** → commit hasil resolve.

⚠️ Kalau kamu ragu, **JANGAN** asal pilih. Tanya dulu di grup WhatsApp tim siapa pemilik kode itu.

---

## 7. Kesalahan Umum & Cara Atasi

| Kesalahan | Cara atasi |
|-----------|------------|
| Lupa pull sebelum mulai → konflik | Selalu **Fetch origin** dulu sebelum **New Branch** |
| Push ke main langsung | Branch protection sudah aktif. Tidak akan bisa push. Buat branch + PR. |
| Commit `node_modules/` ikut | `.gitignore` sudah meng-ignore. Kalau terlanjur, hapus dari commit dengan **History → Revert** |
| Commit `.env` (rahasia) | LANGSUNG bilang ke tim — kita perlu rotate kredensial |
| Pesan commit "WIP" | Edit pesan terakhir di Desktop sebelum push: **Branch → Amend last commit** |
| Branch jadi terlalu jauh dari main | **Branch → Update from main** secara berkala |

---

## 8. Emergency: Undo Commit Terakhir

Kalau kamu commit yang salah dan **belum push**:

1. Di Desktop, lihat panel **History**.
2. Klik kanan commit terakhir → **Undo**.
3. File kamu masih ada di working directory, commit-nya hilang.

Kalau **sudah push**:
- Jangan reset force push. Buat commit baru yang membatalkan perubahan, lalu push lagi.
- Atau bilang ke tim minta tolong revert via PR.

---

## 9. Aturan Tim — Wajib Dipatuhi

1. **Tidak pernah push langsung ke `main`.** Selalu via PR.
2. **Selalu pull dulu** sebelum mulai branch baru.
3. **Setiap PR butuh 1 reviewer minimal** sebelum di-merge.
4. **Branch yang sudah di-merge wajib dihapus** (lokal & remote).
5. **`.env` dan secrets tidak pernah di-commit** — gunakan `.env.example` saja.
6. **Commit kecil-kecil** lebih baik daripada satu commit raksasa.

---

## 10. Bahan Bacaan Lanjutan

- GitHub Docs: https://docs.github.com/en/desktop
- Conventional Commits: https://www.conventionalcommits.org
- Belajar Git interaktif: https://learngitbranching.js.org

Kalau bingung, tanya di grup WhatsApp tim — lebih baik bertanya 5 menit daripada konflik 1 jam.
