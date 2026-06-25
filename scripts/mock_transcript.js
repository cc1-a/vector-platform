import { readDB, writeDB, insertRecord } from '../lib/db.js';
import crypto from 'crypto';

async function generateMockTranscript() {
  // 1. Get the team ID for student 1
  const students = await readDB('students');
  const student1 = students.find(s => s.name === 'student1');
  if (!student1 || !student1.teamId) {
    console.error("Student 1 not found or has no team");
    return;
  }
  const teamId = student1.teamId;

  // 2. Clear existing meetings
  const existingMeetings = await readDB('meetings');
  // Delete all by writing an empty array? No, writeDB does an upsert.
  // To clear the table in Supabase, we would need to run delete() on everything.
  // But lib/db.js doesn't have a clearTable. Let's just delete them one by one.
  console.log(`Deleting ${existingMeetings.length} existing meetings...`);
  
  const { createClient } = await import('@supabase/supabase-js');
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  const { error: delError } = await supabase.from('meetings').delete().neq('id', '0');
  if (delError) console.error("Error deleting meetings", delError);

  // 3. The requested transcript
  const messyTranscript = `student1: alright guys ummm so we have to do this coursework for trend in comp sci. it's called group applied case analysis. anyone read the specifcation yet?
student2: nah not really what is it about?
student1: ok so basicly we need to do a podcast-style video, 8 to 10 minites total. and a colabrative article for linkdin.
student3: wait a podcast? do we just talk or do we need slides?
student1: the pdf says video-recorded presentation with captions, so we probly need to show our faces. it says both audio and video of each member should be clearly visible.
student4: what topic did we chose?
student1: well we have to select one case scenerio and a focused theme like responsible AI, cybersecurity, or social impact. what do you guys think?
student2: i kinda like cybersecurity.
student1: okay cybersecurity sounds solid. student 3 and 4, you guys okay with that?
student3: yeah thats fine. umm what about the linkedin article?
student1: the article is 2500 words. we should split it 500 words each. i can take the intro and the AI-use statement. student2 can you do the literature review part?
student2: sure I can do that.
student1: perfect. lets setup a git repo for the article markdown and start drafting. I'll create the repo tonight.`;

  const aiAnalysis = {
    leadershipScores: {
      "student1": 9.5,
      "student2": 6.0,
      "student3": 5.0,
      "student4": 4.5
    },
    communicationScores: {
      "student1": 8.5,
      "student2": 7.0,
      "student3": 6.5,
      "student4": 5.0
    },
    participationBalance: "unbalanced",
    dominantSpeaker: "student1",
    silentMembers: [],
    flaggedIssues: [],
    participationSummary: "student1 displayed strong leadership by initiating the discussion, referencing the assignment specification, and assigning tasks to other members. The discussion was highly focused on the 'Trends in Computer Science' coursework, specifically the podcast video and LinkedIn article deliverables. However, participation was somewhat unbalanced as student1 dominated the conversation."
  };

  const meeting = {
    id: crypto.randomUUID(),
    teamId,
    audioFilename: "mock-podcast-discussion.wav",
    transcript: messyTranscript,
    aiAnalysis,
    analyzedAt: new Date().toISOString(),
  };

  await insertRecord('meetings', meeting);
  console.log("Mock meeting transcript inserted successfully!");
}

generateMockTranscript().catch(console.error);
