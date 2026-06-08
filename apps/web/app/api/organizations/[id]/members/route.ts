import { InviteMemberSchema } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getAdminSupabase } from '@/lib/supabase/admin';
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

    let inviteeId = input.user_id;
    const identifier = input.identifier?.trim();

    if (!inviteeId && identifier) {
      if (identifier.includes('@')) {
        const admin = getAdminSupabase();
        const { data: users, error: authError } = await admin.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });
        if (authError) return fail(400, 'Gagal mencari pengguna', authError.message);
        inviteeId = users.users.find(
          (candidate) => candidate.email?.toLowerCase() === identifier.toLowerCase()
        )?.id;
      } else {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id')
          .eq('phone', identifier)
          .maybeSingle<{ id: string }>();
        if (profileError) return fail(400, 'Gagal mencari pengguna', profileError.message);
        inviteeId = profile?.id;
      }
    }

    if (!inviteeId) {
      return fail(404, 'Pengguna belum ditemukan. Minta anggota mendaftar GaweanID terlebih dahulu.');
    }

    const { data, error } = await supabase
      .from('org_members')
      .insert({ org_id: id, user_id: inviteeId, role: input.role })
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
