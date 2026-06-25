import { readDB, writeDB } from '../lib/db.js';
import crypto from 'crypto';

async function fix() {
  const students = await readDB('students');
  
  // Sort students
  students.sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { numeric: true }));

  // Rename Mock to Student
  for (let i = 0; i < students.length; i++) {
    if (students[i].name.startsWith('Mock ')) {
      students[i].name = students[i].name.replace('Mock ', '');
    }
  }

  // Check if they are already in a team
  const teams = await readDB('teams') || [];
  
  const teamId = crypto.randomUUID();
  const newTeam = {
    id: teamId,
    memberIds: [students[0].id, students[1].id, students[2].id, students[3].id],
    createdAt: new Date().toISOString()
  };
  
  // Remove existing team associations for these 4 students just in case
  const oldTeamIds = [students[0].teamId, students[1].teamId, students[2].teamId, students[3].teamId].filter(Boolean);
  
  students[0].teamId = teamId;
  students[1].teamId = teamId;
  students[2].teamId = teamId;
  students[3].teamId = teamId;

  // We could filter out old teams if they are now empty, but appending is fine.
  teams.push(newTeam);

  await writeDB('teams', teams);
  await writeDB('students', students);

  console.log("Updated student names and grouped Student 1-4 into team: " + teamId);
}

fix().catch(console.error);
