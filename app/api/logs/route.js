import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const LOGS_FILE = path.join(process.cwd(), 'data', 'antiCheatLogs.json');

export async function POST(request) {
  try {
    const logData = await request.json();
    
    let logs = [];
    try {
      const data = await fs.readFile(LOGS_FILE, 'utf-8');
      logs = JSON.parse(data);
    } catch (e) {
      // file might not exist, that's fine
    }

    const newLog = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...logData
    };

    logs.unshift(newLog); // Add to beginning

    // Keep only last 100 logs
    if (logs.length > 100) {
      logs = logs.slice(0, 100);
    }

    await fs.writeFile(LOGS_FILE, JSON.stringify(logs, null, 2));

    return NextResponse.json({ success: true, log: newLog });
  } catch (error) {
    console.error("Failed to write log:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    let logs = [];
    try {
      const data = await fs.readFile(LOGS_FILE, 'utf-8');
      logs = JSON.parse(data);
    } catch (e) {
      // file might not exist
    }
    return NextResponse.json({ success: true, logs });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
