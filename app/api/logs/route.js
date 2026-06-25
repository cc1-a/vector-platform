import { NextResponse } from 'next/server';
import { readDB, insertRecord, updateRecord, findWhere } from '@/lib/db';
import crypto from 'crypto';

export async function POST(request) {
  try {
    const logData = await request.json();
    const newLog = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...logData
    };

    // Store logs in the 'meetings' table under a special "logs-only" record per team, 
    // OR append to the latest meeting if it exists.
    
    // We need teamId. We can get it from the studentId.
    let teamId = 'unknown';
    const students = await readDB('students');
    const student = students.find(s => s.name === logData.studentId || s.id === logData.studentId);
    if (student && student.teamId) {
      teamId = student.teamId;
    }

    const meetings = await findWhere('meetings', m => m.teamId === teamId);
    let targetMeeting = meetings.sort((a, b) => new Date(b.analyzedAt) - new Date(a.analyzedAt))[0];

    if (!targetMeeting) {
      // Create a dummy meeting just to hold logs if no meeting exists
      targetMeeting = {
        id: crypto.randomUUID(),
        teamId,
        audioFilename: 'system-logs',
        transcript: 'System Anti-Cheat Logs',
        aiAnalysis: { workingEnvLogs: [] },
        analyzedAt: new Date().toISOString(),
      };
      await insertRecord('meetings', targetMeeting);
    }

    // Append log
    const aiAnalysis = targetMeeting.aiAnalysis || {};
    const workingEnvLogs = aiAnalysis.workingEnvLogs || [];
    workingEnvLogs.unshift(newLog);
    
    if (workingEnvLogs.length > 100) {
      workingEnvLogs.length = 100;
    }

    aiAnalysis.workingEnvLogs = workingEnvLogs;
    await updateRecord('meetings', targetMeeting.id, { aiAnalysis });

    return NextResponse.json({ success: true, log: newLog });
  } catch (error) {
    console.error("Failed to write log:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');

    const meetings = await readDB('meetings');
    let logs = [];

    if (teamId) {
      const teamMeetings = meetings.filter(m => m.teamId === teamId);
      teamMeetings.forEach(m => {
        if (m.aiAnalysis?.workingEnvLogs) {
          logs = logs.concat(m.aiAnalysis.workingEnvLogs);
        }
      });
    } else {
      meetings.forEach(m => {
        if (m.aiAnalysis?.workingEnvLogs) {
          logs = logs.concat(m.aiAnalysis.workingEnvLogs);
        }
      });
    }

    // Sort logs by timestamp descending
    logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return NextResponse.json({ success: true, logs });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
