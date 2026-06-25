import { readDB, writeDB } from '../lib/db.js';
import crypto from 'crypto';

async function forceTeam() {
  const students = await readDB('students');
  const mock1 = students.find(s => s.email === 'kavisha.perera@uni.lk');
  const mock2 = students.find(s => s.email === 'nimesh.jayasuriya@uni.lk');

  if (!mock1 || !mock2) {
    console.error("Could not find mock1 and mock2 students");
    return;
  }

  const teams = await readDB('teams');
  
  // Create a forced team
  const forcedTeamId = crypto.randomUUID();
  const newTeam = {
    id: forcedTeamId,
    memberIds: [mock1.id, mock2.id],
    createdAt: new Date().toISOString()
  };

  teams.push(newTeam);
  
  // Update students
  mock1.teamId = forcedTeamId;
  mock2.teamId = forcedTeamId;

  await writeDB('teams', teams);
  await writeDB('students', students);
  
  console.log("Forced team created for student1 and student2:", forcedTeamId);
}

forceTeam().catch(console.error);
