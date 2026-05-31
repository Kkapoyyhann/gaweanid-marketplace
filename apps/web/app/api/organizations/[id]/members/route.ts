import { InviteMemberSchema, type OrgMemberResponse } from '@gaweanid/types';
import type { OrgMember, Profile } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** GET /api/organizations/[id]/members — List members (members only). */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    await requireOrgRole(supabase, id, user.id, 'viewer');

    const { data, error } = await supabase
      .from('org_members')
      .select('*, profile:profiles!org_members_user_id_fkey(id, full_name)')
      .eq('org_id', id)
      .order('invited_at', { ascending: true });

    if (error) return fail(400, 'Gagal memuat anggota', error.message);

    const members: OrgMemberResponse[] = (data ?? []).map((m) => {
      const row = m as unknown as OrgMember & { profile: Pick<Profile, 'full_name'> | null };
      return {
        id: row.id,
        org_id: row.org_id,
        user_id: row.user_id,
        role: row.role as OrgMemberResponse['role'],
        full_name: row.profile?.full_name ?? '',
        invited_at: row.invited_at,
        joined_at: row.joined_at,
      };
    });

    return ok({ data: members });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/organizations/[id]/members — Invite a member by email (owner/admin).
 * No email is sent (per the plan); we resolve the user by email and create the
 * membership row. The user must already have a GaweanID account.
 */
export async function POST(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const body = await readJson(req);
    const input = InviteMemberSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, id, user.id, 'admin');

    // Resolve the invitee's user id by email (auth lives in auth.users → admin).
    const admin = getAdminSupabase();
    const { data: list, error: listErr } = await admin.auth.admin.listUsers();
    if (listErr) return fail(400, 'Gagal mencari pengguna', listErr.message);

    const invitee = list.users.find((u) => u.email?.toLowerCase() === input.email.toLowerCase());
    if (!invitee) {
      return fail(404, 'Pengguna dengan email tersebut tidak ditemukan');
    }

    const { data: member, error } = await admin
      .from('org_members')
      .insert({ org_id: id, user_id: invitee.id, role: input.role })
      .select('*')
      .single<OrgMember>();

    if (error) {
      if (error.code === '23505') return fail(409, 'Pengguna sudah menjadi anggota organisasi');
      return fail(400, 'Gagal menambahkan anggota', error.message);
    }

    return ok(member, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
