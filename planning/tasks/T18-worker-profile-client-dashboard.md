# T18: Worker Profile + Client Dashboard


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Dashboard klien dan profil pekerja adalah halaman yang paling sering dikunjungi. Pekerja melihat profil mereka, klien melihat riwayat job.

Diagram:  
![Diagram untuk T18][image22]  
Apa yang harus dilakukan:

* Build public worker profile page (apps/web/app/(dashboard)/workers/\[id\]/page.tsx):  
* Hero section: avatar (from Supabase Storage), full name, rating stars (using \<RatingStars\> from T8) + count, is_available badge  
* Bio section with description text  
* Service categories as \<CategoryBadge\> components  
* Rate display using \<PriceDisplay\> (e.g., "Rp 150.000/jam")  
* Service area radius display (e.g., "Radius layanan: 5 km")  
* Reviews list (paginated, fetched from GET /api/reviews?worker_id=X from T11)  
* "Buat Pekerjaan" CTA button linking to /jobs/new for clients  
* Build client dashboard (apps/web/app/(dashboard)/dashboard/page.tsx):  
* Summary cards: "Pekerjaan Aktif" (count), "Pekerjaan Selesai" (count), "Total Pengeluaran" (sum of budget)  
* Recent jobs list (last 5, each showing title, category badge, status badge, date)  
* Quick action: "Buat Pekerjaan Baru" button → /jobs/new  
* "Pekerja Terdekat" teaser section (top 3 nearby workers with rating, links to full search)  
* Build profile edit page (apps/web/app/(dashboard)/profile/page.tsx):  
* Edit form: full_name, phone, address (text), avatar upload (Supabase Storage)  
* Worker-only fields: bio, category checkboxes, hourly_rate, location pin-drop (reuse \<LocationPicker\> from T8), service_radius_km slider  
* Save via PUT /api/profiles/me (T14) and PUT /api/workers/me (T14)  
* Success toast: "Profil berhasil diperbarui"  
* All pages responsive (375px, 768px, 1280px), all text in Bahasa Indonesia

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT show worker email or phone on public profile (privacy)  
* Do NOT add chat/messaging button (Phase 2)  
* Do NOT add payment history section (Phase 2)  
* Do NOT add KTP verification badge (Phase 2)  
* Do NOT add earnings/payout section on client dashboard

Dependensi:  
Depends On: T9, T13, T14  
Blocks: T21  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Worker public profile display (happy path)  
    Tool: Playwright  
    Preconditions: Worker user exists with completed profile, bio "Tukang AC berpengalaman 10 tahun", 3 reviews, rating_avg 4.5  
    Steps:  
      1\. Navigate to /workers/{worker-id}  
      2\. Assert avatar img element visible (selector: \`img\[alt*="avatar"\]\`)  
      3\. Assert text "4.5" visible near rating stars  
      4\. Assert text "3 ulasan" visible  
      5\. Assert text "Tukang AC berpengalaman 10 tahun" in bio section  
      6\. Assert at least one CategoryBadge visible (selector: \`\[data-testid="category-badge"\]\`)  
      7\. Assert rate display contains "Rp" (selector: \`\[data-testid="price-display"\]\`)  
      8\. Assert reviews section has 3 review items (selector: \`\[data-testid="review-item"\]\`)  
      9\. Assert "Buat Pekerjaan" button visible for client viewers  
    Expected Result: All profile data renders correctly, no email/phone exposed  
    Evidence: .sisyphus/evidence/task-18-worker-profile.png

  Scenario: Client dashboard with active jobs  
    Tool: Playwright  
    Preconditions: Client user logged in with 2 active jobs (status: assigned, in_progress), 3 completed jobs  
    Steps:  
      1\. Login as client user  
      2\. Navigate to /dashboard  
      3\. Assert "Pekerjaan Aktif" card shows "2" (selector: \`\[data-testid="active-jobs-count"\]\`)  
      4\. Assert "Pekerjaan Selesai" card shows "3" (selector: \`\[data-testid="completed-jobs-count"\]\`)  
      5\. Assert recent jobs list has 5 items (selector: \`\[data-testid="recent-job-item"\]\`)  
      6\. Click "Buat Pekerjaan Baru" button  
      7\. Assert URL is /jobs/new  
    Expected Result: Dashboard shows correct counts and navigates to job creation  
    Evidence: .sisyphus/evidence/task-18-client-dashboard.png

  Scenario: Profile edit and save  
    Tool: Playwright  
    Preconditions: Logged in as worker user  
    Steps:  
      1\. Navigate to /profile  
      2\. Clear full_name field, type "Budi Tukang AC"  
      3\. Change hourly_rate to "200000"  
      4\. Click save button (selector: \`button\[type="submit"\]\`)  
      5\. Assert success toast appears with text "Profil berhasil diperbarui"  
      6\. Refresh page  
      7\. Assert full_name field value is "Budi Tukang AC"  
      8\. Assert hourly_rate field value is "200000"  
    Expected Result: Profile changes persist after save and page refresh  
    Evidence: .sisyphus/evidence/task-18-profile-edit.png

  Scenario: Empty state — new client with no jobs  
    Tool: Playwright  
    Preconditions: Client just registered, no jobs posted  
    Steps:  
      1\. Login as new client  
      2\. Navigate to /dashboard  
      3\. Assert "Pekerjaan Aktif" shows "0"  
      4\. Assert "Pekerjaan Selesai" shows "0"  
      5\. Assert empty state message visible: "Belum ada pekerjaan"  
      6\. Assert "Buat Pekerjaan Baru" button is prominent  
    Expected Result: Empty state handled gracefully with CTA  
    Evidence: .sisyphus/evidence/task-18-empty-dashboard.png  
Pesan Commit:  
feat(web): add worker profile page, client dashboard, and profile editor
