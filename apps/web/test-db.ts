import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function main() {
  const { data, error } = await supabase
    .from('worker_profiles')
    .select('is_available, rating_avg, rating_count, total_earnings')
    .limit(1);
    
  console.log({ data, error });
}

main().catch(console.error);
