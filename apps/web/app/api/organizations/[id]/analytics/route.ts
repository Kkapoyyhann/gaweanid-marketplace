import { ok, fail, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/auth/server';
import { requireOrgRole } from '@gaweanid/db/org-auth';
import type { B2BAnalyticsResponse } from '@gaweanid/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth();
    const { id: orgId } = await params;
    const supabase = await getServerSupabase();

    await requireOrgRole(supabase, orgId, user.id, 'viewer');

    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    const [membersRes, attendanceRes, shiftsRes, payrollRes] = await Promise.all([
      supabase.from('org_members').select('id', { count: 'exact', head: true }).eq('org_id', orgId),
      supabase.from('attendance_logs').select('status, clock_in, clock_out').eq('org_id', orgId),
      supabase
        .from('shifts')
        .select('id', { count: 'exact', head: true })
        .eq('org_id', orgId)
        .eq('status', 'completed'),
      supabase
        .from('payroll_records')
        .select('net_amount')
        .eq('org_id', orgId)
        .eq('status', 'approved')
        .gte('pay_period_start', monthStart),
    ]);

    const attendance = attendanceRes.data ?? [];
    const total_attendance_days = attendance.filter((a) => a.clock_out).length;
    const approved_payroll_amount = (payrollRes.data ?? []).reduce((s, r) => s + (r.net_amount ?? 0), 0);

    // Attendance by status
    const attendance_by_status = attendance.reduce<Record<string, number>>((acc, a) => {
      acc[a.status] = (acc[a.status] ?? 0) + 1;
      return acc;
    }, {});

    // Monthly hours — last 6 months
    const monthly_hours = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const label = d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
      const hours = attendance
        .filter((a) => {
          if (!a.clock_out) return false;
          const td = new Date(a.clock_in);
          return td.getFullYear() === d.getFullYear() && td.getMonth() === d.getMonth();
        })
        .reduce((s, a) => {
          const h = (new Date(a.clock_out!).getTime() - new Date(a.clock_in).getTime()) / 3600000;
          return s + h;
        }, 0);
      return { label, hours: Math.round(hours * 10) / 10 };
    });

    const result: B2BAnalyticsResponse = {
      kpi: {
        total_members: membersRes.count ?? 0,
        total_attendance_days,
        completed_shifts: shiftsRes.count ?? 0,
        approved_payroll_amount,
      },
      attendance_by_status,
      monthly_hours,
    };

    return ok(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
