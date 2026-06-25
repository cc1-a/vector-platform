import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function randomizeCapacity() {
  const { data: students, error } = await supabase.from('students').select('*');
  if (error) {
    console.error("Error fetching students:", error);
    return;
  }

  for (const student of students) {
    if (student.capacityTokens) {
      const randomHours = Math.floor(Math.random() * (student.capacityTokens.maxWeeklyHours + 1));
      const updatedTokens = {
        ...student.capacityTokens,
        currentActiveHours: randomHours
      };
      
      const { error: updateError } = await supabase
        .from('students')
        .update({ capacityTokens: updatedTokens })
        .eq('id', student.id);
        
      if (updateError) {
        console.error(`Error updating student ${student.id}:`, updateError);
      } else {
        console.log(`Updated ${student.name} to ${randomHours}/${student.capacityTokens.maxWeeklyHours} hours`);
      }
    }
  }
  console.log("Capacity hours randomized successfully!");
}

randomizeCapacity();
