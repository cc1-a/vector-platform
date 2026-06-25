import fs from 'fs';
import crypto from 'crypto';

const studentsFile = './data/students.json';
const teamsFile = './data/teams.json';

const students = JSON.parse(fs.readFileSync(studentsFile, 'utf8'));

const teamId = crypto.randomUUID();

const newTeam = {
  id: teamId,
  name: "Team Alpha (Mock 1-4)",
  createdAt: new Date().toISOString(),
  members: []
};

// Map students 1-4 (first 4 in array)
for (let i = 0; i < 4; i++) {
  if (students[i]) {
    students[i].teamId = teamId;
    newTeam.members.push(students[i].id);
  }
}

const teams = JSON.parse(fs.readFileSync(teamsFile, 'utf8') || '[]');
teams.push(newTeam);

fs.writeFileSync(studentsFile, JSON.stringify(students, null, 2));
fs.writeFileSync(teamsFile, JSON.stringify(teams, null, 2));

console.log("Assigned students 1-4 to Team Alpha!");
