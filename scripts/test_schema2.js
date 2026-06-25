import { createClient } from '@supabase/supabase-js';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data: teams } = await supabase.from('teams').select('*').limit(1);
  if (teams && teams.length > 0) {
    console.log("Teams columns:", Object.keys(teams[0]));
  }
}
test();
