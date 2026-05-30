# T6: Create Google Stitch Design Prompts


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Design prompt memastikan UI yang konsisten tanpa perlu designer membuat setiap pixel manual. Google Stitch akan men-generate design berdasarkan prompt ini.

Diagram:  
![Diagram untuk T6][image10]  
Apa yang harus dilakukan:

* Create docs/design/stitch-prompts.md with detailed prompts for EVERY page in Phase 1  
* Each prompt must include:  
* Page purpose and user context  
* Layout description (header, main content, sidebar, footer)  
* Component list with exact specifications  
* Color scheme: Modern Indonesian tech — Primary: deep blue (\#1E40AF), Accent: warm orange (\#F97316), Background: clean white/light gray  
* Typography: Inter or Plus Jakarta Sans (Indonesian-friendly font)  
* Mobile-first responsive notes  
* Bahasa Indonesia labels for all UI elements  
* Pages to prompt (Phase 1):  
* **Landing Page / Beranda** — Hero section with tagline "Temukan Jasa Terpercaya di Sekitarmu", category grid, how it works section, CTA for both client and worker registration  
* **Login Page** — Email/phone input, OTP field, social login buttons, "Daftar" link  
* **Registration Page (Client)** — Name, email, phone, location pin-drop, password  
* **Registration Page (Worker)** — Name, email, phone, category selection, skills, service radius, hourly rate, profile photo, location pin-drop  
* **Client Dashboard** — Active jobs, past jobs, quick "Buat Pekerjaan Baru" button, notifications  
* **Worker Dashboard** — Available jobs nearby, active jobs, earnings summary, availability toggle, rating display  
* **Job Posting Form** — Category dropdown, title, description, location pin-drop (map), budget input, date/urgency  
* **Job Listing / Cari Jasa** — Search bar, category filters, location filter, list/grid of job cards with distance badges  
* **Job Detail Page** — Full job info, map showing location, apply button (worker view), applicant list (client view), status badge  
* **Worker Profile (Public)** — Photo, name, rating stars, review count, skills badges, service area map, hourly rate, "Hubungi" button, review list  
* **Admin Dashboard** — Stats cards (total users, active jobs, completed jobs), recent activity feed, quick links to management pages  
* **Admin: User Management** — Table with search/filter, role badges, status toggle, view/edit actions  
* **Admin: Job Management** — Table with status filters, location info, assigned worker, actions  
* **Admin: Category Management** — CRUD table for service categories with icon, name, status toggle

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT include chat UI prompts (Phase 2)  
* Do NOT include payment/checkout prompts (Phase 2)  
* Do NOT use generic placeholder text — all text must be GaweanID-specific in Bahasa Indonesia

Dependensi:  
Depends On: —  
Blocks: T12, T13 (designs needed)  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Stitch prompts completeness  
    Tool: Bash  
    Steps:  
      1\. Read docs/design/stitch-prompts.md  
      2\. Count page prompt sections → expect: 14  
      3\. Search for "\#1E40AF" (primary color) → expect: present in multiple prompts  
      4\. Search for "Bahasa" or Indonesian labels → expect: present  
    Expected Result: 14 complete, consistent design prompts  
    Evidence: .sisyphus/evidence/task-6-stitch-prompts.txt
