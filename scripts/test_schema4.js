import { createClient } from '@supabase/supabase-js';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data } = await supabase.from('meetings').select('*').limit(1);
  if (data && data.length > 0) {
    const meeting = data[0];
    const newAiAnalysis = { ...meeting.aiAnalysis, workingEnvLogs: [{ action: 'test' }] };
    const { error } = await supabase.from('meetings').update({ aiAnalysis: newAiAnalysis }).eq('id', meeting.id);
    console.log("Error updating:", error ? error.message : "Success");
  }
}
test();
