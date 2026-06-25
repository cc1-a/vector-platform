import { NextResponse } from 'next/server';

let globalMeetings = [];

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get('teamId');
  
  let meetings = globalMeetings;
  if (teamId) {
    meetings = meetings.filter(m => m.teamId === teamId);
  }
  
  return NextResponse.json({ success: true, meetings });
}

export async function POST(request) {
  const data = await request.json();
  
  // Remove existing meeting for team if any
  globalMeetings = globalMeetings.filter(m => m.teamId !== data.teamId);
  
  globalMeetings.push({
    id: crypto.randomUUID(),
    teamId: data.teamId,
    name: data.name,
    startedAt: new Date().toISOString()
  });
  
  return NextResponse.json({ success: true });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get('teamId');
  
  if (teamId) {
    globalMeetings = globalMeetings.filter(m => m.teamId !== teamId);
  }
  
  return NextResponse.json({ success: true });
}
