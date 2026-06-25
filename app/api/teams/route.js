/**
 * /app/api/teams/route.js
 * GET /api/teams → return all teams (optionally with populated member data)
 */

import { readDB, findById } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const teams = await readDB('teams');
    const { searchParams } = new URL(request.url);
    const populate = searchParams.get('populate') === 'true';
    const status = searchParams.get('status');

    let result = teams;

    // Filter by status if requested
    if (status) {
      result = result.filter((t) => t.status === status);
    }

    // Optionally populate member details
    if (populate) {
      const students = await readDB('students');
      const projects = await readDB('projects');

      result = result.map((team) => {
        const members = students.filter((s) => team.memberIds.includes(s.id));
        const project = team.projectId
          ? projects.find((p) => p.id === team.projectId) ?? null
          : null;
        return { ...team, members, project };
      });
    }

    return NextResponse.json({ success: true, data: result, error: null });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
