import { NextRequest, NextResponse } from 'next/server';
import { getWorkspaceConfig, saveWorkspaceConfig } from '@/lib/db';
import type { WorkspaceConfig } from '@/lib/types';

export async function GET() {
  const config = getWorkspaceConfig();
  return NextResponse.json({
    config,
    envKeys: {
      hasGemini: Boolean(process.env.GEMINI_API_KEY || config.apiKeys.geminiApiKey),
      hasOpenAI: Boolean(process.env.OPENAI_API_KEY || config.apiKeys.openaiApiKey),
      hasElevenLabs: Boolean(process.env.ELEVENLABS_API_KEY || config.apiKeys.elevenLabsApiKey),
    },
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const patch = (await req.json()) as Partial<WorkspaceConfig>;
    const updated = saveWorkspaceConfig(patch);
    return NextResponse.json({ config: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Không thể lưu cấu hình';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
