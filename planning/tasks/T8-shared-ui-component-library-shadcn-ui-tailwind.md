# T8: Shared UI Component Library (Shadcn/UI + Tailwind)


Penanggung Jawab:  
Everyone

**Mengapa task ini penting:** Komponen UI bersama (tombol, input, card) memastikan tampilan konsisten di seluruh aplikasi. Frontend tidak perlu buat komponen dari nol setiap kali.

Diagram:  
![Diagram untuk T8][image12]  
Apa yang harus dilakukan:

* In /packages/ui/:  
* Initialize Shadcn/UI with GaweanID theme  
* Add core components: Button, Input, Card, Badge, Avatar, Dialog, Select, Table, Tabs, Toast  
* Create GaweanID-specific components:  
* \<RatingStars rating={4.5} /\> — Star display with half-star support  
* \<CategoryBadge category="AC & Pendingin" /\> — Colored category label  
* \<StatusBadge status="in_progress" /\> — Job status with color coding  
* \<PriceDisplay amount={150000} /\> — Format IDR currency (Rp 150.000)  
* \<DistanceBadge km={2.3} /\> — "2,3 km dari Anda"  
* \<LocationPicker onSelect={(lat, lng) \=\> {}} /\> — Map pin-drop component (using Leaflet or Google Maps)  
* Configure Tailwind theme:  
* Primary: \#1E40AF (deep blue)  
* Accent: \#F97316 (warm orange)  
* Font: Inter or Plus Jakarta Sans  
* Export all components from package index

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT add page-level components — only reusable primitives  
* Do NOT hard-code Indonesian text in components — accept via props

Dependensi:  
Depends On: T7  
Blocks: T12, T13  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Components render without errors  
    Tool: Bash  
    Steps:  
      1\. Run \`pnpm build --filter=ui\`  
      2\. Import test: verify all components export from @gaweanid/ui  
    Expected Result: Build succeeds, all components accessible  
    Evidence: .sisyphus/evidence/task-8-ui-build.txt

  Scenario: Theme colors applied  
    Tool: Bash  
    Steps:  
      1\. Read packages/ui/tailwind.config.ts  
      2\. Verify primary color is \#1E40AF  
      3\. Verify accent color is \#F97316  
    Expected Result: Theme colors match GaweanID spec  
    Evidence: .sisyphus/evidence/task-8-theme.txt  
Pesan Commit:  
feat(ui): add shared component library with GaweanID theme
