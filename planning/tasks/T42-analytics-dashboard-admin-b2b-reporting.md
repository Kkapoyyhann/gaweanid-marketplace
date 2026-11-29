# T42: Analytics Dashboard — Admin & B2B Reporting


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Analytics dashboard memberikan insight berbasis data — berapa job per bulan, rata-rata rating, revenue trend. Ini yang membuat keputusan bisnis informed.

Diagram:  
![Diagram untuk T42][image46]  
Apa yang harus dilakukan:

* Create admin analytics page at apps/web/app/(dashboard)/admin/analytics/page.tsx:  
* KPI summary cards at top row:  
* Total Pekerjaan (total jobs) — with breakdown by status (buka/berlangsung/selesai)  
* Rata-rata Rating (avg rating) — across all completed jobs with star icon  
* Total Pekerja Aktif (active workers) — workers with is_available \= true  
* Total Klien Aktif (active clients) — users with role='client' who posted a job in last 30 days  
* Total Pendapatan Platform (platform revenue) — sum of transactions.platform_fee where status='completed'  
* Date range filter component (DateRangeFilter):  
* Preset buttons: Minggu Ini, Bulan Ini, 3 Bulan, 6 Bulan, 1 Tahun  
* Custom date range picker (start date + end date)  
* All charts and KPIs react to selected date range  
* Charts section (use recharts library):  
* BarChart — Pekerjaan per Kategori (jobs by category, horizontal bars, sorted desc)  
* LineChart — Tren Pekerjaan (jobs over time, daily/weekly/monthly toggle, line per status)  
* PieChart — Distribusi Status (job status distribution, colored by status)  
* AreaChart — Pendaftaran Pengguna (user registrations over time, stacked area: client vs worker)  
* Data table section:  
* Top 10 Pekerja (by avg rating + completed jobs count) using @tanstack/react-table  
* Top 10 Kategori (by job count) with trend arrow (up/down vs previous period)  
* Create B2B org analytics page at apps/web/app/(dashboard)/b2b/analytics/page.tsx:  
* KPI cards specific to org:  
* Tingkat Kehadiran (attendance rate %) — attendance_logs where status='hadir' / total expected  
* Shift Selesai (completed shifts %) — shifts with status='selesai' / total shifts  
* Total Gaji Bulan Ini (payroll this month) — sum of payroll_records.total_pay for current month  
* Jumlah Pekerja (worker count) — count of org_members where role IN ('worker','supervisor')  
* Rata-rata Jam Kerja (avg work hours) — avg duration from attendance_logs per worker per day  
* Org-specific charts:  
* BarChart — Kehadiran per Minggu (attendance by week, stacked: hadir/izin/alfa)  
* LineChart — Tren Gaji (payroll trend over months)  
* PieChart — Distribusi Pekerja per Peran (workers by org role: worker/supervisor/admin)  
* Worker performance table: name, attendance rate, avg hours, total pay, rating — sortable columns  
* Create shared chart components in apps/web/components/analytics/:  
* KpiCard.tsx — icon, label, value, trend indicator (% change vs previous period)  
* DateRangeFilter.tsx — preset buttons + custom picker, emits { from: Date, to: Date }  
* ChartContainer.tsx — responsive wrapper with loading skeleton, error state, title  
* DataTable.tsx — wrapper around @tanstack/react-table with sorting, pagination  
* Create API endpoints for analytics data:  
* apps/web/app/api/admin/analytics/route.ts — GET with query params ?from=&to=&granularity=daily|weekly|monthly  
* Returns: { kpis: {...}, jobsByCategory: \[...\], jobsTrend: \[...\], statusDistribution: \[...\], userRegistrations: \[...\], topWorkers: \[...\], topCategories: \[...\] }  
* Protected by requireAdmin() middleware  
* Use raw SQL or Supabase .rpc() for aggregate queries (COUNT, SUM, AVG with GROUP BY)  
* apps/web/app/api/b2b/\[orgId\]/analytics/route.ts — GET with same date params  
* Returns: { kpis: {...}, attendanceByWeek: \[...\], payrollTrend: \[...\], roleDistribution: \[...\], workerPerformance: \[...\] }  
* Protected by requireOrgRole(orgId, \['admin', 'supervisor'\]) — only org admins and supervisors  
* Scoped to org_id via RLS + explicit WHERE clause  
* Add Zod validation schemas in packages/types/src/analytics.ts:  
* AnalyticsQuerySchema — validates from, to (ISO date strings), granularity enum  
* AdminAnalyticsResponseSchema — validates full admin analytics response shape  
* OrgAnalyticsResponseSchema — validates full org analytics response shape  
* Install recharts + date-fns (if not already installed):  
* pnpm add recharts date-fns --filter=web  
* pnpm add @tanstack/react-table --filter=web  
* Responsive layout: charts stack vertically on mobile (\< 768px), 2-column grid on tablet, 3-column on desktop  
* Loading states: skeleton placeholders matching chart dimensions while data fetches  
* Error states: inline error message with retry button per chart (not full page error)  
* Empty states: friendly illustration + "Belum ada data untuk periode ini" message

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add real-time auto-refresh or WebSocket subscriptions (manual refresh only)  
* Do NOT implement data export (CSV/PDF) — that's a future enhancement  
* Do NOT create a separate analytics microservice — keep as API routes  
* Do NOT add caching layer (Redis etc.) — Supabase query performance sufficient for MVP  
* Do NOT use D3.js directly — use recharts which wraps D3 in React components  
* Do NOT show individual user PII in admin analytics (aggregate data only, top workers show name + public stats only)

Dependensi:  
Depends On: T38  
Blocks: T43  
Referensi:

* apps/web/app/(dashboard)/admin/page.tsx — Admin dashboard layout pattern with sidebar navigation (from T23-T24)  
* apps/web/app/(dashboard)/b2b/page.tsx — B2B dashboard layout with org-scoped data fetching (from T41)  
* apps/web/components/b2b/DataTable.tsx — If exists from T41, reuse table component pattern for worker performance table  
* apps/web/app/api/admin/stats/route.ts — Admin API pattern with requireAdmin() guard (from T24)  
* apps/web/app/api/b2b/\[orgId\]/*/route.ts — Org-scoped API pattern with requireOrgRole() guard (from T35-T40)  
* packages/types/src/payroll.ts — Zod schema pattern for request/response validation (from T40) **API/Type References** (contracts to implement against):  
* packages/db/schema.sql — Tables: jobs, reviews, profiles, transactions, attendance_logs, shifts, payroll_records, org_members — source tables for all aggregate queries  
* packages/types/src/jobs.ts — JobStatus enum for status distribution chart grouping  
* packages/types/src/attendance.ts — AttendanceStatus enum for attendance chart grouping  
* packages/types/src/payroll.ts — PayrollRecord type for payroll trend data  
* packages/db/src/client.ts — Supabase client for .rpc() calls and aggregate queries **External References** (libraries and frameworks):  
* recharts official docs: https://recharts.org/en-US/api — BarChart, LineChart, PieChart, AreaChart, ResponsiveContainer  
* @tanstack/react-table docs: https://tanstack.com/table/latest/docs/introduction — sorting, pagination, column definitions  
* date-fns docs: https://date-fns.org/docs/Getting-Started — startOfWeek, startOfMonth, eachDayOfInterval, format  
* Lucide icons: https://lucide.dev/icons — TrendingUp, TrendingDown, BarChart3, Users, Star, DollarSign, Clock

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(analytics): add admin and B2B analytics dashboards with charts, KPIs, and date range filters
