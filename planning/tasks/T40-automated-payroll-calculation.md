# T40: Automated Payroll Calculation


Penanggung Jawab:  
Backend Dev C (Reviews + Payments + Admin)

**Mengapa task ini penting:** Automated payroll menghitung gaji pekerja otomatis berdasarkan shift dan attendance. Ini value proposition utama untuk klien B2B.

Diagram:  
![Diagram untuk T40][image44]  
Apa yang harus dilakukan:

* Create Supabase migration for payroll_records: \`\`sql CREATE TABLE payroll_records ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL, worker_id UUID REFERENCES profiles(id) NOT NULL, pay_period_start DATE NOT NULL, pay_period_end DATE NOT NULL, total_hours DECIMAL(8,2) DEFAULT 0, -- computed from attendance_logs hourly_rate DECIMAL(12,2) NOT NULL, -- from worker's org contract/agreement overtime_hours DECIMAL(8,2) DEFAULT 0, -- hours beyond 8hr/day threshold overtime_rate DECIMAL(12,2) DEFAULT 0, -- 1.5x hourly_rate total_amount DECIMAL(14,2) DEFAULT 0, -- (total_hours * hourly_rate) + (overtime_hours * overtime_rate) deductions DECIMAL(14,2) DEFAULT 0, -- manual adjustments by admin net_amount DECIMAL(14,2) DEFAULT 0, -- total_amount - deductions status TEXT DEFAULT 'draft', -- 'draft', 'calculated', 'approved', 'paid' approved_by UUID REFERENCES profiles(id), approved_at TIMESTAMPTZ, paid_at TIMESTAMPTZ, notes TEXT, -- admin notes for deductions/adjustments created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now(), CONSTRAINT valid_period CHECK (pay_period_end \>= pay_period_start), CONSTRAINT valid_amounts CHECK (net_amount \>= 0), UNIQUE(org_id, worker_id, pay_period_start, pay_period_end) ); CREATE INDEX idx_payroll_org ON payroll_records(org_id); CREATE INDEX idx_payroll_worker ON payroll_records(worker_id); CREATE INDEX idx_payroll_period ON payroll_records(pay_period_start, pay_period_end); CREATE INDEX idx_payroll_status ON payroll_records(status); \`\`  
* Write RLS policies:  
* Org owner/admin can CRUD payroll records for their org  
* Org manager can SELECT and calculate (not approve/mark paid)  
* Workers can SELECT own payroll records only  
* Viewers can SELECT org payroll records (read-only)  
* Create payroll calculation engine in packages/db/src/payroll-calculator.ts: \`\`typescript export interface PayrollConfig { overtimeThresholdHoursPerDay: number; // default: 8 overtimeMultiplier: number; // default: 1.5 } export async function calculatePayroll( supabase: SupabaseClient, orgId: string, workerId: string, periodStart: string, // 'YYYY-MM-DD' periodEnd: string, hourlyRate: number, config?: Partial\<PayrollConfig\> ): Promise\<PayrollCalculation\> { // 1\. Query attendance_logs for worker within period // 2\. For each log: compute hours \= (clock_out - clock_in) //    - If no clock_out: skip (incomplete attendance) //    - If hours \> threshold: overtime \= hours - threshold // 3\. Sum total_hours, overtime_hours // 4\. total_amount \= (normal_hours * hourlyRate) + (overtime_hours * overtimeRate) // 5\. Return PayrollCalculation object } export async function generateBulkPayroll( supabase: SupabaseClient, orgId: string, periodStart: string, periodEnd: string, workerRates: Map\<string, number\> // workerId → hourlyRate ): Promise\<PayrollCalculation\[\]\> { // Calculate for all workers in the org for the period } \`\`  
* Create Zod schemas in packages/types/src/payroll.ts: \`\`typescript export const PayrollRecordSchema \= z.object({ id: z.string().uuid(), org_id: z.string().uuid(), worker_id: z.string().uuid(), pay_period_start: z.string(), // 'YYYY-MM-DD' pay_period_end: z.string(), total_hours: z.number().min(0), hourly_rate: z.number().min(0), overtime_hours: z.number().min(0), overtime_rate: z.number().min(0), total_amount: z.number().min(0), deductions: z.number().min(0), net_amount: z.number().min(0), status: z.enum(\['draft', 'calculated', 'approved', 'paid'\]), approved_by: z.string().uuid().nullable(), approved_at: z.string().nullable(), paid_at: z.string().nullable(), notes: z.string().nullable(), created_at: z.string(), }); export const CalculatePayrollSchema \= z.object({ org_id: z.string().uuid(), worker_id: z.string().uuid().optional(), // omit \= all workers pay_period_start: z.string().regex(/^\\\\d{4}-\\\\d{2}-\\\\d{2}$/), pay_period_end: z.string().regex(/^\\\\d{4}-\\\\d{2}-\\\\d{2}$/), hourly_rate: z.number().positive().optional(), // per-worker override }); export const PayrollStatusUpdateSchema \= z.object({ status: z.enum(\['approved', 'paid'\]), notes: z.string().optional(), }); \`\`  
* Create API routes in apps/web/app/api/payroll/:  
* POST /api/payroll/calculate — trigger payroll calculation for a period  
* Body: { org_id, pay_period_start, pay_period_end, worker_id? } (omit worker_id \= all workers)  
* Queries attendance_logs, computes hours+overtime, inserts/updates payroll_records with status='calculated'  
* Returns array of PayrollCalculation results  
* Requires org admin/manager role  
* GET /api/payroll?org_id=X&period_start=Y&period_end=Z&status=S — list payroll records  
* Filter by org, period, status, worker  
* Returns with worker name joined from profiles  
* Supports pagination (limit/offset)  
* GET /api/payroll/\[id\] — get single payroll record detail  
* PUT /api/payroll/\[id\]/approve — approve payroll (org owner/admin only)  
* Sets status='approved', approved_by, approved_at  
* Cannot approve if status is not 'calculated'  
* PUT /api/payroll/\[id\]/pay — mark as paid (org owner/admin only)  
* Sets status='paid', paid_at  
* Cannot pay if status is not 'approved'  
* PUT /api/payroll/\[id\] — update deductions/notes (admin only)  
* Only allowed when status is 'draft' or 'calculated'  
* Recalculates net_amount \= total_amount - deductions  
* GET /api/payroll/summary?org_id=X&period_start=Y&period_end=Z — aggregated summary  
* Returns: total_workers, total_hours, total_amount, total_deductions, total_net, by_status_count  
* Create notification triggers:  
* On payroll approved: notify worker "Gaji periode {start}-{end} telah disetujui"  
* On payroll paid: notify worker "Gaji Rp{net_amount} telah ditransfer"  
* Use sendNotification from T39's notification service  
* Write Vitest tests in packages/db/src/__tests__/payroll-calculator.test.ts:  
* Test basic hour calculation: 3 attendance logs with known hours → correct total  
* Test overtime detection: 10-hour day → 8 normal + 2 overtime  
* Test incomplete attendance (no clock_out): skipped in calculation  
* Test bulk calculation: 3 workers → 3 payroll records  
* Test zero attendance: period with no logs → total_hours \= 0  
* Test status transitions: draft → calculated → approved → paid (valid), draft → paid (invalid)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO real bank transfer integration — status='paid' is just a manual status update  
* NO tax calculation — deductions are manual only  
* NO multi-currency — all amounts in IDR (Indonesian Rupiah)  
* NO automatic scheduling of payroll — always manually triggered  
* NO PDF payslip generation (Phase 4+ feature)

Dependensi:  
Depends On: T35, T37  
Blocks: T41, T43  
Referensi:

* packages/db/src/shift-conflicts.ts — T37's pattern for a calculation helper that queries Supabase, processes data, returns typed result. Follow same structure: typed inputs, Supabase query, transform, return.  
* apps/web/app/api/shifts/route.ts — T37's route handlers for org-scoped resources with role checking. Follow same requireOrgRole() pattern.  
* packages/db/src/org-auth.ts — T35's org role authorization helper. Use requireOrgRole(orgId, userId, 'admin') for approve/pay endpoints, requireOrgRole(orgId, userId, 'manager') for calculate. **API/Type References** (contracts to implement against):  
* packages/types/src/attendance.ts — T36's attendance types. Payroll calculator queries attendance_logs and needs the AttendanceLog type.  
* packages/types/src/shift.ts — T37's shift types. Used to correlate shifts with attendance for hourly calculation.  
* packages/types/src/organization.ts — T35's org types. Payroll is org-scoped.  
* packages/types/src/notification.ts — T39's notification types. Used for payroll status change notifications.  
* packages/db/src/notifications.ts — T39's sendNotification() function for payroll approval/payment notifications. **External References** (libraries and frameworks):  
* Supabase date range queries: https://supabase.com/docs/reference/javascript/using-filters — .gte() and .lte() filters for date ranges  
* date-fns: https://date-fns.org/docs/differenceInHours — for precise hour calculation from attendance timestamps

Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Calculate payroll for a worker with mixed attendance  
    Tool: Bash (curl)  
    Preconditions:  
      - Org exists with admin user authenticated  
      - Worker is org member with 3 attendance_logs in the period:  
        - Day 1: clock_in 08:00, clock_out 17:00 (9 hours → 8 normal + 1 overtime)  
        - Day 2: clock_in 09:00, clock_out 15:00 (6 hours → 6 normal + 0 overtime)  
        - Day 3: clock_in 08:00, clock_out NULL (incomplete → skipped)  
      - hourly_rate \= 50000 IDR  
    Steps:  
      1\. POST /api/payroll/calculate with body: { org_id, worker_id, pay_period_start: '2026-03-01', pay_period_end: '2026-03-31', hourly_rate: 50000 }  
      2\. Assert HTTP 200  
      3\. Assert response\[0\].total_hours \= 15 (9 + 6, day 3 skipped)  
      4\. Assert response\[0\].overtime_hours \= 1 (only day 1 exceeded 8hr)  
      5\. Assert response\[0\].total_amount \= (14 * 50000) + (1 * 75000) \= 775000  
      6\. Assert response\[0\].status \= 'calculated'  
      7\. GET /api/payroll?org_id=X → Assert record exists with correct values  
    Expected Result: Payroll calculated with 15 total hours, 1 overtime hour, net 775000 IDR  
    Failure Indicators: Incomplete attendance counted, overtime miscalculated, wrong total  
    Evidence: .sisyphus/evidence/task-40-payroll-calculate.txt

  Scenario: Payroll status lifecycle (draft → calculated → approved → paid)  
    Tool: Bash (curl)  
    Preconditions: Org admin authenticated, one payroll_record exists with status='calculated'  
    Steps:  
      1\. PUT /api/payroll/{id}/approve with admin token  
      2\. Assert HTTP 200, status \= 'approved', approved_by \= admin.id, approved_at is set  
      3\. GET /api/notifications with worker token → Assert notification about approval  
      4\. PUT /api/payroll/{id}/pay with admin token  
      5\. Assert HTTP 200, status \= 'paid', paid_at is set  
      6\. GET /api/notifications with worker token → Assert notification about payment  
    Expected Result: Status transitions correctly with timestamps and notifications  
    Failure Indicators: Status doesn't change, no notification, missing timestamps  
    Evidence: .sisyphus/evidence/task-40-payroll-lifecycle.txt

  Scenario: Invalid status transition rejected  
    Tool: Bash (curl)  
    Preconditions: Payroll record with status='draft'  
    Steps:  
      1\. PUT /api/payroll/{id}/approve → Assert HTTP 400 (cannot approve draft, must be 'calculated' first)  
      2\. PUT /api/payroll/{id}/pay → Assert HTTP 400 (cannot pay draft)  
      3\. POST /api/payroll/calculate to set status='calculated'  
      4\. PUT /api/payroll/{id}/pay → Assert HTTP 400 (cannot pay 'calculated', must approve first)  
    Expected Result: All invalid transitions return 400 with descriptive error message  
    Failure Indicators: Invalid transition succeeds, wrong error message  
    Evidence: .sisyphus/evidence/task-40-payroll-invalid-transition.txt

  Scenario: Unauthorized payroll access  
    Tool: Bash (curl)  
    Preconditions: Worker authenticated (not admin/manager), payroll record exists  
    Steps:  
      1\. POST /api/payroll/calculate with worker token → Assert HTTP 403  
      2\. PUT /api/payroll/{id}/approve with worker token → Assert HTTP 403  
      3\. GET /api/payroll?org_id=X with worker token → Assert only own records returned  
      4\. GET /api/payroll?org_id=X with unrelated user token → Assert empty array (RLS)  
    Expected Result: Workers cannot calculate/approve, can only see own records  
    Failure Indicators: Worker can trigger calculation or approval, sees other workers' payroll  
    Evidence: .sisyphus/evidence/task-40-payroll-unauthorized.txt  
Pesan Commit:  
feat(payroll): add automated payroll calculation with status lifecycle and notifications
