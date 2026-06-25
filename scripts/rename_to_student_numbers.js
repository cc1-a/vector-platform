import { readDB, writeDB } from '../lib/db.js';

async function renameStudents() {
  const students = await readDB('students');
  
  // Sort students numerically to ensure 1 is first
  students.sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { numeric: true }));

  for (let i = 0; i < students.length; i++) {
    // Change to student1, student2, etc.
    students[i].name = `student${i + 1}`;
  }

  await writeDB('students', students);
  console.log("Renamed students to student1, student2, etc.");
}

renameStudents().catch(console.error);
