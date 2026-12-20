import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getStorageDir } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ jobId: string; filename: string }> },
) {
  const { jobId, filename } = await context.params;
  const safeJob = path.basename(jobId);
  const safeFile = path.basename(filename);
  const filePath = path.join(getStorageDir(), 'audio', safeJob, safeFile);

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'Audio not found' }, { status: 404 });
  }
  const buf = fs.readFileSync(filePath);
  const contentType = safeFile.endsWith('.mp3') ? 'audio/mpeg' : 'audio/wav';
  return new NextResponse(buf, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(buf.length),
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
