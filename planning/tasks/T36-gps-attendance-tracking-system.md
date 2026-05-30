# T36: GPS Attendance Tracking System


Penanggung Jawab:  
Backend Dev B (Jobs + Matching)

**Mengapa task ini penting:** GPS attendance membantu perusahaan memantau kehadiran pekerja harian. Fitur ini sangat dibutuhkan kontraktor dan event organizer.

Diagram:  
![Diagram untuk T36][image40]  
Apa yang harus dilakukan:

* Create Supabase migration for attendance: \`\`sql CREATE TABLE attendance_logs ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), worker_id UUID REFERENCES profiles(id) NOT NULL, org_id UUID REFERENCES organizations(id) NOT NULL, shift_id UUID REFERENCES shifts(id), -- nullable, linked when clocking into a shift clock_in TIMESTAMPTZ NOT NULL, clock_out TIMESTAMPTZ, -- null until clocked out clock_in_location GEOGRAPHY(POINT, 4326) NOT NULL, clock_out_location GEOGRAPHY(POINT, 4326), status TEXT DEFAULT 'on_time', -- 'on_time', 'late', 'early_leave', 'absent' notes TEXT, created_at TIMESTAMPTZ DEFAULT now() ); CREATE INDEX idx_attendance_worker ON attendance_logs(worker_id); CREATE INDEX idx_attendance_org ON attendance_logs(org_id); CREATE INDEX idx_attendance_date ON attendance_logs(clock_in); \`\`  
* Write RLS policies:  
* Workers can INSERT own clock-in, UPDATE own clock-out  
* Org admin/manager can SELECT all org attendance  
* Workers can SELECT own attendance records  
* Create API routes in apps/web/app/api/attendance/:  
* POST /api/attendance/clock-in — clock in with GPS coordinates  
* Body: { org_id, shift_id?, location: { lat, lng }, notes? }  
* Validate: worker is org member, not already clocked in  
* If shift_id provided: validate shift exists and belongs to worker, check if late (clock_in \> shift.start_time + 15min → status \= 'late')  
* If geofencing enabled on shift: validate ST_DWithin(clock_in_location, shift.location, 500) (within 500m)  
* POST /api/attendance/clock-out — clock out with GPS coordinates  
* Find active attendance record (clock_out IS NULL), set clock_out + clock_out_location  
* If shift: check early_leave (clock_out \< shift.end_time - 15min → status \= 'early_leave')  
* GET /api/attendance?org_id=X&date_from=Y&date_to=Z — list attendance records with filters  
* Supports: worker_id filter, status filter, date range  
* Returns with worker name joined from profiles  
* GET /api/attendance/summary?org_id=X&month=Y — monthly summary per worker  
* Returns: total_days, total_hours, on_time_count, late_count, early_leave_count, absent_count  
* Add Zod schemas in packages/types/src/attendance.ts:  
* ClockInSchema, ClockOutSchema, AttendanceFilterSchema, AttendanceSummarySchema  
* AttendanceStatusEnum \= z.enum(\['on_time', 'late', 'early_leave', 'absent'\])  
* Add helper calculateAttendanceStatus(clockTime, shiftStartTime, toleranceMinutes) in packages/db/src/attendance.ts  
* Add geofencing helper isWithinGeofence(workerLocation, shiftLocation, radiusMeters) using PostGIS ST_DWithin

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement real-time GPS tracking (continuous location) — only capture location at clock-in/clock-out moments  
* Do NOT build mobile app location services — use browser Geolocation API  
* Do NOT implement automatic absence marking (cron job) — manual/admin-triggered only for now  
* Do NOT add biometric verification — GPS + timestamp only

Dependensi:  
Depends On: T34  
Blocks: T41  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(attendance): add GPS clock-in/clock-out with geofencing and status detection
