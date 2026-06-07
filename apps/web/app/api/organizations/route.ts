import { CreateOrganizationSchema, type OrganizationResponse } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/organizations — List organizations for the current user.
 * Returns orgs where the user is owner OR a member.
 */
export async function GET() {
  try {
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('organizations')
      .select('*, org_members(count)')
      .or(`owner_id.eq.${user.id},id.in.(select org_id from org_members where user_id='${user.id}')`)
      .order('created_at', { ascending: false });

    if (error) return fail(400, 'Gagal memuat organisasi', error.message);

    return ok({ data: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/organizations — Create a new organization.
 * Automatically adds the creator as an 'owner' member.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const input = CreateOrganizationSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data: org, error: orgErr } = await supabase
      .from('organizations')
      .insert({ ...input, owner_id: user.id })
      .select()
      .single<OrganizationResponse>();

    if (orgErr) return fail(400, 'Gagal membuat organisasi', orgErr.message);

    // Auto-add owner as member with role 'owner'
    await supabase.from('org_members').insert({
      org_id: org.id,
      user_id: user.id,
      role: 'owner',
      joined_at: new Date().toISOString(),
    });

    return ok(org, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
