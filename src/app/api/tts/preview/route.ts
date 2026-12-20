import { NextRequest, NextResponse } from 'next/server';
import { synthesizeVoicePreview } from '@/lib/pipeline/tts';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { voiceId?: string; text?: string };
    const result = await synthesizeVoicePreview(body.voiceId || 'vi_hoaimy', body.text);
    if (!result) {
      return NextResponse.json(
        { error: 'Không thể kết nối Edge-TTS (kiểm tra kết nối mạng)' },
        { status: 503 },
      );
    }
    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        'Content-Type': result.contentType,
        'X-TTS-Provider': result.provider,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi nghe thử giọng';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
