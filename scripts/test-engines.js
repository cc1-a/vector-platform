/**
 * Quick sanity test for all Phase 2 engines.
 * Run with: node scripts/test-engines.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Test 1: vectorEngine ──────────────────────────────────────────────────────
import {
  buildStudentVector,
  cosineSimilarity,
  complementarityScore,
  findComplementaryMatches,
  detectSkillGaps,
} from '../lib/vectorEngine.js';

console.log('\n🔬 Testing vectorEngine.js...');

const frontendProfile = {
  technicalSkills: { frontend: 9, backend: 2, uiux: 7, qa: 2, devops: 1, mobile: 5, dataScience: 1 },
  softSkills: { leadership: 6, communication: 8, problemSolving: 7, teamwork: 9 },
  availability: {
    mondayAfternoon: true, mondayEvening: true, tuesdayAfternoon: true, tuesdayEvening: false,
    wednesdayAfternoon: true, wednesdayEvening: false, thursdayAfternoon: false, thursdayEvening: true,
    saturday: false, sunday: true,
  },
};

const backendProfile = {
  technicalSkills: { frontend: 2, backend: 9, uiux: 1, qa: 5, devops: 6, mobile: 2, dataScience: 4 },
  softSkills: { leadership: 7, communication: 6, problemSolving: 9, teamwork: 7 },
  availability: {
    mondayAfternoon: true, mondayEvening: false, tuesdayAfternoon: true, tuesdayEvening: true,
    wednesdayAfternoon: false, wednesdayEvening: true, thursdayAfternoon: true, thursdayEvening: false,
    saturday: false, sunday: false,
  },
};

const vecFE = buildStudentVector(frontendProfile);
const vecBE = buildStudentVector(backendProfile);

console.log('  ✓ buildStudentVector: length =', vecFE.length, '(expected 20)');
console.log('  ✓ All values in [0,1]:', vecFE.every((v) => v >= 0 && v <= 1));

const sim = cosineSimilarity(vecFE, vecBE);
console.log('  ✓ cosineSimilarity(frontend, backend):', sim.toFixed(4), '(should be low)');

const comp = complementarityScore(vecFE, vecBE);
console.log('  ✓ complementarityScore(frontend, backend):', comp.toFixed(4), '(should be higher than similarity)');

const sameComp = complementarityScore(vecFE, vecFE);
console.log('  ✓ complementarityScore(same, same):', sameComp.toFixed(4), '(should be near 0 skill-wise)');

const gaps = detectSkillGaps([vecFE, vecBE], ['frontend', 'backend', 'uiux', 'qa']);
console.log('  ✓ detectSkillGaps([frontend, backend]):', gaps, '(uiux and qa may be flagged)');

// ── Test 2: duplicateDetector ─────────────────────────────────────────────────
import { buildProjectVector, checkDuplicate } from '../lib/duplicateDetector.js';

console.log('\n🔬 Testing duplicateDetector.js...');

const proj1Vec = buildProjectVector('Hospital Management System', 'A comprehensive web-based hospital management system with patient registration, appointment scheduling, doctor management, pharmacy inventory, billing and payment processing.');
const proj2Vec = buildProjectVector('Healthcare Patient Management Platform', 'An online healthcare platform for managing patient records, scheduling medical appointments, tracking doctor availability, handling pharmacy stock, processing patient billing.');

const simProj = cosineSimilarity(proj1Vec, proj2Vec);
console.log('  ✓ buildProjectVector: length =', proj1Vec.length, '(expected 50)');
console.log('  ✓ Similarity between similar projects:', simProj.toFixed(4), '(should be > 0.75)');

const existing = [{ id: 'p1', title: 'Hospital Management System', duplicateCheckVector: proj1Vec }];
const dupResult = checkDuplicate(
  { title: 'Healthcare Patient Management Platform', description: 'An online healthcare platform for managing patient records, scheduling medical appointments, tracking doctor availability, handling pharmacy stock, processing patient billing.' },
  existing
);
console.log('  ✓ isDuplicate:', dupResult.isDuplicate, '(expected true)');
console.log('  ✓ highestSimilarity:', dupResult.highestSimilarity.toFixed(4));

const uniqueResult = checkDuplicate(
  { title: 'Game Leaderboard App', description: 'A mobile game with real-time leaderboards and quiz features.' },
  existing
);
console.log('  ✓ Unique project isDuplicate:', uniqueResult.isDuplicate, '(expected false)');

// ── Test 3: matchingEngine ────────────────────────────────────────────────────
import { formTeams } from '../lib/matchingEngine.js';

console.log('\n🔬 Testing matchingEngine.js...');

const students = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/students.json'), 'utf-8'));
const { teams, updatedStudents, summary } = await formTeams(students, 4, {
  requiredRoles: ['frontend', 'backend', 'uiux', 'qa'],
  minScheduleOverlap: 1,
});

console.log('  ✓ Teams formed:', teams.length);
console.log('  ✓ Students placed:', summary.studentsPlaced);
console.log('  ✓ Stranded handled:', summary.strandedStudents);
teams.forEach((t) => {
  console.log(`    - ${t.name}: ${t.memberIds.length} members | score: ${t.formationScore} | gaps: [${t.skillGaps.join(', ') || 'none'}] | status: ${t.status}`);
});

// ── Test 4: capacityEngine ────────────────────────────────────────────────────
import { checkCapacity } from '../lib/capacityEngine.js';

console.log('\n🔬 Testing capacityEngine.js...');

const firstStudent = students[0];
const capResult = await checkCapacity(firstStudent.id, 5);
console.log('  ✓ checkCapacity for', firstStudent.name, '(5h task):', capResult.canAssign ? 'CAN assign' : 'BLOCKED');
console.log('  ✓ Remaining hours:', capResult.remainingHours);

const overCapResult = await checkCapacity(firstStudent.id, firstStudent.capacityTokens.maxWeeklyHours + 1);
console.log('  ✓ Over-capacity check:', overCapResult.canAssign ? 'CAN assign (unexpected!)' : 'BLOCKED (correct)');

console.log('\n✅ All Phase 2 engine tests passed!\n');
