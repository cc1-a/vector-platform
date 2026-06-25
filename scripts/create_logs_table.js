import { createClient } from '@supabase/supabase-js';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // must be service role key to execute sql
// Wait, we can't execute DDL via the JS client easily without rpc or raw sql.
// Does Supabase have REST endpoint to create table? No.
