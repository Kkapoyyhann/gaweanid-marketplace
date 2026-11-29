# T38: Google Stitch Prompts for Phase 3 Pages (B2B Dashboard, Attendance, Scheduling, Payroll)


Penanggung Jawab:  
UI/UX Designer

**Mengapa task ini penting:** Design prompt Phase 3 memastikan halaman B2B dashboard, attendance, scheduling konsisten dengan desain sebelumnya.

Diagram:  
![Diagram untuk T38][image42]  
Apa yang harus dilakukan:

* **Halaman Dashboard Organisasi** (docs/stitch-prompts/phase3/dashboard-organisasi.md): Prompt must describe:  
* Top bar: org name + logo, subscription plan badge ("Free", "Basic", "Premium"), notification bell  
* Left sidebar navigation: Beranda, Anggota, Jadwal Shift, Absensi, Gaji, Pekerjaan, Pengaturan  
* Main content area: 4 stat cards (Total Pekerja, Hadir Hari Ini, Shift Berjalan, Pengeluaran Bulan Ini)  
* Quick actions: "+ Tambah Anggota", "+ Buat Shift", "+ Posting Pekerjaan"  
* Recent activity feed: latest attendance logs, shift changes, new members  
* Color scheme: primary \#1E40AF, accent \#F97316, bg neutral-50  
* Responsive: sidebar collapses to bottom nav on mobile  
* **Halaman Daftar Anggota Organisasi** (docs/stitch-prompts/phase3/anggota-organisasi.md): Prompt must describe:  
* Page header: "Anggota Organisasi" + "+ Undang Anggota" button  
* Table view: avatar, nama, email, role (badge: Owner/Admin/Manager/Viewer), tanggal bergabung, status (aktif/nonaktif)  
* Role filter dropdown + search bar  
* Invite modal: email input + role selector dropdown + "Kirim Undangan" button  
* Member detail slide-over: edit role dropdown, attendance summary, recent shifts  
* Empty state illustration if no members yet  
* **Halaman Jadwal Shift** (docs/stitch-prompts/phase3/jadwal-shift.md): Prompt must describe:  
* Calendar view: week view (default), month view toggle  
* Each shift block: worker avatar + name, shift title, time range, location name, status color  
* Color coding: biru \= scheduled, hijau \= in_progress, abu \= completed, merah \= cancelled  
* "+" button on each time slot to create new shift  
* Create shift modal: worker dropdown, title, date picker, time range, location (map pin or text), recurring toggle  
* If recurring: RRULE options (Harian/Mingguan + pilih hari + tanggal berakhir)  
* Conflict alert: yellow banner if overlapping shift detected  
* Worker filter: dropdown to view one worker's shifts  
* Mobile: vertical day list view instead of calendar grid  
* **Halaman Absensi / Kehadiran** (docs/stitch-prompts/phase3/absensi.md): Prompt must describe:  
* Two views: "Hari Ini" (live view) and "Riwayat" (history) tabs  
* Hari Ini tab:  
* List of workers: avatar, name, clock-in time, status badge (Tepat Waktu \= hijau, Terlambat \= kuning, Belum Hadir \= merah)  
* Map view: pins showing worker clock-in locations on Leaflet map  
* Clock-in/out buttons (for workers viewing their own page)  
* Riwayat tab:  
* Date range picker + worker filter + status filter  
* Table: tanggal, nama pekerja, jam masuk, jam keluar, total jam, status, lokasi  
* Monthly summary cards per worker: total hari, tepat waktu, terlambat, pulang awal  
* Export button: "Unduh CSV"  
* Worker self-view: big clock-in/clock-out button with GPS indicator  
* **Halaman Penggajian** (docs/stitch-prompts/phase3/penggajian.md): Prompt must describe:  
* Period selector: month/year dropdown  
* Payroll table: worker name, total jam, tarif/jam, total bruto, potongan, total bersih, status badge (Draft/Dihitung/Disetujui/Dibayar)  
* Bulk actions: "Hitung Semua", "Setujui Semua"  
* Individual row: expand to see daily breakdown (date, hours, rate, amount)  
* Payroll detail modal: worker info, attendance summary, shift summary, calculation breakdown  
* Status flow visualization: Draft → Dihitung → Disetujui → Dibayar (step indicator)  
* Total summary card at top: total pekerja, total jam, total pengeluaran  
* Warning indicators: workers with zero hours, incomplete attendance  
* **Halaman Analitik B2B** (docs/stitch-prompts/phase3/analitik.md): Prompt must describe:  
* Date range picker at top  
* KPI cards row: Total Pekerjaan, Pekerjaan Selesai, Rata-rata Rating, Total Pengeluaran  
* Charts (recharts style):  
* Line chart: pekerjaan per bulan (trend)  
* Bar chart: pengeluaran per bulan  
* Pie chart: kategori pekerjaan distribution  
* Horizontal bar: top 5 pekerja by rating  
* Table: recent completed jobs with rating, cost, worker  
* Responsive: charts stack vertically on mobile **General prompt requirements for ALL pages:**  
* Language: ALL labels in Bahasa Indonesia  
* Colors: primary \#1E40AF (deep blue), accent \#F97316 (warm orange), neutral backgrounds  
* Typography: Inter font family, clear hierarchy  
* Modern card-based design with subtle shadows  
* Mobile-first responsive (375px → 1440px)  
* Include empty states, loading skeletons, error states  
* Use Lucide icons consistently  
* Accessibility: sufficient contrast ratios, focus indicators

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT generate actual UI code — prompts only for Google Stitch  
* Do NOT include Phase 1 or Phase 2 pages (those are in T6 and T29)  
* Do NOT reference specific component libraries — describe the visual design generically for Stitch  
* Do NOT add English text in any prompt — everything in Bahasa Indonesia

Dependensi:  
Depends On: T34  
Blocks: T41, T42  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
docs(stitch): add Google Stitch design prompts for Phase 3 B2B pages
