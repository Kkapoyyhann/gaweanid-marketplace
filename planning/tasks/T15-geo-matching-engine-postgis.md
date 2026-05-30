# T15: Geo-Matching Engine (PostGIS)


Penanggung Jawab:  
Backend Dev B (Jobs + Matching)

**Mengapa task ini penting:** Geo-matching adalah 'otak' dari marketplace ini — mencocokkan klien dengan pekerja terdekat menggunakan PostGIS. Tanpa ini, marketplace tidak bisa 'bekerja'.

Diagram:  
![Diagram untuk T15][image19]  
Apa yang harus dilakukan:

* Build the matching API that finds nearest workers for a given job:  
* POST /api/matches/find — Input: job_id (resolves to job location + category). Returns: up to 5 nearest available workers within radius  
* Query logic: \`\`sql SELECT wp.*, p.full_name, p.avatar_url, ST_Distance(wp.location, ST_MakePoint($lng, $lat)::geography) AS distance_m FROM worker_profiles wp JOIN profiles p ON p.id \= wp.user_id JOIN worker_categories wc ON wc.worker_id \= wp.id WHERE wp.is_available \= true AND wc.category_id \= $category_id AND ST_DWithin(wp.location, ST_MakePoint($lng, $lat)::geography, $radius_m) ORDER BY distance_m ASC LIMIT 5; \`\`  
* GET /api/matches/job/\[job_id\] — Get current matches for a job (for client to see applicants)  
* POST /api/matches/\[match_id\]/accept — Client accepts a worker → job transitions to 'assigned'  
* POST /api/matches/\[match_id\]/reject — Client rejects a match  
* Create job_applications table interactions:  
* When matching finds workers, create application entries with status \= 'pending'  
* Workers can also self-apply: POST /api/jobs/\[job_id\]/apply  
* Track: worker_id, job_id, status (pending/accepted/rejected), applied_at, distance_m  
* Ensure GiST index exists on worker_profiles.location (should be in T5 schema)  
* Add configurable matching radius: default 5km, configurable per job  
* Add RLS: clients see their own job matches, workers see their own applications

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement ML-based matching or scoring algorithms — simple distance + availability only  
* Do NOT add real-time notifications when matched (Phase 2 feature)  
* Do NOT implement bidding or price negotiation  
* Do NOT cache worker locations — always query live PostGIS data

Dependensi:  
Depends On: T10  
Blocks: T19, T20  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(matching): add PostGIS geo-matching engine with radius search and application flow
