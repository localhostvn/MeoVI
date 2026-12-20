import fs from 'node:fs';
import { NextRequest, NextResponse } from 'next/server';
import { ensureAudioAsset } from '@/lib/audio/synth';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ category: string; id: string }> },
) {
  const { category, id } = await context.params;
  if (category !== 'bgm' && category !== 'sfx') {
    return NextResponse.json({ error: 'Invalid category' }, { status: 400 });
  }
  const cleanId = id.replace(/\.wav$/i, '');
  const filePath = ensureAudioAsset(category, cleanId);
  if (!filePath || !fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'Audio asset not found' }, { status: 404 });
  }
  const buf = fs.readFileSync(filePath);
  return new NextResponse(buf, {
    status: 200,
    headers: {
      'Content-Type': 'audio/wav',
      'Content-Length': String(buf.length),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
