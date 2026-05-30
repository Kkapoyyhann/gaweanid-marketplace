# T16: Category Management + Seed Data


Penanggung Jawab:  
Backend Dev B (Jobs + Matching)

**Mengapa task ini penting:** Kategori layanan (AC, plumbing, cleaning, dll) adalah cara user menavigasi marketplace. Seed data memastikan ada kategori siap pakai sejak awal.

Diagram:  
![Diagram untuk T16][image20]  
Apa yang harus dilakukan:

* Build category management API endpoints:  
* GET /api/categories — List all active categories (public, no auth required)  
* GET /api/categories/\[id\] — Get category detail with worker count  
* POST /api/categories — Create category (admin only)  
* PUT /api/categories/\[id\] — Update category (admin only)  
* DELETE /api/categories/\[id\] — Soft delete category (admin only, set is_active=false)  
* Seed 8 initial categories with Indonesian names and icons:  
* Servis AC (AC Repair) — icon: snowflake  
* Pipa & Ledeng (Plumbing) — icon: wrench  
* Listrik (Electrical) — icon: zap  
* Kebersihan (Cleaning) — icon: sparkles  
* Tukang Bangunan (Construction) — icon: hammer  
* Cat & Finishing (Painting) — icon: paintbrush  
* Taman & Landscape (Gardening) — icon: leaf  
* Pindahan (Moving) — icon: truck  
* Create seed script: packages/db/seed/categories.ts  
* Add RLS policies: anyone can read categories, only admin can write  
* Categories have: id, name, slug, description, icon, is_active, created_at

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add subcategories or hierarchical categories (keep flat for Phase 1)  
* Do NOT allow category deletion if workers are assigned to it — only soft delete  
* Do NOT add image uploads for categories — use icon names (Lucide icons)

Dependensi:  
Depends On: T5  
Blocks: T10, T17  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(categories): add category management API + 8 Indonesian service categories seed data
