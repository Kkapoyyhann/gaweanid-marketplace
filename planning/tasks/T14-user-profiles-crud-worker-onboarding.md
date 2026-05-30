# T14: User Profiles CRUD + Worker Onboarding


Penanggung Jawab:  
Backend Dev A (Auth + Users)

**Mengapa task ini penting:** Profil user dan onboarding pekerja menentukan kualitas data di marketplace. Pekerja harus bisa mengisi keahlian, area layanan, dan tarif — ini yang dilihat klien.

Diagram:  
![Diagram untuk T14][image18]  
Apa yang harus dilakukan:

* Build profile management API endpoints:  
* GET /api/profiles/me — Get current user's profile (joins profiles + worker_profiles if WORKER)  
* PUT /api/profiles/me — Update profile (full_name, phone, avatar_url, address)  
* GET /api/profiles/\[id\] — Get public profile by ID (limited fields for privacy)  
* GET /api/workers/\[id\] — Get worker public profile with categories, rating, reviews summary  
* Build worker onboarding flow:  
* POST /api/workers/onboard — Complete worker profile setup:  
* Set service categories (array of category IDs)  
* Set service radius (km, stored as meters)  
* Set location (lat/lng → GEOGRAPHY point)  
* Set hourly rate range (min_rate, max_rate per category)  
* Set bio/description  
* PUT /api/workers/me — Update worker-specific fields  
* PATCH /api/workers/me/availability — Toggle is_available (online/offline)  
* Implement Zod validation for all inputs using schemas from packages/types  
* Add RLS policies:  
* profiles: users can read any, update only own  
* worker_profiles: anyone can read (public), workers can update only own  
* Avatar upload: use Supabase Storage bucket avatars  
* POST /api/upload/avatar — Upload image, return public URL  
* Max 2MB, accept jpg/png/webp  
* Location update: validate lat/lng bounds for Indonesia (approx -11 to 6 lat, 95 to 141 lng)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement KTP/identity verification (Phase 2)  
* Do NOT add real-time location tracking (Phase 3 GPS feature)  
* Do NOT expose email/phone in public profile endpoints  
* Do NOT skip RLS policies — every table must have policies before any API  
* Do NOT allow workers to set location outside Indonesia bounds

Dependensi:  
Depends On: T9  
Blocks: T18, T19  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(users): add user profiles CRUD, worker onboarding, avatar upload, and RLS policies
