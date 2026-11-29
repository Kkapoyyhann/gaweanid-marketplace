# T37: Shift Scheduling Engine


Penanggung Jawab:  
Backend Dev C (Reviews + Payments + Admin)

**Mengapa task ini penting:** Shift scheduling mengatur jadwal kerja pekerja. Tanpa ini, B2B client harus atur jadwal manual — tidak scalable.

Diagram:  
![Diagram untuk T37][image41]  
Apa yang harus dilakukan:

* Create Supabase migration for shifts: \`\`sql CREATE TABLE shifts ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL, worker_id UUID REFERENCES profiles(id) NOT NULL, title TEXT NOT NULL, -- 'Shift Pagi', 'Bersih Gedung A', etc. start_time TIMESTAMPTZ NOT NULL, end_time TIMESTAMPTZ NOT NULL, location GEOGRAPHY(POINT, 4326), location_name TEXT, -- 'Kantor Pusat, Lantai 3' is_recurring BOOLEAN DEFAULT false, recurrence_rule TEXT, -- RFC 5545 RRULE: 'FREQ=WEEKLY;BYDAY=MO,WE,FR' status TEXT DEFAULT 'scheduled', -- 'scheduled', 'in_progress', 'completed', 'cancelled' created_by UUID REFERENCES profiles(id) NOT NULL, created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now(), CONSTRAINT valid_time CHECK (end_time \> start_time) ); CREATE INDEX idx_shifts_org ON shifts(org_id); CREATE INDEX idx_shifts_worker ON shifts(worker_id); CREATE INDEX idx_shifts_time ON shifts(start_time, end_time); \`\`  
* Write RLS policies:  
* Org admin/manager can CRUD shifts for their org  
* Workers can SELECT own shifts  
* Viewers can SELECT org shifts  
* Create API routes in apps/web/app/api/shifts/:  
* POST /api/shifts — create shift (org admin/manager only)  
* Body: { org_id, worker_id, title, start_time, end_time, location?, location_name?, is_recurring?, recurrence_rule? }  
* Validate: no overlapping shifts for same worker (query existing shifts where worker_id matches and time ranges overlap)  
* If is_recurring: validate recurrence_rule format (basic RFC 5545 subset: FREQ, BYDAY, UNTIL)  
* GET /api/shifts?org_id=X&week=Y — get shifts for org (calendar view, week-based)  
* Returns shifts grouped by day, includes worker name  
* For recurring shifts: expand recurrence within the queried date range  
* GET /api/shifts/\[id\] — get shift detail  
* PUT /api/shifts/\[id\] — update shift (admin/manager)  
* Re-validate no overlapping shifts on time change  
* DELETE /api/shifts/\[id\] — cancel shift (sets status \= 'cancelled')  
* GET /api/shifts/worker/me?week=Y — worker's own shifts for the week  
* Create conflict detection helper in packages/db/src/shift-conflicts.ts: \`\`typescript export async function detectShiftConflict( supabase: SupabaseClient, workerId: string, startTime: string, endTime: string, excludeShiftId?: string // for updates ): Promise\<{ hasConflict: boolean; conflictingShift?: Shift }\>; \`\`  
* Query: WHERE worker_id \= X AND status \!= 'cancelled' AND start_time \< newEnd AND end_time \> newStart  
* Create RRULE expansion helper in packages/db/src/rrule.ts: \`\`typescript export function expandRecurrence( rule: string, // 'FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20260630' baseStart: Date, baseEnd: Date, rangeStart: Date, rangeEnd: Date ): Array\<{ start: Date; end: Date }\>; \`\`  
* Support: FREQ=DAILY, FREQ=WEEKLY with BYDAY, UNTIL  
* Do NOT use external RRULE library — implement simple parser for the subset needed  
* Add Zod schemas in packages/types/src/shift.ts:  
* ShiftSchema, CreateShiftSchema, UpdateShiftSchema, ShiftFilterSchema  
* ShiftStatusEnum \= z.enum(\['scheduled', 'in_progress', 'completed', 'cancelled'\])  
* RecurrenceRuleSchema \= z.string().regex(/^FREQ=(DAILY|WEEKLY)(;BYDAY=\[A-Z,\]+)?(;UNTIL=\\d{8})?$/)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT use external RRULE libraries (rrule.js, etc.) — implement simple subset parser  
* Do NOT implement drag-and-drop calendar UI — backend only, UI in T41  
* Do NOT implement shift swap/trade between workers — out of scope  
* Do NOT send push notifications on shift assignment — notification system in T39

Dependensi:  
Depends On: T34  
Blocks: T40  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(shifts): add shift scheduling with conflict detection and RRULE recurrence
