# T13: Shared Layout + Navigation


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Layout dan navigasi yang konsisten membuat user tidak bingung. Navbar, sidebar, dan footer yang sama di setiap halaman \= pengalaman yang profesional.

Diagram:  
![Diagram untuk T13][image17]  
Apa yang harus dilakukan:

* Build the app shell layout (apps/web/app/(dashboard)/layout.tsx):  
* Top navbar: logo (GaweanID), navigation links (role-dependent), user avatar dropdown  
* Sidebar for desktop (collapsible), bottom tab bar for mobile  
* Content area with max-width container  
* Navigation items by role:  
* **CLIENT**: Beranda, Buat Pekerjaan, Pekerjaan Saya, Profil  
* **WORKER**: Beranda, Cari Pekerjaan, Pekerjaan Saya, Penghasilan, Profil  
* **ADMIN**: Dashboard, Pengguna, Pekerjaan, Kategori, Ulasan  
* User dropdown menu: Profil, Pengaturan, Keluar  
* Build auth guard middleware (apps/web/middleware.ts):  
* Unauthenticated → redirect to /masuk  
* Wrong role accessing restricted route → redirect to own dashboard  
* Admin routes /admin/* → require ADMIN role  
* Create loading skeleton components for page transitions  
* Breadcrumb component for nested pages  
* Mobile-responsive: sidebar collapses to bottom tabs at \< 768px  
* Use Next.js usePathname() for active link highlighting

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add notification bell (no push notifications in Phase 1)  
* Do NOT add chat/messaging icon  
* Do NOT hardcode navigation items — derive from role config  
* Do NOT skip the auth guard middleware — every protected route must check session

Dependensi:  
Depends On: T8  
Blocks: T17, T18  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(web): add shared dashboard layout, role-based navigation, and auth middleware
