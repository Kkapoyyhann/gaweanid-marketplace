# T17: Job Posting Form + Job Listing Page


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Form posting job dan halaman listing adalah inti UX untuk klien. Harus intuitif — klien harus bisa posting job dalam \< 2 menit.

Diagram:  
![Diagram untuk T17][image21]  
Apa yang harus dilakukan:

* Build job posting form (apps/web/app/(dashboard)/jobs/new/page.tsx):  
* Title field (text input, required)  
* Description field (textarea, required)  
* Category dropdown (fetched from /api/categories)  
* Location picker: Leaflet map with pin-drop (save lat/lng)  
* Budget range (min/max in Rupiah with Rp prefix formatting)  
* Urgency selector: Segera (ASAP), Hari Ini (Today), Minggu Ini (This Week), Fleksibel (Flexible)  
* Submit → POST /api/jobs → redirect to job detail page  
* Zod client-side validation with Bahasa Indonesia error messages  
* Build job listing page (apps/web/app/(dashboard)/jobs/page.tsx):  
* List view with cards (title, category badge, location text, budget, urgency, status)  
* Filters: by category (dropdown), by status (tabs: Semua/Aktif/Selesai), by urgency  
* Search by keyword (title/description)  
* Pagination (10 per page)  
* Different views for CLIENT (my posted jobs) vs WORKER (browse available jobs)  
* Build individual job card component (packages/ui/src/job-card.tsx):  
* Reusable across listing page and worker dashboard  
* Shows: title, category icon+name, location, budget range, urgency badge, status badge, time ago  
* Use react-leaflet for map integration  
* Currency formatting: Intl.NumberFormat('id-ID', {style: 'currency', currency: 'IDR'})

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add real-time job updates (no WebSocket/Realtime in Phase 1 for jobs)  
* Do NOT add image uploads for jobs (keep text-only for Phase 1)  
* Do NOT add map clustering for job listings (simple list view only)  
* Do NOT implement infinite scroll — use numbered pagination

Dependensi:  
Depends On: T10, T13  
Blocks: T20  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(web): add job posting form with map picker and job listing page with filters
