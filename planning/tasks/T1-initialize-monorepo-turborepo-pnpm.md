# T1: Initialize Monorepo (Turborepo + pnpm)


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Monorepo adalah fondasi proyek ini. Tanpa setup yang benar, semua tim tidak bisa mulai ngoding. Task ini memastikan struktur folder, package manager, dan build system siap dipakai.

Diagram:  
![Diagram untuk T1][image5]  
Apa yang harus dilakukan:

* Create Turborepo monorepo with pnpm workspaces  
* Structure: /apps/web (main app), /apps/admin (admin panel), /packages/ui (shared components), /packages/db (schema + client), /packages/types (shared Zod schemas + DTOs), /packages/config (shared configs)  
* Configure TypeScript, ESLint, Prettier across all packages  
* Add comprehensive .gitignore (node_modules, .env*, .next, dist, .turbo)  
* Add .env.example files with placeholder values  
* Configure turbo.json with build/dev/lint pipelines  
* Initialize git repo with initial commit

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add any application code yet — just scaffolding  
* Do NOT commit any real secrets or API keys  
* Do NOT use yarn or npm — must be pnpm

Dependensi:  
Depends On: —  
Blocks: T5, T7, T8  
Referensi:

* Turborepo official docs: https://turbo.build/repo/docs  
* pnpm workspaces: https://pnpm.io/workspaces

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Monorepo boots correctly  
    Tool: Bash  
    Steps:  
      1\. Run \`pnpm install\` in project root  
      2\. Run \`pnpm dev --filter=web\`  
      3\. After 10s, curl http://localhost:3000  
    Expected Result: HTTP 200 response (Next.js default page)  
    Evidence: .sisyphus/evidence/task-1-monorepo-boot.txt

  Scenario: Workspace structure is correct  
    Tool: Bash  
    Steps:  
      1\. Run \`ls apps/\` → expect: web, admin  
      2\. Run \`ls packages/\` → expect: ui, db, types, config  
      3\. Run \`cat .gitignore\` → expect: contains node_modules, .env, .next  
    Expected Result: All directories exist, .gitignore is comprehensive  
    Evidence: .sisyphus/evidence/task-1-structure.txt  
Pesan Commit:  
chore: initialize monorepo with turborepo + pnpm
