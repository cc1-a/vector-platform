import { writeDB } from '../lib/db.js';
import crypto from 'crypto';

function uuid() {
  return crypto.randomUUID();
}

function now() {
  return new Date().toISOString();
}

const mockStudents = Array.from({ length: 10 }).map((_, i) => ({
  id: uuid(),
  name: `Mock Student ${i + 1}`,
  email: `mock${i + 1}@uni.lk`,
  role: 'student',
  onboardingComplete: true,
  teamId: null,
  profile: {
    technicalSkills: { frontend: 5, backend: 5, uiux: 5, qa: 5, devops: 5, mobile: 5, dataScience: 5 },
    softSkills: { leadership: 5, communication: 5, problemSolving: 5, teamwork: 5 },
    availability: { mondayAfternoon: true, mondayEvening: true },
    desiredRole: 'fullstack',
    experienceLevel: 'intermediate',
  },
  vector: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 1, 0, 0, 0, 0, 0, 0, 0],
  capacityTokens: {
    maxWeeklyHours: 20,
    currentActiveHours: 0,
    taskHistory: [],
  },
  peerValidationScore: null,
  inflationFlag: false,
  createdAt: now(),
}));

async function seedSupabase() {
  console.log('Seeding Supabase with 10 mock students...');
  try {
    await writeDB('students', mockStudents);
    console.log('Successfully seeded Supabase!');
  } catch (error) {
    console.error('Failed to seed Supabase:', error);
  }
}

seedSupabase();
