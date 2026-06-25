import { createClient } from '@supabase/supabase-js';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  const tables = ['students', 'teams', 'tasks', 'meetings'];
  for (const t of tables) {
    const { data } = await supabase.from(t).select('*').limit(1);
    if (data && data.length > 0) {
      console.log(`Table ${t}:`, Object.keys(data[0]));
    }
  }
}
check();
