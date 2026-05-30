import { createServiceRoleClient } from '@gaweanid/db';

const sb = createServiceRoleClient();

async function probe() {
  // Does a basic table select resolve, or collapse to never?
  const r1 = await sb.from('profiles').select('id, role, full_name').eq('id', 'x').single();
  const role = r1.data?.role;
  const name = r1.data?.full_name;

  // Does an rpc resolve?
  const r2 = await sb.rpc('is_admin');

  return { role, name, admin: r2.data };
}

void probe();
