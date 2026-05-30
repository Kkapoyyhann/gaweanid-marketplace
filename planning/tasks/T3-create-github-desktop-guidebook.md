# T3: Create GitHub Desktop Guidebook


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Banyak anggota tim belum terbiasa dengan Git. Guidebook ini mencegah kesalahan fatal seperti push langsung ke main, conflict yang tidak ter-resolve, atau kehilangan kode.

Diagram:  
![Diagram untuk T3][image7]  
Apa yang harus dilakukan:

* Create docs/guides/github-desktop-guide.md — comprehensive beginner-friendly guide for the team  
* Sections:  
* **Setup** — Installing GitHub Desktop, signing in, cloning the GaweanID repo  
* **Daily Workflow** — The 3-step loop: Pull (Fetch Origin) → Code → Commit → Push  
* **Branch Naming Convention** — feature/\[nama-fitur\] (e.g., feature/login-page, feature/job-api)  
* **Creating a Feature Branch** — Step-by-step with GitHub Desktop screenshots descriptions  
* **Making Commits** — Good commit messages: feat(auth): add login page, fix(job): fix radius calculation  
* **Creating Pull Requests** — From GitHub Desktop → GitHub web → PR template  
* **Handling Merge Conflicts** — When they happen, how to resolve in VS Code, then continue merge in Desktop  
* **Common Mistakes & Fixes** — Table of mistakes: working on main, forgetting to pull, committing node_modules, committing .env  
* **Emergency: Undo Last Commit** — Using GitHub Desktop's "Undo" feature  
* **Team Rules** — Never push to main directly. Always create PR. Always pull before starting work.  
* Write in Bahasa Indonesia + English mix (technical terms in English, explanations in Indonesian)  
* Include commit message convention table:  
* feat: fitur baru  
* fix: perbaikan bug  
* docs: dokumentasi  
* chore: konfigurasi/tooling  
* style: perubahan tampilan/formatting

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT use command-line Git instructions — GitHub Desktop only  
* Do NOT assume prior Git knowledge

Dependensi:  
Depends On: —  
Blocks: — (documentation)  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Guide completeness check  
    Tool: Bash  
    Steps:  
      1\. Read docs/guides/github-desktop-guide.md  
      2\. Search for section headers → expect: 10 sections  
      3\. Search for "git " (command line) → expect: 0 matches (unless in code blocks explaining what Desktop does internally)  
      4\. Search for "feature/" → expect: branch naming examples present  
    Expected Result: Complete guide with all sections, no CLI commands  
    Evidence: .sisyphus/evidence/task-3-guide-check.txt
