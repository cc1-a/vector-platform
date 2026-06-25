import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const ACTIVE_MEETINGS_FILE = path.join(process.cwd(), 'data', 'activeMeetings.json');

async function getActiveMeetings() {
  try {
    const data = await fs.readFile(ACTIVE_MEETINGS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

async function saveActiveMeetings(meetings) {
  await fs.writeFile(ACTIVE_MEETINGS_FILE, JSON.stringify(meetings, null, 2));
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get('teamId');
  
  let meetings = await getActiveMeetings();
  if (teamId) {
    meetings = meetings.filter(m => m.teamId === teamId);
  }
  
  return NextResponse.json({ success: true, meetings });
}

export async function POST(request) {
  const data = await request.json();
  let meetings = await getActiveMeetings();
  
  // Remove existing meeting for team if any
  meetings = meetings.filter(m => m.teamId !== data.teamId);
  
  meetings.push({
    id: crypto.randomUUID(),
    teamId: data.teamId,
    name: data.name,
    startedAt: new Date().toISOString()
  });
  
  await saveActiveMeetings(meetings);
  return NextResponse.json({ success: true });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get('teamId');
  
  if (teamId) {
    let meetings = await getActiveMeetings();
    meetings = meetings.filter(m => m.teamId !== teamId);
    await saveActiveMeetings(meetings);
  }
  
  return NextResponse.json({ success: true });
}
