import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getWorkspaceConfig, listJobs } from '@/lib/db';
import { createJobAndStart } from '@/lib/pipeline/queue';
import type { JobConfig } from '@/lib/types';

const CreateJobSchema = z.object({
  inputMode: z.enum(['url', 'topic', 'text']).default('url'),
  rawInput: z.string().min(2, 'Vui lòng nhập link bài báo, chủ đề hoặc nội dung'),
  lengthTier: z.enum(['s30', 's60', 's90']).default('s30'),
  aspectRatio: z.enum(['9:16', '16:9', '1:1', '3:4']).default('9:16'),
  outputLang: z.enum(['vi', 'en', 'de', 'hi']).default('vi'),
  reviewBeforeRender: z.boolean().default(false),
  themeId: z
    .enum([
      'auto',
      'light_press',
      'dark_tech',
      'warm_paper',
      'dark_electric',
      'light_mint',
      'dark_ocean',
      'dark_ember',
      'dark_emerald',
    ])
    .default('auto'),
  voiceId: z.string().default('auto'),
  bgmId: z.string().default('auto'),
  subtitleStyleId: z
    .enum(['auto', 'karaoke_pop', 'news_box', 'minimal_clean', 'bold_stroke'])
    .default('auto'),
  sfxLevel: z.enum(['off', 'light', 'normal', 'strong']).default('normal'),
  webImageSearch: z.boolean().default(true),
  customBrief: z.string().optional(),
  uploadedImages: z.array(z.string()).default([]),
  enabledTools: z.array(z.string()).optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || undefined;
  const status = searchParams.get('status') || undefined;
  const favorite = searchParams.get('favorite') === 'true';
  const daysParam = searchParams.get('days');
  const days = daysParam ? Number(daysParam) : undefined;

  const jobs = listJobs({ q, status, favorite, days });
  return NextResponse.json({ jobs });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateJobSchema.parse(body);
    const workspace = getWorkspaceConfig();

    const trimmed = parsed.rawInput.trim();
    let inputMode = parsed.inputMode;
    let sourceUrl: string | undefined;

    if (/^https?:\/\/\S+$/i.test(trimmed)) {
      inputMode = 'url';
      sourceUrl = trimmed;
    } else if (inputMode === 'url' && !/^https?:\/\//i.test(trimmed)) {
      inputMode = trimmed.length > 160 ? 'text' : 'topic';
    }

    const config: JobConfig = {
      inputMode,
      sourceUrl,
      rawInput: trimmed,
      lengthTier: parsed.lengthTier,
      aspectRatio: parsed.aspectRatio,
      outputLang: parsed.outputLang,
      reviewBeforeRender: parsed.reviewBeforeRender,
      themeId: parsed.themeId,
      voiceId: parsed.voiceId === 'auto' ? workspace.defaultVoiceId : parsed.voiceId,
      bgmId: parsed.bgmId === 'auto' ? workspace.defaultBgmId : parsed.bgmId,
      subtitleStyleId: parsed.subtitleStyleId,
      sfxLevel: parsed.sfxLevel,
      webImageSearch: parsed.webImageSearch,
      customBrief: parsed.customBrief,
      uploadedImages: parsed.uploadedImages,
      enabledTools: parsed.enabledTools ?? workspace.enabledTools,
    };

    const origin = req.nextUrl.origin;
    const job = createJobAndStart(config, origin);
    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Yêu cầu không hợp lệ';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
