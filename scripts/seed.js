/**
 * /scripts/seed.js
 * Vector Platform — Seed Script
 *
 * Populates all JSON data files with realistic demo data.
 * Run with: node scripts/seed.js
 *
 * Students: 12 (mix of frontend, backend, uiux, qa, devops, generalist)
 * Projects: 6 (2 deliberately similar for duplicate detection demo)
 * Tasks:    5 (varied complexity)
 * Teams:    Empty (formed via AI after seeding)
 * Meetings: Empty
 * Votes:    Empty
 */

import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { buildProjectVector } from '../lib/duplicateDetector.js';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

// ─── Helpers ────────────────────────────────────────────────────────────────

function uuid() {
  return crypto.randomUUID();
}

function now() {
  return new Date().toISOString();
}

/**
 * Build a 20-dimension student vector from profile.
 * Dimensions:
 *  [0]  frontend        (skill/10)
 *  [1]  backend         (skill/10)
 *  [2]  uiux            (skill/10)
 *  [3]  qa              (skill/10)
 *  [4]  devops          (skill/10)
 *  [5]  mobile          (skill/10)
 *  [6]  dataScience     (skill/10)
 *  [7]  leadership      (skill/10)
 *  [8]  communication   (skill/10)
 *  [9]  problemSolving  (skill/10)
 *  [10] teamwork        (skill/10)
 *  [11] mondayAfternoon (0|1)
 *  [12] mondayEvening   (0|1)
 *  [13] tuesdayAfternoon(0|1)
 *  [14] tuesdayEvening  (0|1)
 *  [15] wednesdayAfternoon(0|1)
 *  [16] wednesdayEvening(0|1)
 *  [17] thursdayAfternoon(0|1)
 *  [18] thursdayEvening (0|1)
 *  [19] availableWeekend(0|1)
 */
function buildStudentVector(profile) {
  const ts = profile.technicalSkills;
  const ss = profile.softSkills;
  const av = profile.availability;

  const weekendAvailable =
    av.saturday || av.sunday ? 1 : 0;

  return [
    ts.frontend / 10,
    ts.backend / 10,
    ts.uiux / 10,
    ts.qa / 10,
    ts.devops / 10,
    ts.mobile / 10,
    ts.dataScience / 10,
    ss.leadership / 10,
    ss.communication / 10,
    ss.problemSolving / 10,
    ss.teamwork / 10,
    av.mondayAfternoon ? 1 : 0,
    av.mondayEvening ? 1 : 0,
    av.tuesdayAfternoon ? 1 : 0,
    av.tuesdayEvening ? 1 : 0,
    av.wednesdayAfternoon ? 1 : 0,
    av.wednesdayEvening ? 1 : 0,
    av.thursdayAfternoon ? 1 : 0,
    av.thursdayEvening ? 1 : 0,
    weekendAvailable,
  ];
}

// ─── Student Definitions ─────────────────────────────────────────────────────

const studentDefs = [
  // --- 3 Frontend-heavy students ---
  {
    name: 'Kavisha Perera',
    email: 'kavisha.perera@uni.lk',
    profile: {
      technicalSkills: { frontend: 9, backend: 3, uiux: 7, qa: 2, devops: 1, mobile: 5, dataScience: 1 },
      softSkills: { leadership: 6, communication: 8, problemSolving: 7, teamwork: 9 },
      availability: {
        mondayAfternoon: true, mondayEvening: true, tuesdayAfternoon: true, tuesdayEvening: false,
        wednesdayAfternoon: true, wednesdayEvening: false, thursdayAfternoon: false, thursdayEvening: true,
        fridayAfternoon: true, fridayEvening: false, saturday: false, sunday: true,
      },
      desiredRole: 'frontend',
      experienceLevel: 'advanced',
      maxWeeklyHours: 20,
    },
  },
  {
    name: 'Nimesh Jayasuriya',
    email: 'nimesh.jayasuriya@uni.lk',
    profile: {
      technicalSkills: { frontend: 8, backend: 2, uiux: 6, qa: 3, devops: 2, mobile: 7, dataScience: 1 },
      softSkills: { leadership: 4, communication: 7, problemSolving: 6, teamwork: 8 },
      availability: {
        mondayAfternoon: false, mondayEvening: true, tuesdayAfternoon: false, tuesdayEvening: true,
        wednesdayAfternoon: false, wednesdayEvening: true, thursdayAfternoon: false, thursdayEvening: true,
        fridayAfternoon: false, fridayEvening: true, saturday: true, sunday: false,
      },
      desiredRole: 'frontend',
      experienceLevel: 'intermediate',
      maxWeeklyHours: 15,
    },
  },
  {
    name: 'Sachini Dissanayake',
    email: 'sachini.dissanayake@uni.lk',
    profile: {
      technicalSkills: { frontend: 8, backend: 4, uiux: 8, qa: 2, devops: 1, mobile: 4, dataScience: 2 },
      softSkills: { leadership: 5, communication: 9, problemSolving: 7, teamwork: 8 },
      availability: {
        mondayAfternoon: true, mondayEvening: false, tuesdayAfternoon: true, tuesdayEvening: false,
        wednesdayAfternoon: true, wednesdayEvening: true, thursdayAfternoon: true, thursdayEvening: false,
        fridayAfternoon: true, fridayEvening: false, saturday: true, sunday: false,
      },
      desiredRole: 'uiux',
      experienceLevel: 'intermediate',
      maxWeeklyHours: 18,
    },
  },
  // --- 3 Backend-heavy students ---
  {
    name: 'Dilshan Rathnayake',
    email: 'dilshan.rathnayake@uni.lk',
    profile: {
      technicalSkills: { frontend: 2, backend: 9, uiux: 1, qa: 5, devops: 6, mobile: 2, dataScience: 4 },
      softSkills: { leadership: 7, communication: 6, problemSolving: 9, teamwork: 7 },
      availability: {
        mondayAfternoon: true, mondayEvening: false, tuesdayAfternoon: true, tuesdayEvening: true,
        wednesdayAfternoon: false, wednesdayEvening: true, thursdayAfternoon: true, thursdayEvening: false,
        fridayAfternoon: true, fridayEvening: true, saturday: false, sunday: false,
      },
      desiredRole: 'backend',
      experienceLevel: 'advanced',
      maxWeeklyHours: 25,
    },
  },
  {
    name: 'Tharindu Wickramasinghe',
    email: 'tharindu.wickramasinghe@uni.lk',
    profile: {
      technicalSkills: { frontend: 3, backend: 8, uiux: 2, qa: 4, devops: 5, mobile: 1, dataScience: 6 },
      softSkills: { leadership: 5, communication: 5, problemSolving: 8, teamwork: 6 },
      availability: {
        mondayAfternoon: false, mondayEvening: true, tuesdayAfternoon: true, tuesdayEvening: true,
        wednesdayAfternoon: true, wednesdayEvening: false, thursdayAfternoon: false, thursdayEvening: true,
        fridayAfternoon: false, fridayEvening: false, saturday: true, sunday: true,
      },
      desiredRole: 'backend',
      experienceLevel: 'intermediate',
      maxWeeklyHours: 20,
    },
  },
  {
    name: 'Lasantha Fernando',
    email: 'lasantha.fernando@uni.lk',
    profile: {
      technicalSkills: { frontend: 4, backend: 9, uiux: 1, qa: 3, devops: 7, mobile: 3, dataScience: 5 },
      softSkills: { leadership: 8, communication: 7, problemSolving: 9, teamwork: 7 },
      availability: {
        mondayAfternoon: true, mondayEvening: true, tuesdayAfternoon: false, tuesdayEvening: false,
        wednesdayAfternoon: true, wednesdayEvening: true, thursdayAfternoon: true, thursdayEvening: true,
        fridayAfternoon: false, fridayEvening: false, saturday: false, sunday: true,
      },
      desiredRole: 'backend',
      experienceLevel: 'advanced',
      maxWeeklyHours: 22,
    },
  },
  // --- 2 UI/UX focused students ---
  {
    name: 'Amaya Senanayake',
    email: 'amaya.senanayake@uni.lk',
    profile: {
      technicalSkills: { frontend: 6, backend: 1, uiux: 9, qa: 2, devops: 1, mobile: 4, dataScience: 1 },
      softSkills: { leadership: 5, communication: 9, problemSolving: 7, teamwork: 8 },
      availability: {
        mondayAfternoon: true, mondayEvening: true, tuesdayAfternoon: true, tuesdayEvening: true,
        wednesdayAfternoon: false, wednesdayEvening: false, thursdayAfternoon: true, thursdayEvening: false,
        fridayAfternoon: true, fridayEvening: false, saturday: true, sunday: false,
      },
      desiredRole: 'uiux',
      experienceLevel: 'intermediate',
      maxWeeklyHours: 16,
    },
  },
  {
    name: 'Hiruni Kularatne',
    email: 'hiruni.kularatne@uni.lk',
    profile: {
      technicalSkills: { frontend: 7, backend: 2, uiux: 8, qa: 3, devops: 1, mobile: 5, dataScience: 2 },
      softSkills: { leadership: 4, communication: 8, problemSolving: 6, teamwork: 9 },
      availability: {
        mondayAfternoon: false, mondayEvening: false, tuesdayAfternoon: true, tuesdayEvening: true,
        wednesdayAfternoon: true, wednesdayEvening: true, thursdayAfternoon: false, thursdayEvening: true,
        fridayAfternoon: true, fridayEvening: true, saturday: false, sunday: false,
      },
      desiredRole: 'uiux',
      experienceLevel: 'beginner',
      maxWeeklyHours: 14,
    },
  },
  // --- 1 QA specialist ---
  {
    name: 'Ruwan Amarasinghe',
    email: 'ruwan.amarasinghe@uni.lk',
    profile: {
      technicalSkills: { frontend: 4, backend: 4, uiux: 2, qa: 9, devops: 5, mobile: 2, dataScience: 3 },
      softSkills: { leadership: 6, communication: 6, problemSolving: 8, teamwork: 7 },
      availability: {
        mondayAfternoon: true, mondayEvening: false, tuesdayAfternoon: false, tuesdayEvening: true,
        wednesdayAfternoon: true, wednesdayEvening: true, thursdayAfternoon: false, thursdayEvening: false,
        fridayAfternoon: true, fridayEvening: true, saturday: true, sunday: false,
      },
      desiredRole: 'qa',
      experienceLevel: 'intermediate',
      maxWeeklyHours: 18,
    },
  },
  // --- 1 DevOps specialist ---
  {
    name: 'Buddhika Madushanka',
    email: 'buddhika.madushanka@uni.lk',
    profile: {
      technicalSkills: { frontend: 2, backend: 6, uiux: 1, qa: 5, devops: 9, mobile: 1, dataScience: 4 },
      softSkills: { leadership: 5, communication: 5, problemSolving: 9, teamwork: 6 },
      availability: {
        mondayAfternoon: false, mondayEvening: true, tuesdayAfternoon: false, tuesdayEvening: true,
        wednesdayAfternoon: false, wednesdayEvening: true, thursdayAfternoon: false, thursdayEvening: true,
        fridayAfternoon: false, fridayEvening: true, saturday: true, sunday: true,
      },
      desiredRole: 'devops',
      experienceLevel: 'advanced',
      maxWeeklyHours: 20,
    },
  },
  // --- 2 Generalists ---
  {
    name: 'Chathurika Pathirana',
    email: 'chathurika.pathirana@uni.lk',
    profile: {
      technicalSkills: { frontend: 6, backend: 6, uiux: 5, qa: 5, devops: 4, mobile: 6, dataScience: 5 },
      softSkills: { leadership: 7, communication: 7, problemSolving: 7, teamwork: 7 },
      availability: {
        mondayAfternoon: true, mondayEvening: true, tuesdayAfternoon: true, tuesdayEvening: false,
        wednesdayAfternoon: true, wednesdayEvening: true, thursdayAfternoon: true, thursdayEvening: false,
        fridayAfternoon: true, fridayEvening: false, saturday: false, sunday: false,
      },
      desiredRole: 'fullstack',
      experienceLevel: 'intermediate',
      maxWeeklyHours: 20,
    },
  },
  {
    name: 'Supun Karunarathne',
    email: 'supun.karunarathne@uni.lk',
    profile: {
      technicalSkills: { frontend: 5, backend: 5, uiux: 4, qa: 6, devops: 3, mobile: 5, dataScience: 7 },
      softSkills: { leadership: 9, communication: 8, problemSolving: 8, teamwork: 8 },
      availability: {
        mondayAfternoon: true, mondayEvening: false, tuesdayAfternoon: true, tuesdayEvening: true,
        wednesdayAfternoon: false, wednesdayEvening: true, thursdayAfternoon: true, thursdayEvening: true,
        fridayAfternoon: false, fridayEvening: false, saturday: true, sunday: true,
      },
      desiredRole: 'manager',
      experienceLevel: 'intermediate',
      maxWeeklyHours: 22,
    },
  },
];

// ─── Project Definitions ──────────────────────────────────────────────────────

const projectDefs = [
  {
    title: 'Student Grade Tracker',
    description:
      'A web-based student grade management system where faculty can record, update, and publish grades for each course. Students can view their academic performance, GPA calculation, course-wise grade breakdown, and receive automated notifications for grade updates and attendance warnings.',
  },
  {
    // Deliberately similar to #1 — triggers duplicate detection demo
    title: 'Academic Performance Dashboard',
    description:
      'An online platform for tracking and monitoring student academic results across all enrolled courses. Lecturers can enter and manage marks, students can check their GPA, subject-wise scores, and progress reports, with automated alerts sent for low attendance or failing grades.',
  },
  {
    title: 'Smart Campus Attendance Tracker',
    description:
      'An IoT-integrated check-in system using QR codes and RFID sensors for automated staff and visitor presence logging across campus buildings. Features a real-time occupancy dashboard, automated absence alerts via SMS, door access control integration, and a web admin panel for facility managers to monitor building usage and generate occupancy reports.',
  },

  {
    title: 'E-Commerce Marketplace for Local Artisans',
    description:
      'A mobile-first ecommerce marketplace connecting Sri Lankan artisans with buyers. Includes product listings, secure payment gateway integration, delivery tracking, seller analytics dashboard, buyer reviews, and a recommendation engine based on purchase history.',
  },
  {
    title: 'AI-Powered Career Path Advisor',
    description:
      'A machine learning recommendation engine that analyzes a user profile — including skills, interests, work experience, and personality assessments — to suggest personalized career paths and relevant online certifications. Uses collaborative filtering and NLP to match users with industry mentors, generate skill gap reports, and deliver weekly AI-curated content feeds based on career goals.',
  },

  {
    title: 'Real-Time Food Delivery Tracking App',
    description:
      'A full-stack food delivery application with restaurant listings, real-time order tracking via WebSockets, driver location maps, payment integration, order history, push notifications, and a restaurant admin panel for menu and inventory management.',
  },
];

// ─── Write JSON helper ────────────────────────────────────────────────────────

async function writeJSON(filename, data) {
  const fp = path.join(DATA_DIR, `${filename}.json`);
  await writeFile(fp, JSON.stringify(data, null, 2), 'utf-8');
  console.log(`  ✓ Wrote ${data.length} records to data/${filename}.json`);
}

// ─── Main Seed Function ───────────────────────────────────────────────────────

async function seed() {
  console.log('\n🌱  Vector Platform — Seeding data files...\n');

  // Ensure /data directory exists
  if (!existsSync(DATA_DIR)) {
    await mkdir(DATA_DIR, { recursive: true });
    console.log('  ✓ Created /data directory');
  }

  // ── Students ──────────────────────────────────────────────────────────────
  const students = studentDefs.map((def) => {
    const profile = {
      technicalSkills: def.profile.technicalSkills,
      softSkills: def.profile.softSkills,
      availability: {
        mondayAfternoon: def.profile.availability.mondayAfternoon,
        mondayEvening: def.profile.availability.mondayEvening,
        tuesdayAfternoon: def.profile.availability.tuesdayAfternoon,
        tuesdayEvening: def.profile.availability.tuesdayEvening,
        wednesdayAfternoon: def.profile.availability.wednesdayAfternoon,
        wednesdayEvening: def.profile.availability.wednesdayEvening,
        thursdayAfternoon: def.profile.availability.thursdayAfternoon,
        thursdayEvening: def.profile.availability.thursdayEvening,
        fridayAfternoon: def.profile.availability.fridayAfternoon ?? false,
        fridayEvening: def.profile.availability.fridayEvening ?? false,
        saturday: def.profile.availability.saturday,
        sunday: def.profile.availability.sunday,
      },
      desiredRole: def.profile.desiredRole,
      experienceLevel: def.profile.experienceLevel,
    };

    const vector = buildStudentVector(profile);

    return {
      id: uuid(),
      name: def.name,
      email: def.email,
      role: 'student',
      onboardingComplete: true,
      teamId: null,
      profile,
      vector,
      capacityTokens: {
        maxWeeklyHours: def.profile.maxWeeklyHours,
        currentActiveHours: 0,
        taskHistory: [],
      },
      peerValidationScore: null,
      inflationFlag: false,
      createdAt: now(),
    };
  });

  await writeJSON('students', students);

  // ── Projects ──────────────────────────────────────────────────────────────
  // Uses the same buildProjectVector from duplicateDetector.js to keep vectors consistent
  const projects = projectDefs.map((def) => ({
    id: uuid(),
    title: def.title,
    description: def.description,
    claimedByTeamId: null,
    status: 'available',
    duplicateCheckVector: buildProjectVector(def.title, def.description),
    createdAt: now(),
  }));

  await writeJSON('projects', projects);

  // ── Tasks ─────────────────────────────────────────────────────────────────
  // Tasks reference the first student as creator (will be updated after team
  // formation). We assign them to no team until teams are formed.
  const creatorId = students[0].id;

  const taskDefs = [
    {
      title: 'Design System & Component Library',
      description:
        'Create a reusable Tailwind-based design system with tokens, typography scale, color palette, button variants, form elements, and card components. Export as a shared Figma file and CSS variables.',
      complexityWeight: 7,
      estimatedHours: 12,
    },
    {
      title: 'User Authentication & Role Management',
      description:
        'Implement JWT-based authentication with register, login, password reset, and role-based route guards (admin, student, faculty). Include rate limiting and secure cookie storage.',
      complexityWeight: 8,
      estimatedHours: 16,
    },
    {
      title: 'Database Schema Design & ERD',
      description:
        'Design the full relational database schema covering all entities. Create ERD diagram, write migration scripts, add seed data for testing, and document all relationships and constraints.',
      complexityWeight: 5,
      estimatedHours: 8,
    },
    {
      title: 'REST API Integration & Testing',
      description:
        'Integrate all third-party APIs (payment gateway, SMS notifications, email service). Write integration tests with 80%+ coverage using Jest. Document all endpoints in Postman.',
      complexityWeight: 9,
      estimatedHours: 20,
    },
    {
      title: 'Deployment Pipeline & CI/CD Setup',
      description:
        'Configure GitHub Actions workflow for automated testing, Docker containerization, and deployment to a cloud provider. Include staging and production environments with environment variable management.',
      complexityWeight: 8,
      estimatedHours: 14,
    },
  ];

  const tasks = taskDefs.map((def) => ({
    id: uuid(),
    title: def.title,
    description: def.description,
    teamId: null,
    assignedTo: null,
    complexityWeight: def.complexityWeight,
    estimatedHours: def.estimatedHours,
    status: 'unassigned',
    transferLog: [],
    createdBy: creatorId,
    createdAt: now(),
    completedAt: null,
  }));

  await writeJSON('tasks', tasks);

  // ── Empty collections ─────────────────────────────────────────────────────
  await writeJSON('teams', []);
  await writeJSON('meetings', []);
  await writeJSON('votes', []);

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n✅  Seed complete!\n');
  console.log('  Students  :', students.length);
  console.log('  Projects  :', projects.length, '(2 similar for duplicate demo)');
  console.log('  Tasks     :', tasks.length);
  console.log('  Teams     : 0 (form via Admin dashboard)');
  console.log('  Meetings  : 0');
  console.log('  Votes     : 0');
  console.log('\n  Run `npm run dev` and visit http://localhost:3000\n');
}

seed().catch((err) => {
  console.error('\n❌  Seed failed:', err.message);
  process.exit(1);
});
