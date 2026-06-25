/**
 * /app/api/meetings/analyze/route.js
 * POST /api/meetings/analyze
 *
 * Analyze a meeting transcript using AI (Gemini).
 * Returns per-member leadership/communication scores, flagged issues,
 * and participation summary. Also updates soft skill scores in student profiles.
 *
 * Body: {
 *   teamId: string,
 *   transcript: string,
 *   audioFilename?: string
 * }
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { readDB, insertRecord, updateRecord, findById } from '@/lib/db';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || '');

export async function POST(request) {
  try {
    const body = await request.json();
    const { teamId, transcript, audioFilename } = body;

    if (!teamId || !transcript) {
      return NextResponse.json(
        { success: false, data: null, error: 'teamId and transcript are required' },
        { status: 400 }
      );
    }

    // ── Get team and member names ─────────────────────────────────────────
    const team = await findById('teams', teamId);
    if (!team) {
      return NextResponse.json(
        { success: false, data: null, error: `Team "${teamId}" not found` },
        { status: 404 }
      );
    }

    const allStudents = await readDB('students');
    const members = allStudents.filter((s) => team.memberIds.includes(s.id));
    const memberNames = members.map((m) => m.name);

    // ── Send transcript to Gemini ─────────────────────────────────────────
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: { responseMimeType: 'application/json' },
    });

const systemInstruction = `You are an academic soft-skill evaluator analyzing student team meeting transcripts for a university capstone project system. 
Be fair, constructive, and objective. Focus on participation patterns and communication quality.
The transcript provided will likely lack speaker attribution (diarization) and may appear as a single block of text because multiple audio streams were mixed into one file.
You must do your absolute best to deduce turn-taking and attribute statements to the team members based on context, speech patterns, or names mentioned. 
Always respond with valid JSON only.`;

    const prompt = `Analyze this meeting transcript for a capstone project team.

Team Members: ${memberNames.join(', ')}

Transcript:
"""
${transcript.slice(0, 25000)}
"""

Based on the transcript content, respond in this exact JSON format:
{
  "leadershipScores": { "memberName": scoreFrom0to10 },
  "communicationScores": { "memberName": scoreFrom0to10 },
  "participationBalance": "balanced" or "unbalanced",
  "dominantSpeaker": "name or null",
  "silentMembers": ["names of members who spoke very little or not at all"],
  "flaggedIssues": ["list of concerns such as conflict, disengagement, or unclear decisions"],
  "participationSummary": "two sentence summary of overall meeting participation and dynamics"
}

Important: Only include the provided team member names as keys. If a member does not appear in the transcript, give them a score of 0.`;

    let aiAnalysis;

    try {
      const result = await model.generateContent([
        { text: systemInstruction },
        { text: prompt },
      ]);

      const responseText = result.response.text();

      try {
        aiAnalysis = JSON.parse(responseText);
      } catch {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          aiAnalysis = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('AI returned invalid JSON');
        }
      }
    } catch (aiErr) {
      console.error('Gemini analyze error, falling back to Groq:', aiErr.message);
      try {
        // Fallback to Groq
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'llama3-8b-8192',
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: prompt }
            ],
            response_format: { type: 'json_object' }
          })
        });
        
        if (!groqRes.ok) throw new Error('Groq failed');
        const groqData = await groqRes.json();
        const responseText = groqData.choices[0].message.content;
        
        try {
          aiAnalysis = JSON.parse(responseText);
        } catch {
          const jsonMatch = responseText.match(/\{[\s\S]*\}/);
          if (jsonMatch) aiAnalysis = JSON.parse(jsonMatch[0]);
          else throw new Error('Groq returned invalid JSON');
        }
      } catch (fallbackErr) {
        console.error('Groq fallback error:', fallbackErr.message);
        aiAnalysis = {
          leadershipScores: Object.fromEntries(memberNames.map((n) => [n, 0])),
          communicationScores: Object.fromEntries(memberNames.map((n) => [n, 0])),
          participationBalance: 'unbalanced',
          dominantSpeaker: null,
          silentMembers: memberNames,
          flaggedIssues: ['AI analysis unavailable — context limit exceeded or API error.'],
          participationSummary: 'AI analysis could not be completed automatically due to API limitations. Admin should review the raw transcript manually using the Copy Prompt feature.',
        };
      }
    }

    // ── Sanitise AI response ──────────────────────────────────────────────
    const sanitised = {
      leadershipScores: aiAnalysis.leadershipScores ?? {},
      communicationScores: aiAnalysis.communicationScores ?? {},
      participationBalance: ['balanced', 'unbalanced'].includes(aiAnalysis.participationBalance)
        ? aiAnalysis.participationBalance
        : 'balanced',
      dominantSpeaker: aiAnalysis.dominantSpeaker ?? null,
      silentMembers: Array.isArray(aiAnalysis.silentMembers) ? aiAnalysis.silentMembers : [],
      flaggedIssues: Array.isArray(aiAnalysis.flaggedIssues) ? aiAnalysis.flaggedIssues : [],
      participationSummary: String(aiAnalysis.participationSummary ?? ''),
    };

    // ── Save meeting record ───────────────────────────────────────────────
    const meeting = {
      id: crypto.randomUUID(),
      teamId,
      audioFilename: audioFilename ?? 'manual-transcript',
      transcript,
      aiAnalysis: sanitised,
      analyzedAt: new Date().toISOString(),
    };

    await insertRecord('meetings', meeting);

    // ── Update soft skill scores in student profiles ───────────────────────
    // Map member names back to IDs and update their soft skill scores
    const updatePromises = members.map(async (member) => {
      const leadershipScore = sanitised.leadershipScores[member.name];
      const communicationScore = sanitised.communicationScores[member.name];

      if (leadershipScore === undefined && communicationScore === undefined) return;

      const currentProfile = member.profile ?? {};
      const currentSoftSkills = currentProfile.softSkills ?? {};

      // Blend AI score with existing: weighted average (70% existing, 30% new)
      const updatedSoftSkills = {
        ...currentSoftSkills,
        leadership: leadershipScore !== undefined
          ? Math.round(((currentSoftSkills.leadership ?? 5) * 0.7 + leadershipScore * 0.3) * 10) / 10
          : currentSoftSkills.leadership,
        communication: communicationScore !== undefined
          ? Math.round(((currentSoftSkills.communication ?? 5) * 0.7 + communicationScore * 0.3) * 10) / 10
          : currentSoftSkills.communication,
      };

      await updateRecord('students', member.id, {
        profile: { ...currentProfile, softSkills: updatedSoftSkills },
      });
    });

    await Promise.all(updatePromises);

    return NextResponse.json({
      success: true,
      data: {
        meeting,
        aiAnalysis: sanitised,
        membersUpdated: members.length,
        flagCount: sanitised.flaggedIssues.length,
      },
      error: null,
    });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
