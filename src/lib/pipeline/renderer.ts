import path from 'node:path';
import { getStorageDir } from '../db';
import type { Storyboard } from '../types';

let cachedServeUrl: string | null = null;
let bundlePromise: Promise<string> | null = null;

async function ensureRemotionBundle(): Promise<string> {
  if (cachedServeUrl) return cachedServeUrl;
  if (bundlePromise) return bundlePromise;

  bundlePromise = (async () => {
    const { bundle } = await import('@remotion/bundler');
    const entryPoint = path.join(process.cwd(), 'src', 'remotion', 'index.ts');
    const serveUrl = await bundle({
      entryPoint,
      webpackOverride: (config) => config,
    });
    cachedServeUrl = serveUrl;
    return serveUrl;
  })();

  try {
    return await bundlePromise;
  } catch (err) {
    bundlePromise = null;
    throw err;
  }
}

export async function renderStoryboardToMp4(params: {
  jobId: string;
  storyboard: Storyboard;
  baseUrl?: string;
  onProgress?: (progress01: number) => void;
}): Promise<{ outputPath: string; publicUrl: string }> {
  const { jobId, storyboard, onProgress } = params;
  const baseUrl = params.baseUrl || 'http://127.0.0.1:3000';

  // Resolve relative audio/image URLs so headless browser in Remotion can load them
  const resolvedStoryboard: Storyboard = {
    ...storyboard,
    brandLogoUrl: storyboard.brandLogoUrl?.startsWith('/')
      ? `${baseUrl}${storyboard.brandLogoUrl}`
      : storyboard.brandLogoUrl,
    scenes: storyboard.scenes.map((s) => ({
      ...s,
      audioUrl: s.audioUrl?.startsWith('/') ? `${baseUrl}${s.audioUrl}` : s.audioUrl,
      imageUrl: s.imageUrl?.startsWith('/') ? `${baseUrl}${s.imageUrl}` : s.imageUrl,
    })),
  };

  const serveUrl = await ensureRemotionBundle();
  const { selectComposition, renderMedia } = await import('@remotion/renderer');

  const inputProps = { storyboard: resolvedStoryboard, mediaBaseUrl: baseUrl };
  const composition = await selectComposition({
    serveUrl,
    id: 'NewsVideo',
    inputProps,
  });

  const outPath = path.join(getStorageDir(), 'renders', `${jobId}.mp4`);

  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    outputLocation: outPath,
    inputProps,
    concurrency: 2,
    onProgress: ({ progress }) => {
      onProgress?.(progress);
    },
  });

  return {
    outputPath: outPath,
    publicUrl: `/api/jobs/${jobId}/download`,
  };
}
