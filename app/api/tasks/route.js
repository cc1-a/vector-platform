/**
 * /app/api/tasks/route.js
 * GET  /api/tasks  → list all tasks (filterable by teamId, status)
 * POST /api/tasks  → create a new task
 */

import { readDB, insertRecord } from '@/lib/db';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const tasks = await readDB('tasks');
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const status = searchParams.get('status');
    const assignedTo = searchParams.get('assignedTo');

    let result = tasks;
    if (teamId) result = result.filter((t) => t.teamId === teamId);
    if (status) result = result.filter((t) => t.status === status);
    if (assignedTo) result = result.filter((t) => t.assignedTo === assignedTo);

    return NextResponse.json({ success: true, data: result, error: null });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { title, description, teamId, complexityWeight, estimatedHours, createdBy } = body;

    if (!title || !teamId || !createdBy) {
      return NextResponse.json(
        { success: false, data: null, error: 'title, teamId, and createdBy are required' },
        { status: 400 }
      );
    }

    const weight = Math.min(10, Math.max(1, Number(complexityWeight) || 1));

    const task = {
      id: crypto.randomUUID(),
      title,
      description: description ?? '',
      teamId,
      assignedTo: null,
      complexityWeight: weight,
      estimatedHours: Number(estimatedHours) || weight,
      status: 'unassigned',
      transferLog: [],
      createdBy,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    await insertRecord('tasks', task);
    return NextResponse.json({ success: true, data: task, error: null }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
