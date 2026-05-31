import { z } from 'zod';

import type { StatusLogEntry } from '@gaweanid/types';
import type { Profile } from '@gaweanid/db';

import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ParamSchema = z.object({ id: z.string().uuid() });

interface StatusLogRow {
  id: string;
  from_status: StatusLogEntry['from_status'];
  to_status: StatusLogEntry['to_status'];
  changed_by: string | null;
  note: string | null;
  created_at: string;
}

/**
 * GET /api/jobs/[id]/status-log — chronological status timeline for a job.
 * RLS limits rows to the job's participants (client / assigned worker / admin).
 */
export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = ParamSchema.parse(await context.params);
    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('job_status_log')
      .select('id, from_status, to_status, changed_by, note, created_at')
      .eq('job_id', id)
      .order('created_at', { ascending: true })
      .returns<StatusLogRow[]>();

    if (error) return fail(400, 'Gagal memuat riwayat status', error.message);

    const rows = data ?? [];
    const actorIds = Array.from(
      new Set(rows.map((r) => r.changed_by).filter((v): v is string => v !== null))
    );

    const nameMap = new Map<string, string>();
    if (actorIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', actorIds)
        .returns<Pick<Profile, 'id' | 'full_name'>[]>();
      for (const p of profiles ?? []) nameMap.set(p.id, p.full_name);
    }

    const entries: StatusLogEntry[] = rows.map((r) => ({
      id: r.id,
      from_status: r.from_status,
      to_status: r.to_status,
      changed_by: r.changed_by,
      changed_by_name: r.changed_by ? (nameMap.get(r.changed_by) ?? null) : null,
      note: r.note,
      created_at: r.created_at,
    }));

    return ok({ data: entries });
  } catch (err) {
    return toErrorResponse(err);
  }
}
