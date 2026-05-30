# T41: B2B SaaS Dashboard


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** B2B dashboard adalah 'command center' untuk perusahaan — lihat semua pekerja, job, attendance, payroll dalam satu tempat.

Diagram:  
![Diagram untuk T41][image45]  
Apa yang harus dilakukan:

* Create B2B dashboard layout at apps/web/app/(dashboard)/b2b/layout.tsx:  
* Sidebar navigation (collapsible on mobile) with menu items:  
* "Beranda" (Home/Overview) — /b2b  
* "Pekerja" (Workers) — /b2b/pekerja  
* "Kehadiran" (Attendance) — /b2b/kehadiran  
* "Jadwal Shift" (Shift Schedule) — /b2b/jadwal  
* "Penggajian" (Payroll) — /b2b/penggajian  
* "Pengaturan" (Settings) — /b2b/pengaturan  
* Top bar: org name + logo (from organizations table), notification bell (from T39), user avatar + dropdown  
* Use Lucide icons: Building2, Users, Clock, Calendar, Wallet, Settings, Bell  
* Responsive: sidebar collapses to hamburger menu on mobile (\< 768px)  
* Auth guard: redirect to /masuk if not authenticated, redirect to / if not org member  
* Create B2B Overview page at apps/web/app/(dashboard)/b2b/page.tsx:  
* Summary cards row (4 cards):  
* Total Pekerja Aktif (active workers count)  
* Kehadiran Hari Ini (today's attendance: present/total)  
* Shift Berjalan (in-progress shifts today)  
* Gaji Bulan Ini (this month's total payroll, status breakdown)  
* Recent activity feed (last 10 events: new attendance, shift changes, payroll updates)  
* Quick actions: "Tambah Pekerja", "Buat Shift", "Hitung Gaji"  
* Create Workers management page at apps/web/app/(dashboard)/b2b/pekerja/page.tsx:  
* Table view using @tanstack/react-table:  
* Columns: Foto, Nama, Telepon, Kategori, Status (online/offline), Rating, Aksi  
* Sortable by name, rating, status  
* Searchable by name or phone  
* Pagination (10 per page)  
* "Undang Pekerja" (Invite Worker) button → modal with email/phone input  
* Worker detail slide-over panel: profile info, attendance history, shift history, payroll history  
* Fetch from: GET /api/organizations/{id}/members, GET /api/profiles/{workerId}  
* Create Attendance overview page at apps/web/app/(dashboard)/b2b/kehadiran/page.tsx:  
* Date picker (default: today)  
* Summary bar: Hadir (present), Terlambat (late), Tidak Hadir (absent), Izin (leave)  
* Table: Nama Pekerja, Jam Masuk, Jam Keluar, Status, Durasi, Lokasi (link to map)  
* Map view toggle: show attendance locations on Leaflet map (from react-leaflet used in T36)  
* Fetch from: GET /api/attendance?org_id=X&date=Y  
* Create Shift Calendar page at apps/web/app/(dashboard)/b2b/jadwal/page.tsx:  
* Weekly calendar view (Mon-Sun):  
* Time slots on Y-axis (06:00-22:00)  
* Days on X-axis  
* Shifts rendered as colored blocks (color per worker)  
* Click block → shift detail modal  
* "Buat Shift Baru" (New Shift) button → creation form modal:  
* Fields: Pekerja (worker dropdown), Judul, Tanggal Mulai, Jam Mulai, Jam Selesai, Lokasi (optional), Berulang? (toggle + recurrence rule)  
* POST /api/shifts  
* Week navigation: prev/next week buttons, "Minggu Ini" reset  
* Conflict indicator: highlight if worker has overlapping shifts (red border)  
* Fetch from: GET /api/shifts?org_id=X&week=Y  
* Create Payroll management page at apps/web/app/(dashboard)/b2b/penggajian/page.tsx:  
* Period selector: pay_period_start + pay_period_end date pickers  
* "Hitung Gaji" (Calculate Payroll) button → calls POST /api/payroll/calculate → shows loading → refreshes table  
* Payroll table using @tanstack/react-table:  
* Columns: Nama Pekerja, Total Jam, Lembur, Gaji Pokok, Potongan, Gaji Bersih, Status, Aksi  
* Status badges: Draft (gray), Calculated (blue), Approved (green), Paid (purple)  
* Actions: Setujui (Approve), Tandai Dibayar (Mark Paid), Edit Potongan (Edit Deductions)  
* Summary footer row: totals for hours, overtime, gross, deductions, net  
* Bulk actions: "Setujui Semua" (Approve All), "Tandai Semua Dibayar" (Mark All Paid)  
* Deduction edit modal: notes field + deduction amount → PUT /api/payroll/{id}  
* Fetch from: GET /api/payroll?org_id=X&period_start=Y&period_end=Z  
* Create Org Settings page at apps/web/app/(dashboard)/b2b/pengaturan/page.tsx:  
* Org profile form: nama organisasi, alamat, logo upload, tipe bisnis  
* Member management: list members with roles, change role dropdown, remove member  
* Payroll settings: default hourly rate, overtime threshold, overtime multiplier  
* Danger zone: "Hapus Organisasi" with confirmation modal  
* Create shared B2B components in apps/web/components/b2b/:  
* SummaryCard.tsx — reusable card with icon, label, value, optional trend indicator  
* StatusBadge.tsx — colored badge for status values (reuse across attendance, payroll, shifts)  
* WeekCalendar.tsx — the weekly calendar grid component (used by shift page)  
* OrgGuard.tsx — auth + org membership guard wrapper component

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO real-time updates via Supabase Realtime (use manual refresh/polling for now)  
* NO drag-and-drop shift scheduling (click-to-create only)  
* NO export to PDF/Excel (Phase 4+ feature)  
* NO multi-org switching (one org per dashboard session)  
* NO custom theming per org — use GaweanID standard theme

Dependensi:  
Depends On: T35, T36, T38, T40  
Blocks: T43  
Referensi:

* apps/web/app/(dashboard)/layout.tsx — T14's dashboard layout with sidebar navigation pattern. B2B dashboard follows the same structure but with different menu items and org-scoped auth guard.  
* apps/web/app/(dashboard)/dashboard/page.tsx — T18's client/worker dashboard with summary cards and data fetching. Follow same SWR/fetch pattern for B2B overview cards.  
* apps/web/app/(dashboard)/pekerjaan/page.tsx — T17's job listing with @tanstack/react-table. Follow same table setup: column definitions, sorting, pagination, search filter.  
* apps/web/components/ui/ — T7's shared UI components from packages/ui. Reuse Button, Input, Modal, Card, etc.  
* apps/web/components/map/ — T36's attendance map components with react-leaflet. Reuse for attendance page map view toggle. **API/Type References** (contracts to implement against):  
* packages/types/src/organization.ts — T35's org types (Organization, OrgMember, OrgRole). Used for sidebar org display and member management.  
* packages/types/src/attendance.ts — T36's attendance types. Used for attendance table columns and map markers.  
* packages/types/src/shift.ts — T37's shift types. Used for calendar blocks and shift creation form.  
* packages/types/src/payroll.ts — T40's payroll types. Used for payroll table columns and status badges.  
* packages/types/src/notification.ts — T39's notification types. Used for notification bell component.  
* apps/web/app/api/organizations/ — T35's org endpoints for member list, role management  
* apps/web/app/api/attendance/ — T36's attendance endpoints for daily log view  
* apps/web/app/api/shifts/ — T37's shift endpoints for calendar data  
* apps/web/app/api/payroll/ — T40's payroll endpoints for calculation, approval, payment  
* apps/web/app/api/notifications/ — T39's notification endpoints for bell count + list **External References** (libraries and frameworks):  
* @tanstack/react-table: https://tanstack.com/table/latest/docs/guide/introduction — Table setup with sorting, filtering, pagination  
* recharts: https://recharts.org/en-US/api — For summary chart on overview page (optional small trend chart in cards)  
* react-leaflet: https://react-leaflet.js.org/docs/start-introduction/ — Attendance location map view  
* Lucide React: https://lucide.dev/guide/packages/lucide-react — All icons for sidebar, cards, actions  
* date-fns: https://date-fns.org/docs/format — Date formatting for calendar, attendance dates, payroll periods

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: B2B Dashboard navigation and overview  
    Tool: Playwright  
    Preconditions:  
      - Org admin user authenticated  
      - Org has 5 workers, 3 attendance logs today, 2 active shifts, payroll records for this month  
    Steps:  
      1\. Navigate to /b2b  
      2\. Assert sidebar visible with 6 menu items: 'Beranda', 'Pekerja', 'Kehadiran', 'Jadwal Shift', 'Penggajian', 'Pengaturan'  
      3\. Assert overview cards visible: '.summary-card' count \= 4  
      4\. Assert first card shows '5' (total pekerja aktif)  
      5\. Assert second card shows '3/5' (kehadiran hari ini)  
      6\. Click sidebar 'Pekerja' → Assert URL is /b2b/pekerja  
      7\. Click sidebar 'Kehadiran' → Assert URL is /b2b/kehadiran  
      8\. Click sidebar 'Jadwal Shift' → Assert URL is /b2b/jadwal  
      9\. Click sidebar 'Penggajian' → Assert URL is /b2b/penggajian  
      10\. Click sidebar 'Pengaturan' → Assert URL is /b2b/pengaturan  
    Expected Result: All sidebar links navigate correctly, overview data shows live counts  
    Failure Indicators: Missing menu items, broken links, cards show 0 or loading forever  
    Evidence: .sisyphus/evidence/task-41-b2b-nav-overview.png

  Scenario: Workers table with search and pagination  
    Tool: Playwright  
    Preconditions: Org with 15 workers (for pagination test)  
    Steps:  
      1\. Navigate to /b2b/pekerja  
      2\. Assert table visible with columns: Foto, Nama, Telepon, Kategori, Status, Rating, Aksi  
      3\. Assert table shows 10 rows (first page of 15)  
      4\. Click next page button → Assert table shows 5 rows (second page)  
      5\. Type 'Budi' in search input → Assert table filters to workers matching 'Budi'  
      6\. Click 'Undang Pekerja' button → Assert modal appears with email/phone input  
      7\. Click column header 'Rating' → Assert table sorts by rating descending  
    Expected Result: Table renders with sorting, search, pagination, invite modal  
    Failure Indicators: Table empty, pagination broken, search doesn't filter, modal doesn't appear  
    Evidence: .sisyphus/evidence/task-41-b2b-workers-table.png

  Scenario: Shift calendar view and creation  
    Tool: Playwright  
    Preconditions: Org with 3 shifts this week  
    Steps:  
      1\. Navigate to /b2b/jadwal  
      2\. Assert weekly calendar grid visible with time slots (06:00-22:00)  
      3\. Assert 3 shift blocks rendered on the calendar  
      4\. Click a shift block → Assert detail modal shows shift info (title, worker, time, location)  
      5\. Click 'Buat Shift Baru' button → Assert creation form modal  
      6\. Fill form: select worker from dropdown, set title 'Shift Pagi', set date, set times 08:00-16:00  
      7\. Submit form → Assert new shift block appears on calendar  
      8\. Click next week arrow → Assert calendar advances one week  
    Expected Result: Calendar shows shifts as blocks, creation works, navigation works  
    Failure Indicators: No shift blocks visible, form submission fails, calendar doesn't advance  
    Evidence: .sisyphus/evidence/task-41-b2b-shift-calendar.png

  Scenario: Payroll calculation and approval flow  
    Tool: Playwright  
    Preconditions: Org with workers who have attendance data for March 2026  
    Steps:  
      1\. Navigate to /b2b/penggajian  
      2\. Set period: 2026-03-01 to 2026-03-31 in date pickers  
      3\. Click 'Hitung Gaji' button → Assert loading spinner → Assert table populates  
      4\. Assert table rows show worker names, hours, amounts  
      5\. Assert status badges show 'Calculated' (blue) for all rows  
      6\. Assert summary footer shows correct totals  
      7\. Click 'Setujui' on first row → Assert status changes to 'Approved' (green)  
      8\. Click 'Tandai Dibayar' on approved row → Assert status changes to 'Paid' (purple)  
    Expected Result: Full payroll flow: calculate → table → approve → mark paid  
    Failure Indicators: Calculate button errors, table empty, status doesn't update  
    Evidence: .sisyphus/evidence/task-41-b2b-payroll-flow.png

  Scenario: Unauthenticated user redirected from B2B dashboard  
    Tool: Playwright  
    Preconditions: No active session (logged out)  
    Steps:  
      1\. Navigate to /b2b directly  
      2\. Assert redirect to /masuk (login page)  
      3\. Log in as a user who is NOT an org member  
      4\. Navigate to /b2b → Assert redirect to / (homepage, not org member)  
    Expected Result: Non-authenticated and non-member users cannot access B2B dashboard  
    Failure Indicators: Dashboard loads for unauthenticated user, no redirect for non-member  
    Evidence: .sisyphus/evidence/task-41-b2b-auth-guard.png  
Pesan Commit:  
feat(b2b): add B2B SaaS dashboard with worker, attendance, shift, payroll, and settings pages
