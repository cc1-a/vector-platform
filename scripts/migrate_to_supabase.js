import { createClient } from '@supabase/supabase-js';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function readLocalDB(filename) {
  const fp = path.resolve(__dirname, `../data/${filename}.json`);
  try {
    const raw = await readFile(fp, 'utf-8');
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '') return [];
    return JSON.parse(trimmed);
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

async function migrateTable(tableName) {
  console.log(`Migrating ${tableName}...`);
  const data = await readLocalDB(tableName);
  
  if (data.length === 0) {
    console.log(`  No data in ${tableName}.json, skipping.`);
    return;
  }
  
  // Upsert the data
  const { error } = await supabase.from(tableName).upsert(data);
  if (error) {
    console.error(`  Error migrating ${tableName}:`, error.message);
  } else {
    console.log(`  ✓ Successfully migrated ${data.length} records into ${tableName}`);
  }
}

async function run() {
  await migrateTable('students');
  await migrateTable('projects');
  await migrateTable('tasks');
  await migrateTable('teams');
  await migrateTable('meetings');
  await migrateTable('votes');
  
  console.log("Migration complete!");
}

run();
