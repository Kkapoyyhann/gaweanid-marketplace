# T2: Create Architecture Mermaid Diagrams


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Diagram arsitektur membantu semua anggota tim memahami 'big picture' — bagaimana frontend, backend, dan database saling terhubung. Tanpa ini, setiap orang hanya melihat bagian kecilnya sendiri.

Diagram:  
![Diagram untuk T2][image6]  
Apa yang harus dilakukan:

* Create docs/architecture/diagrams.md containing all Mermaid diagrams:  
* **System Architecture** — High-level: Client Browser → Next.js (Vercel) → Supabase (Auth, DB, Realtime, Storage) → PostGIS. Show Xendit/Midtrans for Phase 2\.  
* **Database ER Diagram** — Tables: users, worker_profiles, client_profiles, jobs, job_applications, reviews, categories, admin_logs. Show relationships and key columns.  
* **Job Lifecycle State Machine** — States: draft → open → matching → assigned → in_progress → completed → reviewed → closed. Show transitions and who triggers them.  
* **User Flow (Client)** — Register → Post Job → Review Applicants → Assign → Track → Confirm → Rate  
* **User Flow (Worker)** — Register → Set Profile → Browse/Get Notified → Apply → Work → Complete → Get Rated  
* **Smart Matching Flow** — Job posted → PostGIS radius query → Filter by category + availability → Notify top 5 → Workers apply → Client selects  
* **Payment Flow (Phase 2)** — Client initiates → Xendit creates charge → Escrow hold → Job completed → Client confirms → Payout to worker  
* **Team Git Workflow** — main branch → feature/xxx branch → PR → Review → Merge → Deploy  
* Each diagram must use valid Mermaid syntax and include Indonesian-context labels where relevant

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT create abstract/generic diagrams — must reflect GaweanID specifics  
* Do NOT include Phase 2/3 features in Phase 1 diagrams (separate clearly)

Dependensi:  
Depends On: —  
Blocks: — (documentation)  
Referensi:

* Mermaid docs: https://mermaid.js.org/syntax/  
* Sharetribe state machines as reference for job lifecycle  
* PostGIS ST_DWithin for matching flow accuracy

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Diagrams render in Mermaid  
    Tool: Bash  
    Steps:  
      1\. Read docs/architecture/diagrams.md  
      2\. Count mermaid code blocks → expect: 8  
      3\. Verify each block starts with valid Mermaid directive (graph, sequenceDiagram, stateDiagram, erDiagram, flowchart, etc.)  
    Expected Result: 8 valid Mermaid diagrams present  
    Evidence: .sisyphus/evidence/task-2-diagrams-count.txt  
Pesan Commit:  
docs: add architecture diagrams, guides, and stitch prompts
