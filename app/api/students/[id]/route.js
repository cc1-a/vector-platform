/**
 * /app/api/students/[id]/route.js
 * GET    /api/students/:id  → get single student
 * PUT    /api/students/:id  → update student (including onboarding completion)
 * DELETE /api/students/:id  → delete student
 */

import { findById, updateRecord, deleteRecord } from '@/lib/db';
import { buildStudentVector } from '@/lib/vectorEngine';
import { NextResponse } from 'next/server';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const student = await findById('students', id);
    if (!student) {
      return NextResponse.json(
        { success: false, data: null, error: `Student "${id}" not found` },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: student, error: null });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await findById('students', id);
    if (!existing) {
      return NextResponse.json(
        { success: false, data: null, error: `Student "${id}" not found` },
        { status: 404 }
      );
    }

    // If profile is being updated, rebuild vector
    let updates = { ...body };
    if (body.profile) {
      updates.vector = buildStudentVector(body.profile);
    }

    // If completing onboarding, mark it
    if (body.onboardingComplete === true) {
      updates.onboardingComplete = true;
    }

    const updated = await updateRecord('students', id, updates);
    return NextResponse.json({ success: true, data: updated, error: null });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const deleted = await deleteRecord('students', id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, data: null, error: `Student "${id}" not found` },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: { id }, error: null });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
