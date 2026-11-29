# T21: Worker Dashboard + Earnings Summary


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Dashboard pekerja menampilkan semua job aktif, earnings, dan statistik. Ini motivasi utama pekerja untuk tetap aktif di platform.

Diagram:  
![Diagram untuk T21][image25]  
Apa yang harus dilakukan:

* Create worker dashboard at apps/web/app/dashboard/pekerja/page.tsx:  
* Protected route: redirect to /masuk if not authenticated, redirect to /dashboard if role \!== WORKER  
* Layout: sidebar navigation (from T13 shared layout) + main content area  
* **Availability Toggle** section (top bar):  
* Switch toggle: "Tersedia" (available) / "Tidak Tersedia" (unavailable)  
* PATCH /api/users/me/availability with { is_available: boolean }  
* Visual indicator: green dot when available, gray when unavailable  
* Toast confirmation: "Status diperbarui" on success  
* **Pekerjaan Tersedia** (Available Jobs Nearby) section:  
* Fetch from /api/matches/nearby — jobs within worker's service radius  
* Card grid: each card shows job title, category badge, distance (km), budget range, posted time (relative)  
* "Lihat Detail" link to /pekerjaan/{id} (T20)  
* Empty state: "Tidak ada pekerjaan di sekitar Anda saat ini" with illustration  
* Filter by category (dropdown from /api/categories)  
* **Pekerjaan Aktif** (Active Jobs) section:  
* Fetch from /api/jobs?worker_id=me&status=assigned,in_progress  
* Each card: job title, client name, status badge, action button ("Mulai" / "Selesai")  
* Click navigates to /pekerjaan/{id} for full detail  
* **Ringkasan Penghasilan** (Earnings Summary) section:  
* Fetch from /api/users/me/earnings — aggregate of completed jobs  
* Stats cards: Total pekerjaan selesai, Total pendapatan (Rp), Rating rata-rata, Bulan ini  
* Simple bar chart (recharts) showing monthly earnings last 6 months  
* Note: In Phase 1, earnings \= sum of job budgets for completed jobs (no real payment tracking)  
* **Riwayat Pekerjaan** (Job History) section:  
* Paginated table of past jobs: tanggal, judul, klien, status, pembayaran  
* Status badge colors: completed=green, cancelled=red, reviewed=blue  
* Create earnings API at apps/web/app/api/users/me/earnings/route.ts:  
* GET: Query jobs table where worker_id \= current_user and status IN ('completed', 'reviewed')  
* Return: { total_jobs, total_earnings, avg_rating, monthly_breakdown: \[{month, count, total}\] }  
* RLS: Worker can only see own earnings  
* Create nearby matches endpoint adjustment:  
* Ensure /api/matches/nearby (from T15) supports worker-side querying: "show me jobs near my location"  
* Filter: job.status \= 'open', ST_DWithin(job.location, worker.location, worker.service_radius)  
* Sort by distance ascending, limit 20

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO real payment tracking (Phase 2) — earnings \= sum of job budgets  
* NO earnings withdrawal or payout functionality  
* NO push notifications for new nearby jobs (Phase 3)  
* NO complex analytics or data export  
* NO chat shortcut to client (Phase 2)

Dependensi:  
Depends On: T18, T19  
Blocks: T25  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Worker views dashboard with available jobs nearby  
    Tool: Playwright  
    Preconditions: Worker logged in, is_available=true, 5 open jobs within 5km radius  
    Steps:  
      1\. Navigate to /dashboard/pekerja  
      2\. Assert \[data-testid="availability-toggle"\] is checked/on  
      3\. Assert \[data-testid="nearby-jobs"\] section is visible  
      4\. Assert \[data-testid="job-card"\] count \>= 1  
      5\. Assert each card shows: title, category badge, distance in km, budget  
      6\. Click "Lihat Detail" on first card → assert navigation to /pekerjaan/{id}  
      7\. Screenshot: .sisyphus/evidence/task-21-nearby-jobs.png  
    Expected Result: Dashboard loads with nearby jobs, cards display correct data, navigation works  
    Failure Indicators: Empty state shown despite available jobs, wrong distance, broken navigation  
    Evidence: .sisyphus/evidence/task-21-nearby-jobs.png

  Scenario: Worker toggles availability off  
    Tool: Playwright  
    Preconditions: Worker logged in, currently is_available=true  
    Steps:  
      1\. Navigate to /dashboard/pekerja  
      2\. Assert toggle shows "Tersedia"  
      3\. Click \[data-testid="availability-toggle"\]  
      4\. Wait for API response (timeout: 5s)  
      5\. Assert toggle now shows "Tidak Tersedia"  
      6\. Assert toast notification "Status diperbarui" appears  
      7\. Refresh page → assert toggle still shows "Tidak Tersedia"  
      8\. Screenshot: .sisyphus/evidence/task-21-toggle-off.png  
    Expected Result: Availability toggled, persisted to DB, UI reflects new state after refresh  
    Failure Indicators: Toggle doesn't persist, no toast, reverts on refresh  
    Evidence: .sisyphus/evidence/task-21-toggle-off.png

  Scenario: Worker views earnings summary  
    Tool: Playwright  
    Preconditions: Worker with 10 completed jobs, total Rp 5,000,000 earnings, 4.5 avg rating  
    Steps:  
      1\. Navigate to /dashboard/pekerja  
      2\. Scroll to \[data-testid="earnings-summary"\]  
      3\. Assert stat card "Total Pekerjaan" shows "10"  
      4\. Assert stat card "Total Pendapatan" shows "Rp 5.000.000"  
      5\. Assert stat card "Rating" shows "4.5"  
      6\. Assert \[data-testid="earnings-chart"\] (bar chart) is visible  
      7\. Screenshot: .sisyphus/evidence/task-21-earnings.png  
    Expected Result: All stat cards show correct values, chart renders  
    Failure Indicators: Wrong totals, missing chart, NaN values, Rp formatting wrong  
    Evidence: .sisyphus/evidence/task-21-earnings.png

  Scenario: Worker dashboard empty state  
    Tool: Playwright  
    Preconditions: New worker account, no jobs, no earnings, is_available=false  
    Steps:  
      1\. Navigate to /dashboard/pekerja  
      2\. Assert \[data-testid="nearby-jobs-empty"\] shows "Tidak ada pekerjaan di sekitar Anda"  
      3\. Assert \[data-testid="active-jobs-empty"\] shows empty state  
      4\. Assert earnings stats show 0 / Rp 0 / 0.0  
      5\. Screenshot: .sisyphus/evidence/task-21-empty-state.png  
    Expected Result: All sections show appropriate empty states, no errors  
    Failure Indicators: Errors, broken layout, undefined/null displayed  
    Evidence: .sisyphus/evidence/task-21-empty-state.png  
Pesan Commit:  
feat(ui): add worker dashboard with availability toggle, nearby jobs, and earnings summary
