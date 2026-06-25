/**
 * /app/api/tasks/assign/route.js
 * POST /api/tasks/assign
 *
 * Assign a task to a student, with capacity check.
 * If the requested student is over capacity, auto-redirects to the
 * next available team member.
 * If the entire team is at capacity, suggests a democratic vote.
 *
 * Body: { taskId, studentId }
 */

import { assignTask } from '@/lib/capacityEngine';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { taskId, studentId } = body;

    if (!taskId || !studentId) {
      return NextResponse.json(
        { success: false, data: null, error: 'taskId and studentId are required' },
        { status: 400 }
      );
    }

    const result = await assignTask(taskId, studentId);

    if (!result.success) {
      // Entire team at capacity — suggest democratic vote
      const suggestVote = result.error?.includes('Entire team');
      return NextResponse.json(
        {
          success: false,
          data: {
            task: result.task,
            suggestVote,
            blockedReason: result.error,
            redirectReason: result.redirectReason,
          },
          error: result.error,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        task: result.task,
        assignedTo: result.assignedTo,
        redirected: result.redirected,
        redirectReason: result.redirectReason,
      },
      error: null,
    });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
