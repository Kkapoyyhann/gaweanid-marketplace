# T24: Admin Panel (Users, Jobs, Categories)


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Admin panel adalah 'ruang kontrol' platform. Bisa melihat semua user, job, kategori, dan mengambil tindakan (ban user, hapus job, dll).

Diagram:  
![Diagram untuk T24][image28]  
Apa yang harus dilakukan:

* Create admin app layout at apps/admin/app/layout.tsx:  
* Admin-specific sidebar navigation: Dashboard, Pengguna, Pekerjaan, Kategori  
* Top bar: admin user name, logout button  
* Protected: redirect to login if not authenticated or not admin role  
* Color scheme: primary \#1E40AF (deep blue), keep same design system tokens  
* Create admin dashboard at apps/admin/app/page.tsx:  
* Fetch from /api/admin/stats  
* Stats cards grid: Total Pengguna, Pekerja Aktif, Pekerjaan Bulan Ini, Ulasan, Kategori  
* Each card: icon, count, trend indicator (% change from last week)  
* Quick action buttons: "Tambah Kategori", "Lihat Pengguna Baru"  
* Create user management page at apps/admin/app/pengguna/page.tsx:  
* Data table component (from packages/ui or local) with:  
* Columns: Nama, Email, Peran (role badge), Status (active/suspended badge), Terdaftar, Aksi  
* Search bar: real-time search by name or email  
* Filter dropdown: All / Client / Worker / Admin  
* Sort by: Terbaru, Terlama, Nama A-Z  
* Pagination controls: Previous/Next + page numbers  
* Row click navigates to user detail  
* Create user detail page at apps/admin/app/pengguna/\[id\]/page.tsx:  
* User info card: nama, email, peran, foto, tanggal daftar, status  
* If worker: worker profile details (skills, rating, completed jobs, service area map)  
* Action buttons:  
* "Suspend" / "Aktifkan" toggle — PATCH /api/admin/users/{id}  
* Confirmation modal: "Yakin ingin men-suspend pengguna ini?"  
* Activity section: recent jobs (last 10)  
* Create job management page at apps/admin/app/pekerjaan/page.tsx:  
* Similar data table pattern as users  
* Columns: Judul, Klien, Pekerja, Kategori, Status (colored badge), Tanggal, Aksi  
* Filter by status: All / Open / Matching / Assigned / In Progress / Completed / Cancelled  
* Filter by category dropdown  
* Create job detail admin view at apps/admin/app/pekerjaan/\[id\]/page.tsx:  
* Full job detail + status timeline (reuse StatusTimeline from T20)  
* Applicant list + review (if exists)  
* Admin actions: "Batalkan Paksa" (force cancel) with reason textarea + confirmation modal  
* Create category management page at apps/admin/app/kategori/page.tsx:  
* Category list with: Nama, Slug, Icon preview, Jumlah Pekerjaan, Status, Aksi  
* "Tambah Kategori" button → modal form: nama, slug (auto-generated from nama), icon (picker), deskripsi  
* Edit button → same modal pre-filled  
* Delete button → confirmation: "Yakin ingin menghapus kategori ini?"  
* Set up apps/admin Next.js app:  
* Separate Next.js app in Turborepo (already scaffolded in T1)  
* Shares packages/ui and packages/db  
* Runs on different port (e.g., localhost:3001) during dev  
* Uses same Supabase instance

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO role management/creation (admin role is seeded)  
* NO bulk operations (no select-all + delete)  
* NO data export/download (CSV, Excel)  
* NO advanced analytics or charts beyond stat cards  
* NO real-time updates (manual refresh)  
* NO separate design system — reuse main app's UI components from packages/ui

Dependensi:  
Depends On: T23  
Blocks: T25  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Admin dashboard loads with correct stats  
    Tool: Playwright  
    Preconditions: Admin logged in, database seeded with test data  
    Steps:  
      1\. Navigate to localhost:3001 (admin app)  
      2\. Assert \[data-testid="stat-total-pengguna"\] shows a number \> 0  
      3\. Assert \[data-testid="stat-pekerja-aktif"\] shows a number  
      4\. Assert \[data-testid="stat-pekerjaan-bulan-ini"\] shows a number  
      5\. Assert all 5 stat cards are visible  
      6\. Screenshot: .sisyphus/evidence/task-24-admin-dashboard.png  
    Expected Result: Dashboard renders with all stats populated from real data  
    Failure Indicators: NaN values, loading spinners stuck, 0 for all stats  
    Evidence: .sisyphus/evidence/task-24-admin-dashboard.png

  Scenario: Admin searches and filters users  
    Tool: Playwright  
    Preconditions: Admin logged in, 20+ users in database  
    Steps:  
      1\. Navigate to /pengguna  
      2\. Assert user table has rows  
      3\. Type "ahmad" in \[data-testid="search-input"\]  
      4\. Wait 500ms for debounce  
      5\. Assert table rows are filtered (fewer rows)  
      6\. Select "Worker" from \[data-testid="filter-role"\] dropdown  
      7\. Assert all visible rows show "Pekerja" role badge  
      8\. Screenshot: .sisyphus/evidence/task-24-user-search.png  
    Expected Result: Search and filter correctly narrow results  
    Failure Indicators: No filtering, all rows still visible, table empty  
    Evidence: .sisyphus/evidence/task-24-user-search.png

  Scenario: Admin suspends a user  
    Tool: Playwright  
    Preconditions: Admin logged in, target user is active  
    Steps:  
      1\. Navigate to /pengguna/{user-id}  
      2\. Assert status badge shows "Aktif"  
      3\. Click \[data-testid="btn-suspend"\]  
      4\. Assert modal appears with "Yakin ingin men-suspend pengguna ini?"  
      5\. Click \[data-testid="btn-konfirmasi"\]  
      6\. Wait for update (timeout: 5s)  
      7\. Assert status badge now shows "Suspended"  
      8\. Assert \[data-testid="btn-aktifkan"\] is now visible (toggle changed)  
      9\. Screenshot: .sisyphus/evidence/task-24-suspend-user.png  
    Expected Result: User suspended, badge updated, action button toggled  
    Failure Indicators: Modal doesn't appear, status not updated, error  
    Evidence: .sisyphus/evidence/task-24-suspend-user.png

  Scenario: Admin creates a new category  
    Tool: Playwright  
    Preconditions: Admin logged in, on category management page  
    Steps:  
      1\. Navigate to /kategori  
      2\. Click \[data-testid="btn-tambah-kategori"\]  
      3\. Assert modal form appears  
      4\. Type "Tukang Las" in \[data-testid="input-nama"\]  
      5\. Assert \[data-testid="input-slug"\] auto-fills with "tukang-las"  
      6\. Select flame icon from icon picker  
      7\. Click \[data-testid="btn-simpan"\]  
      8\. Wait for modal to close (timeout: 5s)  
      9\. Assert "Tukang Las" appears in category table  
      10\. Screenshot: .sisyphus/evidence/task-24-create-category.png  
    Expected Result: Category created, appears in table, slug auto-generated  
    Failure Indicators: Modal doesn't close, category not in table, slug wrong  
    Evidence: .sisyphus/evidence/task-24-create-category.png

  Scenario: Non-admin redirect  
    Tool: Playwright  
    Preconditions: Logged in as regular client (not admin)  
    Steps:  
      1\. Navigate to localhost:3001  
      2\. Assert redirect to login page (URL contains /masuk)  
      3\. Assert admin dashboard is NOT visible  
    Expected Result: Non-admin users cannot access admin panel  
    Failure Indicators: Admin panel loads, no redirect, 500 error  
    Evidence: .sisyphus/evidence/task-24-non-admin-redirect.png  
Pesan Commit:  
feat(admin): add admin panel with dashboard, user management, job management, and categories
