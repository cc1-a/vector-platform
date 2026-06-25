import { readDB, writeDB } from '../lib/db.js';
import crypto from 'crypto';

async function forceTeam() {
  const students = await readDB('students');
  const mock3 = students.find(s => s.email === 'mock3@uni.lk');
  const mock4 = students.find(s => s.email === 'mock4@uni.lk');

  if (!mock3 || !mock4) {
    console.error("Could not find mock3 and mock4 students in Supabase");
    return;
  }

  const teams = await readDB('teams');
  
  // Check if they are already in a team
  if (mock3.teamId || mock4.teamId) {
     console.log("Mock3 or Mock4 is already in a team. Attempting to override...");
  }

  // Create a forced team
  const forcedTeamId = crypto.randomUUID();
  const newTeam = {
    id: forcedTeamId,
    memberIds: [mock3.id, mock4.id],
    createdAt: new Date().toISOString()
  };

  teams.push(newTeam);
  
  // Update students
  mock3.teamId = forcedTeamId;
  mock4.teamId = forcedTeamId;

  await writeDB('teams', teams);
  await writeDB('students', students);
  
  console.log("Forced team created for mock3 and mock4:", forcedTeamId);
}

forceTeam().catch(console.error);
