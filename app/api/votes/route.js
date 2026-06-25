/**
 * /app/api/votes/route.js
 * GET  /api/votes        → list votes (filterable by teamId)
 * POST /api/votes        → cast a vote or create a new vote session
 *
 * Democratic Override System:
 *  - Any team member can initiate a vote (task-reassign, scope-change, leader-override)
 *  - Votes are recorded per member (one vote per member per session)
 *  - When >50% of team members vote "yes", the action auto-executes
 *  - Resolved votes are immutable — result is locked
 */

import { readDB, writeDB, insertRecord, updateRecord, findById } from '@/lib/db';
import { assignTask, transferTask } from '@/lib/capacityEngine';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const votes = await readDB('votes');
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');
    const resolved = searchParams.get('resolved');

    let result = votes;
    if (teamId) result = result.filter((v) => v.teamId === teamId);
    if (resolved === 'true') result = result.filter((v) => v.result !== null);
    if (resolved === 'false') result = result.filter((v) => v.result === null);

    return NextResponse.json({ success: true, data: result, error: null });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, teamId, type, targetTaskId, voterId, vote, toStudentId, reason } = body;

    // ── Create a new vote session ─────────────────────────────────────────
    if (action === 'create') {
      if (!teamId || !type || !voterId) {
        return NextResponse.json(
          { success: false, data: null, error: 'teamId, type, and voterId are required to create a vote' },
          { status: 400 }
        );
      }

      const validTypes = ['task-reassign', 'scope-change', 'leader-override'];
      if (!validTypes.includes(type)) {
        return NextResponse.json(
          { success: false, data: null, error: `Invalid type. Must be one of: ${validTypes.join(', ')}` },
          { status: 400 }
        );
      }

      // Cast initiator's vote as "yes" automatically
      const newVote = {
        id: crypto.randomUUID(),
        teamId,
        type,
        targetTaskId: targetTaskId ?? null,
        toStudentId: toStudentId ?? null,
        reason: reason ?? '',
        votes: { [voterId]: 'yes' },
        result: null,
        createdAt: new Date().toISOString(),
        resolvedAt: null,
      };

      await insertRecord('votes', newVote);

      // Check if majority already reached (e.g., 1-person team edge case)
      const resolved = await _checkAndExecuteIfMajority(newVote);

      return NextResponse.json({
        success: true,
        data: resolved ?? newVote,
        error: null,
      }, { status: 201 });
    }

    // ── Cast a vote on an existing vote session ───────────────────────────
    if (action === 'cast') {
      const { voteId } = body;
      if (!voteId || !voterId || !vote) {
        return NextResponse.json(
          { success: false, data: null, error: 'voteId, voterId, and vote (yes|no) are required' },
          { status: 400 }
        );
      }

      if (!['yes', 'no'].includes(vote)) {
        return NextResponse.json(
          { success: false, data: null, error: 'vote must be "yes" or "no"' },
          { status: 400 }
        );
      }

      const votes = await readDB('votes');
      const voteSession = votes.find((v) => v.id === voteId);

      if (!voteSession) {
        return NextResponse.json(
          { success: false, data: null, error: `Vote session "${voteId}" not found` },
          { status: 404 }
        );
      }

      if (voteSession.result !== null) {
        return NextResponse.json(
          { success: false, data: voteSession, error: 'This vote session is already resolved.' },
          { status: 409 }
        );
      }

      // Record this member's vote (overwrites if they voted before)
      const updatedVotes = { ...voteSession.votes, [voterId]: vote };
      const updatedSession = { ...voteSession, votes: updatedVotes };

      // Check if majority reached
      const resolved = await _checkAndExecuteIfMajority(updatedSession);

      if (resolved) {
        // Save the resolved session
        await updateRecord('votes', voteId, {
          votes: updatedVotes,
          result: resolved.result,
          resolvedAt: resolved.resolvedAt,
          executionResult: resolved.executionResult ?? null,
        });
        return NextResponse.json({ success: true, data: resolved, error: null });
      }

      // Not yet resolved — just save the updated votes
      await updateRecord('votes', voteId, { votes: updatedVotes });

      const team = await findById('teams', voteSession.teamId);
      const totalMembers = team?.memberIds?.length ?? 1;
      const yesCount = Object.values(updatedVotes).filter((v) => v === 'yes').length;
      const noCount = Object.values(updatedVotes).filter((v) => v === 'no').length;

      return NextResponse.json({
        success: true,
        data: {
          ...updatedSession,
          votes: updatedVotes,
          tally: { yes: yesCount, no: noCount, total: totalMembers, remaining: totalMembers - Object.keys(updatedVotes).length },
          majorityNeeded: Math.floor(totalMembers / 2) + 1,
          resolved: false,
        },
        error: null,
      });
    }

    return NextResponse.json(
      { success: false, data: null, error: 'action must be "create" or "cast"' },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}

// ─── Private: Check majority and auto-execute ─────────────────────────────────

async function _checkAndExecuteIfMajority(voteSession) {
  const team = await findById('teams', voteSession.teamId);
  if (!team) return null;

  const totalMembers = team.memberIds.length;
  const majorityThreshold = Math.floor(totalMembers / 2) + 1;
  const yesCount = Object.values(voteSession.votes).filter((v) => v === 'yes').length;
  const noCount = Object.values(voteSession.votes).filter((v) => v === 'no').length;

  // Majority YES — auto-execute the action
  if (yesCount >= majorityThreshold) {
    let executionResult = null;

    try {
      if (voteSession.type === 'task-reassign' && voteSession.targetTaskId && voteSession.toStudentId) {
        // Find who currently has the task
        const tasks = await readDB('tasks');
        const task = tasks.find((t) => t.id === voteSession.targetTaskId);
        if (task?.assignedTo) {
          const transferResult = await transferTask(
            voteSession.targetTaskId,
            task.assignedTo,
            voteSession.toStudentId,
            `Democratic vote passed (${yesCount}/${totalMembers}). ${voteSession.reason}`
          );
          executionResult = { action: 'task-reassign', success: transferResult.success, task: transferResult.task };
        } else if (task) {
          const assignResult = await assignTask(voteSession.targetTaskId, voteSession.toStudentId);
          executionResult = { action: 'task-assign', success: assignResult.success, task: assignResult.task };
        }
      } else if (voteSession.type === 'leader-override' && voteSession.toStudentId) {
        // Update team leader role
        const updatedRoles = { ...team.roles, leader: voteSession.toStudentId };
        await updateRecord('teams', voteSession.teamId, { roles: updatedRoles });
        executionResult = { action: 'leader-override', success: true, newLeaderId: voteSession.toStudentId };
      } else if (voteSession.type === 'scope-change') {
        // Mark team as needing scope review
        await updateRecord('teams', voteSession.teamId, {
          status: 'flagged',
          scopeChangeRequested: true,
          scopeChangeReason: voteSession.reason,
        });
        executionResult = { action: 'scope-change', success: true, reason: voteSession.reason };
      }
    } catch (execErr) {
      executionResult = { error: execErr.message };
    }

    return {
      ...voteSession,
      result: 'passed',
      resolvedAt: new Date().toISOString(),
      executionResult,
      tally: { yes: yesCount, no: noCount, total: totalMembers },
      resolved: true,
    };
  }

  // Majority NO — motion rejected
  if (noCount >= majorityThreshold) {
    return {
      ...voteSession,
      result: 'rejected',
      resolvedAt: new Date().toISOString(),
      executionResult: null,
      tally: { yes: yesCount, no: noCount, total: totalMembers },
      resolved: true,
    };
  }

  // No majority yet
  return null;
}
