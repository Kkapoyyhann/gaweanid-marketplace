import { InviteMemberSchema } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/organizations/[id]/members — List organization members.
 * Requires viewer membership.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = await getServerSupabase();

    await requireOrgRole(supabase, id, user.id, 'viewer');

    const { data, error } = await supabase
      .from('org_members')
      .select('*, profiles!user_id(full_name, avatar_url)')
      .eq('org_id', id)
      .order('invited_at', { ascending: false });

    if (error) return fail(400, 'Gagal memuat anggota', error.message);

    return ok({ data: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/organizations/[id]/members — Invite a user to the organization.
 * Requires admin membership. Returns 409 if user is already a member.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await readJson(req);
    const input = InviteMemberSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, id, user.id, 'admin');

    const { data, error } = await supabase
      .from('org_members')
      .insert({ org_id: id, user_id: input.user_id, role: input.role })
      .select()
      .single();

    if (error?.code === '23505') {
      return fail(409, 'Pengguna sudah menjadi anggota organisasi');
    }
    if (error) return fail(400, 'Gagal mengundang anggota', error.message);

    return ok(data, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
