import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function injectLogs() {
  const { data: meetings, error } = await supabase.from('meetings').select('*');
  if (error) {
    console.error("Error fetching meetings:", error);
    return;
  }

  for (const meeting of meetings) {
    if (meeting.aiAnalysis) {
      const updatedAnalysis = {
        ...meeting.aiAnalysis,
        workingEnvLogs: [
          {
            type: "CODE_EDITED",
            studentId: "student1",
            taskId: "task-demo-1",
            details: "Edited Lines 1-5 in report.txt",
            flagged: false,
            pastedTextPreview: "Changes made around Line 1",
            timestamp: new Date(Date.now() - 50000).toISOString()
          },
          {
            type: "PASTE_DETECTED",
            studentId: "student2",
            taskId: "task-demo-1",
            details: "Pasted 842 characters in index.js",
            flagged: true,
            pastedTextPreview: "function performAnalysis() { const data = fetchRemoteData()...",
            timestamp: new Date(Date.now() - 120000).toISOString()
          },
          {
            type: "FILE_CREATED",
            studentId: "student1",
            taskId: "task-demo-1",
            details: "Created file script.js",
            flagged: false,
            pastedTextPreview: "",
            timestamp: new Date(Date.now() - 300000).toISOString()
          }
        ]
      };
      
      await supabase
        .from('meetings')
        .update({ aiAnalysis: updatedAnalysis })
        .eq('id', meeting.id);
    }
  }
  console.log("Mock logs injected successfully!");
}

injectLogs();
