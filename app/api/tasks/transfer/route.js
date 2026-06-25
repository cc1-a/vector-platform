/**
 * /app/api/tasks/transfer/route.js
 * POST /api/tasks/transfer
 *
 * Transfer a task from one student to another.
 * Frees the fromStudent's tokens, checks toStudent capacity,
 * locks toStudent tokens, and appends an immutable audit log entry.
 *
 * Body: { taskId, fromStudentId, toStudentId, reason }
 */

import { transferTask } from '@/lib/capacityEngine';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { taskId, fromStudentId, toStudentId, reason } = body;

    if (!taskId || !fromStudentId || !toStudentId) {
      return NextResponse.json(
        { success: false, data: null, error: 'taskId, fromStudentId, and toStudentId are required' },
        { status: 400 }
      );
    }

    if (fromStudentId === toStudentId) {
      return NextResponse.json(
        { success: false, data: null, error: 'fromStudentId and toStudentId must be different' },
        { status: 400 }
      );
    }

    const result = await transferTask(taskId, fromStudentId, toStudentId, reason ?? 'No reason provided');

    if (!result.success) {
      return NextResponse.json(
        { success: false, data: { task: result.task }, error: result.error },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        task: result.task,
        transferLog: result.task.transferLog,
        latestTransfer: result.task.transferLog[result.task.transferLog.length - 1],
      },
      error: null,
    });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
