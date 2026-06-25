/**
 * /app/api/projects/route.js
 * GET  /api/projects       → list all projects
 * POST /api/projects/claim → claim a project for a team
 */

import { readDB, updateRecord, insertRecord } from '@/lib/db';
import { buildProjectVector } from '@/lib/duplicateDetector';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const projects = await readDB('projects');
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let result = projects;
    if (status) result = result.filter((p) => p.status === status);

    return NextResponse.json({ success: true, data: result, error: null });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, teamId, projectId, title, description } = body;

    // ── Claim an existing project ──────────────────────────────────────────
    if (action === 'claim') {
      if (!teamId || !projectId) {
        return NextResponse.json(
          { success: false, data: null, error: 'teamId and projectId are required to claim' },
          { status: 400 }
        );
      }

      const projects = await readDB('projects');
      const project = projects.find((p) => p.id === projectId);

      if (!project) {
        return NextResponse.json(
          { success: false, data: null, error: `Project "${projectId}" not found` },
          { status: 404 }
        );
      }

      if (project.status !== 'available') {
        return NextResponse.json(
          { success: false, data: null, error: `Project is already ${project.status}` },
          { status: 409 }
        );
      }

      const updated = await updateRecord('projects', projectId, {
        claimedByTeamId: teamId,
        status: 'claimed',
        claimedAt: new Date().toISOString(),
      });

      // Also update the team's projectId
      await updateRecord('teams', teamId, { projectId });

      return NextResponse.json({ success: true, data: updated, error: null });
    }

    // ── Submit a brand new project idea ───────────────────────────────────
    if (action === 'create' || (!action && title)) {
      if (!title || !description) {
        return NextResponse.json(
          { success: false, data: null, error: 'title and description are required' },
          { status: 400 }
        );
      }

      const newProject = {
        id: crypto.randomUUID(),
        title,
        description,
        claimedByTeamId: teamId ?? null,
        status: teamId ? 'claimed' : 'available',
        duplicateCheckVector: buildProjectVector(title, description),
        createdAt: new Date().toISOString(),
      };

      await insertRecord('projects', newProject);
      return NextResponse.json({ success: true, data: newProject, error: null }, { status: 201 });
    }

    return NextResponse.json(
      { success: false, data: null, error: 'Invalid action. Use action: "claim" or "create"' },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
