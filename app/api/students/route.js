/**
 * /app/api/students/route.js
 * GET  /api/students  → return all students
 * POST /api/students  → create a new student
 */

import { readDB, insertRecord } from '@/lib/db';
import { buildStudentVector } from '@/lib/vectorEngine';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const students = await readDB('students');
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const onboarded = searchParams.get('onboarded');

    let result = students;
    if (teamId) result = result.filter((s) => s.teamId === teamId);
    if (onboarded === 'true') result = result.filter((s) => s.onboardingComplete === true);
    if (onboarded === 'false') result = result.filter((s) => s.onboardingComplete === false);

    result.sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { numeric: true }));

    return NextResponse.json({ success: true, data: result, error: null });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, email, profile } = body;

    if (!name || !email) {
      return NextResponse.json(
        { success: false, data: null, error: 'name and email are required' },
        { status: 400 }
      );
    }

    // Build vector from profile if provided
    const vector = profile ? buildStudentVector(profile) : [];

    const student = {
      id: crypto.randomUUID(),
      name,
      email,
      role: 'student',
      onboardingComplete: false,
      teamId: null,
      profile: profile ?? {
        technicalSkills: { frontend: 0, backend: 0, uiux: 0, qa: 0, devops: 0, mobile: 0, dataScience: 0 },
        softSkills: { leadership: 0, communication: 0, problemSolving: 0, teamwork: 0 },
        availability: {
          mondayAfternoon: false, mondayEvening: false,
          tuesdayAfternoon: false, tuesdayEvening: false,
          wednesdayAfternoon: false, wednesdayEvening: false,
          thursdayAfternoon: false, thursdayEvening: false,
          fridayAfternoon: false, fridayEvening: false,
          saturday: false, sunday: false,
        },
        desiredRole: '',
        experienceLevel: 'beginner',
      },
      vector,
      capacityTokens: {
        maxWeeklyHours: body.maxWeeklyHours ?? 20,
        currentActiveHours: 0,
        taskHistory: [],
      },
      peerValidationScore: null,
      inflationFlag: false,
      createdAt: new Date().toISOString(),
    };

    await insertRecord('students', student);
    return NextResponse.json({ success: true, data: student, error: null }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
