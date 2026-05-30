# T4: Create Team Workflow & Management Guide


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Tanpa aturan kerja yang jelas, 5 orang akan bekerja dengan cara berbeda-beda. Task ini membuat 'kontrak kerja' tim — dari sprint cycle sampai format standup.

Diagram:  
![Diagram untuk T4][image8]  
Apa yang harus dilakukan:

* Create docs/guides/team-workflow.md — comprehensive team management guide  
* Sections:  
* **Team Roles & Responsibilities** — Who does what (mirror the Role Assignment table from plan)  
* **Phase Roadmap** — Visual phase breakdown with checkpoints  
* **Sprint/Cycle Structure** — Suggested 1-week cycles: Monday planning, Friday demo  
* **Task Assignment Flow** — How tasks move: Todo → In Progress → Review → Done  
* **Communication Plan** — Daily standup format (WhatsApp group message template), weekly sync meeting agenda  
* **GitHub Project Board Setup** — How to use GitHub Projects (kanban board) with columns: Backlog, Todo, In Progress, Review, Done  
* **Code Review Guidelines** — What to check in PRs: works on mobile, follows naming convention, no console.log, has Bahasa Indonesia labels  
* **Definition of Done per Task** — Checklist: code works, tested manually, PR created, code reviewed, merged  
* **Conflict Resolution** — What to do when stuck: ask in group, then escalate to team lead  
* **Environment Setup** — Required tools: Node.js 20+, pnpm, VS Code, GitHub Desktop, Supabase CLI  
* Include WhatsApp standup template: \`\` 🟢 Standup \[Nama\] - \[Tanggal\] Kemarin: \[apa yang dikerjakan\] Hari ini: \[rencana hari ini\] Blocker: \[ada kendala?\] \`\`

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:  
Dependensi:  
Depends On: —  
Blocks: — (documentation)  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Guide completeness  
    Tool: Bash  
    Steps:  
      1\. Read docs/guides/team-workflow.md  
      2\. Count section headers → expect: 10+  
      3\. Search for "standup" → expect: template present  
    Expected Result: Complete team workflow guide  
    Evidence: .sisyphus/evidence/task-4-workflow-guide.txt
