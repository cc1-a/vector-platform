/**
 * /app/api/ai/validate/route.js
 * POST /api/ai/validate
 *
 * Peer validation update:
 *  1. Receive peer ratings for a student
 *  2. Average incoming peer scores
 *  3. Compare to self-assessed vector
 *  4. If discrepancy > 30%: set inflationFlag = true, adjust vector
 *  5. Save updated student profile
 *
 * Body: { raterId, rateeId, scores: { taskCompletion, quality, communication } }
 */

import { findById, updateRecord } from '@/lib/db';
import { buildStudentVector } from '@/lib/vectorEngine';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { raterId, rateeId, scores } = body;

    if (!raterId || !rateeId || !scores) {
      return NextResponse.json(
        { success: false, data: null, error: 'raterId, rateeId, and scores are required' },
        { status: 400 }
      );
    }

    const ratee = await findById('students', rateeId);
    const rater = await findById('students', raterId);

    if (!ratee) {
      return NextResponse.json(
        { success: false, data: null, error: `Student ratee "${rateeId}" not found` },
        { status: 404 }
      );
    }
    if (!rater) {
      return NextResponse.json(
        { success: false, data: null, error: `Student rater "${raterId}" not found` },
        { status: 404 }
      );
    }

    // ── Compute incoming peer score (0–10 scale) ──────────────────────────
    const { taskCompletion = 5, quality = 5, communication = 5 } = scores;
    const peerAverage = (Number(taskCompletion) + Number(quality) + Number(communication)) / 3;

    // ── Get existing peer validation score ────────────────────────────────
    const existingScore = ratee.peerValidationScore ?? null;
    // Running average: weight new score equally if first, blend if existing
    const newPeerScore = existingScore !== null
      ? (existingScore + peerAverage) / 2
      : peerAverage;

    // ── Check discrepancy against self-assessed soft skills ───────────────
    const selfSkills = ratee.profile?.softSkills ?? {};
    const selfAvg =
      ((selfSkills.leadership ?? 0) +
        (selfSkills.communication ?? 0) +
        (selfSkills.problemSolving ?? 0) +
        (selfSkills.teamwork ?? 0)) /
      4;

    const discrepancyRatio = selfAvg > 0
      ? Math.abs(selfAvg - peerAverage) / selfAvg
      : 0;

    const INFLATION_THRESHOLD = 0.30; // 30% discrepancy
    const inflationFlag = discrepancyRatio > INFLATION_THRESHOLD && peerAverage < selfAvg;

    // ── Adjust vector if inflation detected ───────────────────────────────
    let adjustedProfile = { ...ratee.profile };
    let vectorAdjusted = false;

    if (inflationFlag) {
      // Scale soft skills down toward the peer-validated score
      const adjustmentFactor = peerAverage / selfAvg;
      adjustedProfile = {
        ...adjustedProfile,
        softSkills: {
          leadership: Math.round(Math.min(10, (selfSkills.leadership ?? 0) * adjustmentFactor * 10) / 10),
          communication: Math.round(Math.min(10, (selfSkills.communication ?? 0) * adjustmentFactor * 10) / 10),
          problemSolving: Math.round(Math.min(10, (selfSkills.problemSolving ?? 0) * adjustmentFactor * 10) / 10),
          teamwork: Math.round(Math.min(10, (selfSkills.teamwork ?? 0) * adjustmentFactor * 10) / 10),
        },
      };
      vectorAdjusted = true;
    }

    // Rebuild vector from (possibly adjusted) profile
    const newVector = buildStudentVector(adjustedProfile);

    // ── Save updated student ───────────────────────────────────────────────
    const updates = {
      peerValidationScore: Math.round(newPeerScore * 100) / 100,
      inflationFlag,
      profile: adjustedProfile,
      vector: newVector,
      lastPeerValidatedAt: new Date().toISOString(),
      lastPeerRaterId: raterId,
    };

    const updatedStudent = await updateRecord('students', rateeId, updates);

    return NextResponse.json({
      success: true,
      data: {
        student: updatedStudent,
        peerScore: newPeerScore,
        selfAverage: selfAvg,
        peerAverage,
        discrepancyPercent: Math.round(discrepancyRatio * 100),
        inflationFlag,
        vectorAdjusted,
        message: inflationFlag
          ? `Inflation detected (${Math.round(discrepancyRatio * 100)}% discrepancy). Soft skill scores adjusted and vector recalculated.`
          : `Peer validation recorded. No significant discrepancy detected (${Math.round(discrepancyRatio * 100)}% difference).`,
      },
      error: null,
    });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
