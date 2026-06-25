/**
 * /app/api/ai/evaluate/route.js
 * POST /api/ai/evaluate
 *
 * Uses Google Generative AI (Gemini) to evaluate a proposed team's
 * balance, skill coverage, and schedule compatibility.
 *
 * Body: { team: Object, facultyRules: Object }
 * Returns: { balanced, score, skillGaps, scheduleRisk, recommendation, reason }
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || '');

export async function POST(request) {
  try {
    const body = await request.json();
    const { team, facultyRules } = body;

    if (!team) {
      return NextResponse.json(
        { success: false, data: null, error: 'team object is required' },
        { status: 400 }
      );
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: { responseMimeType: 'application/json' },
    });

    const systemInstruction = `You are an academic team formation evaluator for a university capstone project system. 
You will receive a proposed student team with their skills, roles, and availability. 
Evaluate whether this team is balanced and flag any critical issues.
Always respond with valid JSON only — no markdown, no explanation outside the JSON.`;

    const prompt = `Evaluate this capstone project team:

Team: ${JSON.stringify(team, null, 2)}

Faculty Requirements: ${JSON.stringify(facultyRules, null, 2)}

Respond in this exact JSON format:
{
  "balanced": boolean,
  "score": number between 0 and 100,
  "skillGaps": ["array of missing critical role names, empty if none"],
  "scheduleRisk": "low" or "medium" or "high",
  "recommendation": "approve" or "flag" or "reject",
  "reason": "one sentence explanation of the evaluation"
}`;

    const result = await model.generateContent([
      { text: systemInstruction },
      { text: prompt },
    ]);

    const responseText = result.response.text();

    let evaluation;
    try {
      evaluation = JSON.parse(responseText);
    } catch {
      // Try to extract JSON from the response text
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        evaluation = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('AI returned invalid JSON: ' + responseText.slice(0, 200));
      }
    }

    // Validate and sanitise the response
    const sanitised = {
      balanced: Boolean(evaluation.balanced),
      score: Math.min(100, Math.max(0, Number(evaluation.score) || 50)),
      skillGaps: Array.isArray(evaluation.skillGaps) ? evaluation.skillGaps : [],
      scheduleRisk: ['low', 'medium', 'high'].includes(evaluation.scheduleRisk)
        ? evaluation.scheduleRisk
        : 'medium',
      recommendation: ['approve', 'flag', 'reject'].includes(evaluation.recommendation)
        ? evaluation.recommendation
        : 'flag',
      reason: String(evaluation.reason || 'AI evaluation completed.'),
      evaluatedAt: new Date().toISOString(),
      teamId: team.id,
    };

    return NextResponse.json({ success: true, data: sanitised, error: null });
  } catch (err) {
    console.error('AI evaluate error:', err.message);

    // Return a fallback evaluation so team formation doesn't fail
    return NextResponse.json({
      success: false,
      data: {
        balanced: true,
        score: 70,
        skillGaps: [],
        scheduleRisk: 'medium',
        recommendation: 'flag',
        reason: 'AI evaluation unavailable — manual review recommended.',
        evaluatedAt: new Date().toISOString(),
        teamId: team?.id,
        aiError: err.message,
      },
      error: err.message,
    });
  }
}
