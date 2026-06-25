/**
 * /app/api/teams/form/route.js
 * POST /api/teams/form
 *
 * Trigger AI-powered team formation.
 * Process:
 *  1. Read all students
 *  2. Run matchingEngine.formTeams()
 *  3. Call /api/ai/evaluate for each team (Claude/Gemini evaluation)
 *  4. Save teams to teams.json, update student teamId fields
 *  5. Return formed teams with AI evaluation logs
 *
 * Body: { teamSize?: number, facultyRules?: { requiredRoles, minScheduleOverlap } }
 */

import { readDB, writeDB, updateRecord } from '@/lib/db';
import { formTeams } from '@/lib/matchingEngine';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const teamSize = body.teamSize ?? 4;
    const facultyRules = body.facultyRules ?? {
      requiredRoles: ['frontend', 'backend', 'uiux', 'qa'],
      minScheduleOverlap: 1,
    };

    // ── Step 1: Read all students ─────────────────────────────────────────
    const allStudents = await readDB('students');

    const eligible = allStudents.filter(
      (s) => s.onboardingComplete === true && (s.teamId === null || s.teamId === undefined)
    );

    if (eligible.length < 2) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: `Not enough eligible students to form teams. Found ${eligible.length} (need at least 2 with onboarding complete and no team).`,
        },
        { status: 422 }
      );
    }

    // ── Step 2: Run team formation algorithm ──────────────────────────────
    const { teams, updatedStudents, summary } = await formTeams(allStudents, teamSize, facultyRules);

    if (teams.length === 0) {
      return NextResponse.json(
        { success: false, data: null, error: 'Team formation produced no teams. Check that students have completed onboarding.' },
        { status: 422 }
      );
    }

    // ── Step 3: AI evaluation per team (non-blocking — log errors but don't fail) ──
    const evaluatedTeams = await Promise.all(
      teams.map(async (team) => {
        try {
          const members = updatedStudents.filter((s) => team.memberIds.includes(s.id));
          const evalPayload = {
            team: {
              ...team,
              members: members.map((m) => ({
                id: m.id,
                name: m.name,
                desiredRole: m.profile?.desiredRole,
                experienceLevel: m.profile?.experienceLevel,
                technicalSkills: m.profile?.technicalSkills,
                softSkills: m.profile?.softSkills,
              })),
            },
            facultyRules,
          };

          // Call internal AI evaluate route
          const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
          const evalRes = await fetch(`${baseUrl}/api/ai/evaluate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(evalPayload),
          });

          if (evalRes.ok) {
            const evalData = await evalRes.json();
            if (evalData.success && evalData.data) {
              return {
                ...team,
                aiEvaluationLog: [evalData.data],
                status: evalData.data.recommendation === 'reject'
                  ? 'flagged'
                  : evalData.data.recommendation === 'flag'
                  ? 'flagged'
                  : team.status,
                formationScore: evalData.data.score ?? team.formationScore,
              };
            }
          }
        } catch (evalErr) {
          console.error(`AI eval failed for team ${team.id}:`, evalErr.message);
        }
        return team;
      })
    );

    // ── Step 4: Save teams and update student teamIds ──────────────────────
    // Merge with any existing teams
    const existingTeams = await readDB('teams');
    const newTeamIds = new Set(evaluatedTeams.map((t) => t.id));
    const mergedTeams = [
      ...existingTeams.filter((t) => !newTeamIds.has(t.id)),
      ...evaluatedTeams,
    ];
    await writeDB('teams', mergedTeams);
    await writeDB('students', updatedStudents);

    // ── Step 5: Return results ─────────────────────────────────────────────
    return NextResponse.json({
      success: true,
      data: {
        teams: evaluatedTeams,
        summary: {
          ...summary,
          teamsWithGaps: evaluatedTeams.filter((t) => t.skillGaps.length > 0).length,
          teamsWithConflicts: evaluatedTeams.filter((t) => t.scheduleConflicts.length > 0).length,
          flaggedTeams: evaluatedTeams.filter((t) => t.status === 'flagged').length,
          averageFormationScore:
            Math.round(
              evaluatedTeams.reduce((sum, t) => sum + t.formationScore, 0) / evaluatedTeams.length
            ),
        },
      },
      error: null,
    });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
