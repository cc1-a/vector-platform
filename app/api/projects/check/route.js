/**
 * /app/api/projects/check/route.js
 * POST /api/projects/check
 *
 * Run duplicate detection before a team claims/submits a project idea.
 * Body: { title: string, description: string }
 * Returns: { isDuplicate, similarProjects, highestSimilarity, clearToClaim }
 */

import { readDB } from '@/lib/db';
import { checkDuplicate, getDuplicateThreshold } from '@/lib/duplicateDetector';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { title, description } = body;

    if (!title || !description) {
      return NextResponse.json(
        { success: false, data: null, error: 'title and description are required' },
        { status: 400 }
      );
    }

    const existingProjects = await readDB('projects');

    const result = checkDuplicate({ title, description }, existingProjects);

    return NextResponse.json({
      success: true,
      data: {
        isDuplicate: result.isDuplicate,
        clearToClaim: !result.isDuplicate,
        highestSimilarity: result.highestSimilarity,
        threshold: getDuplicateThreshold(),
        similarProjects: result.similarProjects.map((p) => ({
          id: p.id,
          title: p.title,
          similarity: Math.round(p.similarity * 100) / 100,
          similarityPercent: Math.round(p.similarity * 100),
        })),
        message: result.isDuplicate
          ? `Similar project(s) already exist. Highest match: ${Math.round(result.highestSimilarity * 100)}% with "${result.similarProjects[0]?.title}".`
          : 'Project idea is unique. You may proceed.',
      },
      error: null,
    });
  } catch (err) {
    return NextResponse.json({ success: false, data: null, error: err.message }, { status: 500 });
  }
}
