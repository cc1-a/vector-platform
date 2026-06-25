import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Convert uploaded file to a temporary file for Groq API
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    const tempDir = os.tmpdir();
    // Keep original extension if possible
    const ext = path.extname(file.name || '') || '.mp3';
    const tempFilePath = path.join(tempDir, `audio-${Date.now()}${ext}`);
    await fs.writeFile(tempFilePath, buffer);

    // Call Groq Whisper API
    const fsReadStream = require('fs').createReadStream(tempFilePath);
    
    const transcription = await groq.audio.transcriptions.create({
      file: fsReadStream,
      model: 'whisper-large-v3',
      response_format: 'json',
      language: 'en',
      temperature: 0,
      prompt: 'This is a university capstone project meeting in English.'
    });

    // Clean up temp file
    await fs.unlink(tempFilePath);

    return NextResponse.json({ success: true, text: transcription.text });
  } catch (error) {
    console.error("Transcription error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
