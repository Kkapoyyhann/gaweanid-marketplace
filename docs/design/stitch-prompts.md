# Google Stitch Design Prompts — Phase 1 GaweanID

Dokumen ini berisi prompt detail yang siap di-paste ke [Google Stitch](https://stitch.withgoogle.com)
untuk men-generate desain UI semua halaman Phase 1.

## Visual System (berlaku untuk SEMUA halaman)

- **Primary color**: deep blue `#1E40AF` — untuk CTA, link, brand element.
- **Accent color**: warm orange `#F97316` — untuk highlight rating, action sekunder, badge urgent.
- **Background**: clean white `#FFFFFF` dengan light gray sections `#F9FAFB`.
- **Typography**: Inter atau Plus Jakarta Sans. Heading bold, body regular.
- **Style**: modern, bersih, minimalis, Indonesian-friendly. Reference: Gojek, Tokopedia, Halodoc.
- **Mobile-first**: desain di canvas mobile (375px), pikirkan adaptasi tablet (768px) dan
  desktop (1280px).
- **Bahasa**: SEMUA copy UI harus dalam Bahasa Indonesia.
- **Icon library**: Lucide Icons (heart, star, map-pin, etc.).
- **Spacing**: konsisten — gunakan kelipatan 4px (4, 8, 12, 16, 24, 32, 48).

---

## 1. Landing Page / Beranda

**Purpose**: Halaman publik pertama. Calon klien dan calon pekerja datang ke sini untuk memahami
produk dan mendaftar.

**Prompt**:

> Design a modern marketplace landing page for "GaweanID", an Indonesian informal-services
> platform connecting clients with local workers (tukang AC, listrik, kebersihan, dll).
> Use a deep blue (#1E40AF) primary color, warm orange (#F97316) accents, white background,
> Inter font.
>
> **Sections** (top to bottom):
> 1. **Sticky navbar**: GaweanID logo (blue), nav items "Cari Jasa" / "Jadi Pekerja" / "Tentang",
>    secondary button "Masuk" (outline), primary button "Daftar" (filled blue).
> 2. **Hero**: large headline "Temukan Jasa Terpercaya di Sekitarmu", subhead "Lebih dari 80
>    juta pekerja informal Indonesia, satu platform.", primary CTA "Cari Jasa" + secondary CTA
>    "Daftar Jadi Pekerja". Right side: friendly illustration of a worker (tukang) with helmet
>    and toolbox.
> 3. **Cara Kerja** (3-step section): icons + titles "Cari" → "Pesan" → "Selesai" with brief
>    Indonesian description under each.
> 4. **Kategori** (8-card grid, 4 per row on desktop, 2 on mobile): icon + name for AC &
>    Pendingin, Pipa & Ledeng, Listrik, Kebersihan, Tukang Bangunan, Cat & Finishing, Taman &
>    Landscape, Pindahan.
> 5. **Testimoni** (3 cards horizontal): user photo, name, quote, 5 stars. Use Indonesian names
>    (e.g., "Ibu Sari, Jakarta Selatan").
> 6. **CTA banner**: blue background, headline "Siap Mulai?", buttons "Cari Jasa" + "Daftar Jadi
>    Pekerja".
> 7. **Footer**: 4 columns (Tentang, Layanan, Bantuan, Sosial Media), copyright 2026 GaweanID.

---

## 2. Login Page / Masuk

**Purpose**: User existing masuk pakai email + password atau phone + OTP.

**Prompt**:

> Design a clean login page for GaweanID. Centered card layout (max width 400px), white card on
> light gray background. Logo at top (blue GaweanID).
>
> **Tabs di atas form**: "Email" | "Nomor HP" (Bahasa Indonesia "Masuk dengan").
>
> **Email tab**: input "Email" with email icon, input "Kata Sandi" with eye toggle, primary
> button "Masuk" (full width, blue), link "Lupa sandi?" right-aligned.
>
> **Phone tab**: input "Nomor HP" with +62 prefix, primary button "Kirim Kode OTP".
>
> Below form: divider with "atau", text "Belum punya akun? **Daftar di sini**" (bold link blue).
>
> Make it mobile-first. Card stays centered on all viewports. All text Bahasa Indonesia.

---

## 3. Registration — Client / Daftar Klien

**Purpose**: Pendaftaran calon klien (rumah tangga atau usaha kecil).

**Prompt**:

> Design a registration form for clients on GaweanID. Centered card on light gray bg, with a
> stepper at top (Step 1 of 2). Logo + tagline "Daftar sebagai Pencari Jasa".
>
> **Step 1 — Akun**:
> - Input "Nama Lengkap"
> - Input "Email" (with email icon)
> - Input "Nomor HP" with +62 prefix
> - Input "Kata Sandi" with strength indicator (lemah/sedang/kuat)
> - Checkbox "Saya setuju dengan **Syarat & Ketentuan** dan **Kebijakan Privasi**"
> - Primary button "Lanjut" (full width blue)
>
> **Step 2 — Lokasi**:
> - Map pin-drop component (Leaflet style) showing Jakarta default
> - Text input "Alamat" (auto-fill from pin)
> - Primary button "Selesai" + secondary "Kembali"
>
> Right column on desktop: friendly illustration of a person on a phone. Hide on mobile.

---

## 4. Registration — Worker / Daftar Pekerja

**Purpose**: Pendaftaran calon pekerja informal.

**Prompt**:

> Design a multi-step registration form for workers (tukang/teknisi). 4 steps with progress bar
> at top.
>
> **Step 1 — Akun**: Nama lengkap, email, nomor HP +62, kata sandi.
>
> **Step 2 — Profil Pekerja**: Foto profil upload (drag & drop area), bio textarea (max 500 char,
> placeholder "Ceritakan pengalaman kerja Anda..."), input "Tarif per Jam (Rp)" with prefix Rp.
>
> **Step 3 — Kategori & Layanan**:
> - Multi-select chip group for 8 categories (AC & Pendingin, Pipa & Ledeng, Listrik, etc.).
>   Selected chips turn orange (#F97316).
> - Free-text input "Keahlian khusus" (comma-separated tags).
>
> **Step 4 — Area Layanan**:
> - Map pin-drop showing worker's home base
> - Slider "Radius Layanan" 1–50 km, default 5 km
> - Visual radius circle on map updates as slider moves
> - Primary button "Selesai Daftar"
>
> Each step has Lanjut/Kembali buttons. Step indicator at top shows 1, 2, 3, 4 with checkmarks
> for completed steps.

---

## 5. Client Dashboard / Beranda Klien

**Purpose**: Halaman utama klien setelah login.

**Prompt**:

> Design the client dashboard for GaweanID. Layout: left sidebar (Beranda/Buat Pekerjaan/Pekerjaan
> Saya/Profil), top bar with notification bell + avatar dropdown. Main content area:
>
> 1. **Greeting**: "Halo, Sari!" + "Hari ini Jumat, 5 Maret 2026"
> 2. **Stats row** (3 cards): "Pekerjaan Aktif: 2", "Pekerjaan Selesai: 8", "Total Pengeluaran:
>    Rp 2.450.000". Each card: icon (briefcase, check, wallet), big number, label.
> 3. **Quick action**: large card with orange (#F97316) button "+ Buat Pekerjaan Baru".
> 4. **Pekerjaan Terbaru** (table or card list, last 5): Title, kategori badge, status badge
>    (with color: open=blue, in_progress=orange, completed=green), date.
> 5. **Pekerja Terdekat Anda** (3 cards horizontal): Photo + name + rating stars + categories
>    + "Lihat Profil" button.
>
> Mobile: sidebar collapses to bottom tab bar with 4 icons. Stats stack vertically.

---

## 6. Worker Dashboard / Beranda Pekerja

**Purpose**: Halaman utama pekerja setelah login.

**Prompt**:

> Design the worker dashboard for GaweanID.
>
> **Top bar special element**: large toggle "Tersedia Sekarang" — green dot when on, gray when
> off. Right side: rating stars + "(48 ulasan)".
>
> **Stats row** (4 cards): "Pekerjaan Hari Ini: 2", "Pekerjaan Bulan Ini: 12", "Penghasilan
> Bulan Ini: Rp 4.200.000", "Rating: 4.7 ★ ".
>
> **Pekerjaan Tersedia di Sekitarmu** (card list with map preview):
> - Each card: title, category chip, distance badge ("2,3 km dari Anda" - orange), budget range,
>   urgency badge (Segera = red, Hari Ini = orange, Minggu Ini = yellow), "Lamar" button (primary
>   blue).
> - Empty state: illustration + "Tidak ada pekerjaan di sekitar Anda saat ini" + tip
>   "Pastikan toggle Tersedia aktif".
>
> **Pekerjaan Aktif Saya**: list of in-progress jobs with action button per status (Mulai /
> Selesai / Konfirmasi).
>
> **Penghasilan 6 Bulan Terakhir**: simple bar chart (recharts style), x-axis bulan, y-axis Rp.

---

## 7. Job Posting Form / Buat Pekerjaan

**Purpose**: Form klien buat post pekerjaan baru.

**Prompt**:

> Design a job posting form for clients. Single-column layout, max width 720px, white card.
> Title "Buat Pekerjaan Baru" + subtitle "Ceritakan kebutuhan Anda, kami carikan pekerja
> terdekat".
>
> **Fields** (top to bottom):
> 1. **Kategori** dropdown — show category icon + name
> 2. **Judul Pekerjaan** input (placeholder: "Contoh: Servis AC 2 unit di rumah")
> 3. **Deskripsi** textarea, 6 rows, placeholder "Jelaskan detail pekerjaan, kondisi, dan
>    apa yang sudah dicoba..."
> 4. **Lokasi** Leaflet map pin-drop, with "Cari alamat..." input on top, address auto-fill below
> 5. **Budget** two side-by-side inputs (Rp Min — Rp Max) with Rp prefix and currency formatting
> 6. **Urgensi** segmented control: "Segera" (red), "Hari Ini" (orange), "Minggu Ini" (yellow),
>    "Fleksibel" (gray)
> 7. **Tanggal Diharapkan** (optional) date picker
>
> Footer: large primary button "Posting Pekerjaan" + secondary "Simpan sebagai Draft".
>
> All field labels and placeholders in Bahasa Indonesia.

---

## 8. Job Listing / Cari Jasa

**Purpose**: Browsing jobs (untuk pekerja) atau jobs sendiri (untuk klien).

**Prompt**:

> Design a job listing page with filters and search.
>
> **Top bar**:
> - Search input "Cari pekerjaan..." with magnifier icon
> - Filter button (opens slide-over) with badge showing active filter count
> - Sort dropdown: "Terbaru / Terdekat / Budget Tertinggi"
>
> **Filter slide-over** (right drawer):
> - Kategori (multi-select chips)
> - Status (radio: Semua / Dibuka / Berlangsung / Selesai)
> - Urgensi (multi-select chips)
> - Range jarak (slider 1–50 km)
> - "Terapkan Filter" button at bottom
>
> **Main content** — card list (1 card per row):
> - Job title (bold, 16px)
> - Kategori badge (blue) + Urgensi badge (color-coded)
> - Description preview (2 lines, ellipsis)
> - Bottom row: location text with pin icon, distance badge, budget range with Rp formatting
> - Right side: "Lihat Detail" button
>
> Empty state: illustration + "Belum ada pekerjaan yang cocok" + suggestion to widen filters.
> Pagination at bottom (1 2 3 ... Next).

---

## 9. Job Detail Page / Detail Pekerjaan

**Purpose**: Halaman detail satu pekerjaan, action button bergantung pada role + status.

**Prompt**:

> Design a job detail page with rich information layout.
>
> **Top section**: breadcrumb "Pekerjaan / [judul]". Status badge prominent (color per status).
> Title H1, posted-by row (avatar + name + rating + "Diposting 2 jam lalu").
>
> **Main two-column layout** (single column on mobile):
> Left (60%):
> - Description full text
> - Detail card: kategori, urgensi, tanggal diharapkan, budget range
> - Map preview (Leaflet, read-only) showing job location with 5km radius circle
>
> Right (40%):
> - Action panel sticky:
>   - If WORKER + status=open: large primary button "Lamar Pekerjaan Ini"
>   - If WORKER + already applied: disabled button "Sudah Melamar" + timestamp
>   - If CLIENT (own job, status=open): "Edit" + "Batalkan" buttons
>   - If CLIENT (own job, status=matching): "Lihat Pelamar (3)" button
>   - If status=in_progress: status display + "Selesaikan Pekerjaan" button (CLIENT) or "Mulai/Selesai" (WORKER)
> - Status timeline (vertical stepper): Dibuka → Mencocokkan → Ditugaskan → Berlangsung →
>   Selesai → Diulas. Active step orange, past steps green check, future steps gray.
>
> **Applicant List section** (only when CLIENT + status=matching): expandable list of cards with
> applicant info: avatar, name, rating, distance, "Terima" + "Tolak" buttons.

---

## 10. Worker Public Profile / Profil Pekerja

**Purpose**: Halaman publik profil pekerja (yang dilihat klien sebelum hire).

**Prompt**:

> Design a worker public profile page.
>
> **Hero card** (top): large avatar (circle, 96px), full name H1, rating row (large stars + "4.7
> dari 5 (48 ulasan)"), Verified badge (Phase 2 — leave space). Online indicator (green dot +
> "Tersedia sekarang"). Primary CTA "Buat Pekerjaan untuknya" (orange, accent color).
>
> **Bio section**: text block from worker_profiles.bio.
>
> **Specs row** (3 mini-cards):
> - "Tarif: Rp 75.000/jam" (price-display component style)
> - "Radius: 5 km dari Cilandak"
> - "Pekerjaan Selesai: 124"
>
> **Kategori Layanan**: row of category badges (blue chips) for each category the worker serves.
>
> **Area Layanan**: Leaflet map showing worker home base + radius circle.
>
> **Ulasan Klien** section: list of review cards (avatar, name, rating stars, comment, date
> "2 hari lalu"). Each card max 200 chars before "Selengkapnya". Pagination 5 per page.
>
> Mobile: hero card stacks vertically, CTA button moves to sticky bottom bar.

---

## 11. Admin Dashboard / Dasbor Admin

**Purpose**: Overview untuk admin panel (di apps/admin).

**Prompt**:

> Design a clean admin dashboard for GaweanID internal team.
>
> **Sidebar** (always visible on desktop): logo, nav items (Beranda, Pengguna, Pekerjaan,
> Kategori, Ulasan), bottom: admin name + logout.
>
> **Main content**:
> 1. Page title "Dasbor Admin" + greeting "Selamat datang, Admin!".
> 2. **Stats grid** (4 cards): "Total Pengguna: 1.234", "Pekerjaan Aktif: 87", "Pekerjaan Bulan
>    Ini: 412", "Rata-rata Rating: 4.6 ★ ". Each card: icon + label + big number + small trend
>    indicator ("↑ 12% dari minggu lalu" green).
> 3. **Aktivitas Terbaru** (timeline): last 10 events — user signup, job posted, review created.
>    Each row: icon + description + relative time.
> 4. **Quick Actions** card: "+ Tambah Kategori", "Lihat Pengguna Baru".
> 5. **Pekerjaan per Kategori** (horizontal bar chart, recharts style).
>
> Desktop-first design. Mobile collapses sidebar to hamburger menu.

---

## 12. Admin — User Management / Manajemen Pengguna

**Purpose**: Tabel kelola user di admin panel.

**Prompt**:

> Design an admin user management page with data table.
>
> **Top bar**: page title "Pengguna" + breadcrumb. Right: button "+ Tambah Pengguna" (only for
> creating admin accounts manually).
>
> **Filters row**: search input "Cari nama atau email", role dropdown (Semua/Klien/Pekerja/Admin),
> status dropdown (Aktif/Suspend), date range.
>
> **Table** (using @tanstack/react-table style):
> - Columns: Foto, Nama, Email, Peran (badge), Status (badge), Tanggal Daftar, Aksi
> - Sortable columns: Nama, Tanggal Daftar
> - Each row clickable → navigates to user detail
> - Aksi column: 3-dot menu with Edit, Suspend, Lihat Profil
> - Pagination at bottom (10/page, with "Menampilkan 1-10 dari 1.234")
>
> Empty state: illustration + "Tidak ada pengguna yang cocok" + reset filter link.

---

## 13. Admin — Job Management / Manajemen Pekerjaan

**Purpose**: Tabel kelola job di admin panel.

**Prompt**:

> Design an admin job management page similar to user management.
>
> **Filters row**: search input "Cari judul pekerjaan", status dropdown (all 7 statuses),
> kategori dropdown, urgency dropdown, date range.
>
> **Table**:
> - Columns: Judul, Klien, Pekerja, Kategori (badge), Status (badge), Lokasi, Tanggal, Aksi
> - Status colors: open=blue, matching=orange, assigned=blue, in_progress=orange, completed=green,
>   reviewed=green, cancelled=red
> - Aksi column: View Detail, Force Cancel (with confirmation modal asking reason)
> - Row hover effect
>
> Detail page navigated from row click: full job info + status timeline + applicants list +
> review (if exists) + admin override actions.

---

## 14. Admin — Category Management / Manajemen Kategori

**Purpose**: CRUD kategori layanan.

**Prompt**:

> Design an admin category management page with simpler layout (only 8-12 rows expected).
>
> **Top bar**: page title "Kategori" + button "+ Tambah Kategori".
>
> **Table**:
> - Columns: Icon, Nama, Slug, Deskripsi, Pekerja Terkait (count), Status, Aksi
> - Aksi column: Edit (pencil icon), Soft Delete (trash icon with confirmation)
>
> **Add/Edit modal** (centered overlay):
> - Input "Nama Kategori" (auto-generates slug as user types)
> - Input "Slug" (read-only, derived from name)
> - Icon picker (grid of Lucide icons, click to select)
> - Textarea "Deskripsi" (optional, max 280 char)
> - Toggle "Aktif"
> - Buttons "Simpan" + "Batal"
>
> All in Bahasa Indonesia.

---

## Cara Pakai Prompt Ini

1. Buka [stitch.withgoogle.com](https://stitch.withgoogle.com).
2. Copy satu prompt dari atas → paste ke Stitch.
3. Stitch akan generate beberapa variasi desain.
4. Pilih yang paling cocok, export sebagai PNG/Figma.
5. Simpan di `docs/design/exported/[nama-halaman].png`.
6. Frontend Developer pakai sebagai referensi saat ngoding.

## Catatan untuk UI/UX Designer

- Jangan ubah palette warna — sudah ditetapkan oleh team.
- Kalau Stitch generate desain yang tidak cocok, modifikasi prompt: tambah detail spesifik
  (misal "primary button must be 48px tall").
- Koordinasi dengan Frontend Developer SEBELUM finalisasi — tanyakan apakah feasible.
