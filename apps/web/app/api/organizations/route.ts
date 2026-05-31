import { CreateOrganizationSchema, type OrganizationResponse } from '@gaweanid/types';
import type { Organization, OrgMember } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * POST /api/organizations — Create an organization (T35). Any authenticated
 * user. The create_organization() RPC also adds the caller as 'owner' member.
 */
export async function POST(req: Request) {
  try {
    await requireAuth();
    const body = await readJson(req);
    const input = CreateOrganizationSchema.parse(body);

    const supabase = await getServerSupabase();
    const { data, error } = await supabase.rpc('create_organization', {
      p_name: input.name,
      p_business_type: input.business_type,
      p_address: input.address ?? null,
      p_logo_url: input.logo_url ?? null,
    });

    if (error || !data) return fail(400, 'Gagal membuat organisasi', error?.message);

    return ok(data, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * GET /api/organizations — List organizations the current user belongs to,
 * with their role in each. RLS limits visibility to member orgs.
 */
export async function GET() {
  try {
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { data: memberships, error } = await supabase
      .from('org_members')
      .select('role, org:organizations(*)')
      .eq('user_id', user.id);

    if (error) return fail(400, 'Gagal memuat organisasi', error.message);

    const orgs: OrganizationResponse[] = [];
    for (const m of memberships ?? []) {
      const row = m as unknown as { role: string; org: Organization | null };
      if (!row.org) continue;
      orgs.push({
        id: row.org.id,
        name: row.org.name,
        business_type: row.org.business_type as OrganizationResponse['business_type'],
        address: row.org.address,
        logo_url: row.org.logo_url,
        owner_id: row.org.owner_id,
        subscription_plan: row.org.subscription_plan as OrganizationResponse['subscription_plan'],
        max_workers: row.org.max_workers,
        created_at: row.org.created_at,
        my_role: row.role as OrganizationResponse['my_role'],
      });
    }

    return ok({ data: orgs });
  } catch (err) {
    return toErrorResponse(err);
  }
}
