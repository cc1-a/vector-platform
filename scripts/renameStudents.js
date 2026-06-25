import fs from 'fs';

const studentsFile = './data/students.json';
const students = JSON.parse(fs.readFileSync(studentsFile, 'utf8'));

for (let i = 0; i < 10; i++) {
  if (students[i]) {
    students[i].name = `Mock Student ${i + 1}`;
  }
}

fs.writeFileSync(studentsFile, JSON.stringify(students, null, 2));

console.log("Renamed students to Mock Student 1-10!");
