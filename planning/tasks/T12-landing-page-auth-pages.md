# T12: Landing Page + Auth Pages


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** Landing page adalah kesan pertama user. Auth pages (login/register) adalah pintu masuk — harus berfungsi sempurna dan mudah dipakai di HP.

Diagram:  
![Diagram untuk T12][image16]  
Apa yang harus dilakukan:

* Build the public landing page (apps/web/app/page.tsx):  
* Hero section with tagline: "Temukan Jasa Terpercaya di Sekitarmu" + CTA buttons (Cari Jasa / Daftar Jadi Pekerja)  
* How-it-works section (3 steps: Cari → Pesan → Selesai) with icons  
* Category showcase section (8 categories from seed data with icons)  
* Testimonials section (static placeholder data)  
* Footer with links  
* Build auth pages using Supabase Auth UI + custom styling:  
* apps/web/app/(auth)/masuk/page.tsx — Email + phone OTP login form  
* apps/web/app/(auth)/daftar/page.tsx — Registration form with role selection (CLIENT / WORKER)  
* apps/web/app/(auth)/verifikasi/page.tsx — OTP verification page  
* apps/web/app/(auth)/lupa-sandi/page.tsx — Password reset flow  
* apps/web/app/(auth)/layout.tsx — Shared auth layout (centered card, logo, back link)  
* Use Shadcn/UI components from packages/ui (Button, Card, Input, Select, Tabs)  
* Apply Tailwind theme colors: primary \#1E40AF, accent \#F97316  
* All text in Bahasa Indonesia  
* Responsive: mobile-first, test at 375px, 768px, 1280px breakpoints  
* Integrate with Supabase Auth client from packages/db  
* After successful login/register → redirect to role-based dashboard (/dashboard for CLIENT, /worker for WORKER)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement Google/GitHub OAuth (Phase 1 \= email + phone only)  
* Do NOT add real payment CTAs or pricing sections  
* Do NOT add chat widgets or messaging  
* Do NOT use English text — all UI copy must be Bahasa Indonesia  
* Do NOT skip mobile responsive testing

Dependensi:  
Depends On: T6, T8  
Blocks: —  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(web): add landing page + auth pages with Supabase integration
