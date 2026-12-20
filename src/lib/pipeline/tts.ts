import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { VOICE_CATALOG } from '../catalog';
import { getStorageDir } from '../db';
import type { SceneSpec, Storyboard, WordTiming, WorkspaceConfig } from '../types';

const execFileAsync = promisify(execFile);

let cachedMacViVoice: string | null | undefined = undefined;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function detectMacVietnameseVoice(): Promise<string | null> {
  if (cachedMacViVoice !== undefined) return cachedMacViVoice;
  if (process.platform !== 'darwin') {
    cachedMacViVoice = null;
    return null;
  }
  try {
    const { stdout } = await execFileAsync('say', ['-v', '?'], { timeout: 3000 });
    const viLine = stdout.split('\n').find((line) => /\bvi_VN\b/i.test(line));
    if (viLine) {
      const voiceName = viLine.trim().split(/\s{2,}/)[0]?.trim();
      cachedMacViVoice = voiceName || null;
      return cachedMacViVoice;
    }
  } catch {
    // ignore
  }
  cachedMacViVoice = null;
  return null;
}

function rebuildEstimatedWordTimings(narration: string, durationSec: number): WordTiming[] {
  const words = narration
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length === 0) return [];
  // Weight words by character length + punctuation pauses for very natural subtitle pacing
  const weights = words.map((w) => {
    const base = Math.max(2, w.replace(/[.,!?;:]/g, '').length);
    const pause = /[.!?]$/.test(w) ? 3.5 : /[,;:]$/.test(w) ? 1.8 : 0;
    return base + pause;
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let cursor = 0.08;
  const usable = Math.max(0.5, durationSec - 0.22);
  return words.map((word, idx) => {
    const share = (weights[idx] / totalWeight) * usable;
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number((cursor + share).toFixed(3));
    cursor += share;
    return { word, startSec, endSec };
  });
}

interface EdgeTtsResult {
  buffer: Buffer;
  durationSec: number;
  voiceUsed: string;
}

async function runSingleEdgeSynthesis(
  text: string,
  voiceShortName: string,
  rate: string,
  pitch: string,
): Promise<EdgeTtsResult | null> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 8000,
    synthesisTimeoutMs: 18000,
  });
  try {
    // IMPORTANT: Do NOT set wordBoundaryEnabled for vi-VN voices; Microsoft Edge closes the socket!
    await tts.setMetadata(
      voiceShortName,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
    );
    const safeInput = escapeXml(text.trim());
    const { audioStream } = tts.toStream(safeInput, {
      rate,
      volume: '+0%',
      pitch,
    });

    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      audioStream.on('data', (chunk: Buffer) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on('end', resolve);
      audioStream.on('error', reject);
    });

    const buffer = Buffer.concat(chunks);
    if (buffer.length < 400) return null;

    // 48 kbps CBR MP3 = 6000 bytes/sec
    const durationSec = Number(Math.max(1.8, buffer.length / 6000).toFixed(2));
    return { buffer, durationSec, voiceUsed: voiceShortName };
  } catch {
    return null;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore
    }
  }
}

export async function synthesizeWithEdgeTts(
  text: string,
  voiceShortName: string,
  rate = '+8%',
): Promise<EdgeTtsResult | null> {
  // Attempt 1 with requested voice
  const first = await runSingleEdgeSynthesis(text, voiceShortName, rate, '+0Hz');
  if (first) return first;

  // Attempt 2 quick retry (Microsoft Edge occasionally closes first socket)
  const retry = await runSingleEdgeSynthesis(text, voiceShortName, '+0%', '+0Hz');
  if (retry) return retry;

  // Attempt 3: if NamMinh failed transiently, fall back to HoaiMy with slightly deeper pitch
  if (voiceShortName === 'vi-VN-NamMinhNeural') {
    const fallbackMale = await runSingleEdgeSynthesis(
      text,
      'vi-VN-HoaiMyNeural',
      '+4%',
      '-14Hz',
    );
    if (fallbackMale) return fallbackMale;
  }
  return null;
}

/**
 * Splits long text into <=180 char chunks for Google Translate TTS fallback.
 */
function chunkForGoogleTts(text: string, maxLen = 175): string[] {
  const words = text.trim().split(/\s+/);
  const chunks: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

async function synthesizeWithGoogleTts(
  text: string,
  lang: string,
): Promise<{ buffer: Buffer; durationSec: number } | null> {
  const tl = lang.startsWith('en') ? 'en' : lang.startsWith('de') ? 'de' : lang.startsWith('hi') ? 'hi' : 'vi';
  const parts = chunkForGoogleTts(text);
  const buffers: Buffer[] = [];

  try {
    for (const part of parts) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(part)}&tl=${tl}&client=tw-ob`;
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        },
      });
      if (!res.ok) return null;
      buffers.push(Buffer.from(await res.arrayBuffer()));
    }
    const buffer = Buffer.concat(buffers);
    if (buffer.length < 400) return null;
    // Google TTS is ~32kbps MP3 (~4000 bytes/sec)
    const durationSec = Number(Math.max(2.0, buffer.length / 4000).toFixed(2));
    return { buffer, durationSec };
  } catch {
    return null;
  }
}

async function generateElevenLabsScene(
  text: string,
  voiceId: string,
  apiKey: string,
  outPath: string,
): Promise<boolean> {
  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      },
    );
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(outPath, buf);
    return true;
  } catch {
    return false;
  }
}

async function generateOpenAiScene(
  text: string,
  apiKey: string,
  outPath: string,
): Promise<boolean> {
  try {
    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini-tts',
        voice: 'alloy',
        input: text,
        response_format: 'mp3',
      }),
    });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(outPath, buf);
    return true;
  } catch {
    return false;
  }
}

async function generateMacSayWav(
  text: string,
  macVoice: string,
  outWavPath: string,
): Promise<number | null> {
  try {
    await execFileAsync(
      'say',
      ['-v', macVoice, '-r', '195', '--data-format=LEI16@22050', '-o', outWavPath, text],
      { timeout: 15000 },
    );
    const stat = fs.statSync(outWavPath);
    const estDuration = Math.max(2.0, (stat.size - 44) / 44100);
    return Number(estDuration.toFixed(2));
  } catch {
    return null;
  }
}

function resolveEdgeVoiceShortName(voiceId: string): string {
  const item = VOICE_CATALOG.find((v) => v.id === voiceId);
  if (item && item.provider === 'edge') return item.providerVoiceId;
  if (voiceId.startsWith('en_')) return 'en-US-AriaNeural';
  if (voiceId.includes('nam') || voiceId.includes('quanghuy')) return 'vi-VN-NamMinhNeural';
  return 'vi-VN-HoaiMyNeural';
}

export async function synthesizeVoicePreview(
  voiceId: string,
  sampleText?: string,
): Promise<{ buffer: Buffer; contentType: string; provider: string } | null> {
  const shortName = resolveEdgeVoiceShortName(voiceId);
  const isEn = shortName.startsWith('en-');
  const text =
    sampleText?.trim() ||
    (isEn
      ? 'Breaking news update from Ainius Studio. Your automated broadcast video is ready.'
      : 'Xin chào, đây là bản tin nhanh từ Ainius Studio. Giọng đọc tiếng Việt tự nhiên kèm phụ đề khớp từng từ.');

  // 1. Microsoft Edge Neural TTS
  const edge = await synthesizeWithEdgeTts(text, shortName, '+8%');
  if (edge) {
    return {
      buffer: edge.buffer,
      contentType: 'audio/mpeg',
      provider: `Microsoft Edge Neural (${edge.voiceUsed})`,
    };
  }

  // 2. Google TTS fallback
  const gtts = await synthesizeWithGoogleTts(text, isEn ? 'en' : 'vi');
  if (gtts) {
    return {
      buffer: gtts.buffer,
      contentType: 'audio/mpeg',
      provider: 'Google TTS Fallback',
    };
  }

  // 3. Local macOS Linh / Samantha offline fallback
  const macVoice = isEn ? 'Samantha' : await detectMacVietnameseVoice();
  if (macVoice) {
    const tmpFile = path.join(os.tmpdir(), `ainius_preview_${Date.now()}.wav`);
    const dur = await generateMacSayWav(text, macVoice, tmpFile);
    if (dur && fs.existsSync(tmpFile)) {
      const buffer = fs.readFileSync(tmpFile);
      try {
        fs.unlinkSync(tmpFile);
      } catch {
        // ignore
      }
      return {
        buffer,
        contentType: 'audio/wav',
        provider: `macOS Voice (${macVoice})`,
      };
    }
  }

  return null;
}

export async function synthesizeStoryboardAudio(
  jobId: string,
  storyboard: Storyboard,
  workspace: WorkspaceConfig,
): Promise<Storyboard> {
  const audioDir = path.join(getStorageDir(), 'audio', jobId);
  fs.mkdirSync(audioDir, { recursive: true });

  const elevenKey =
    workspace.apiKeys.elevenLabsApiKey || process.env.ELEVENLABS_API_KEY;
  const openaiKey =
    workspace.apiKeys.openaiApiKey || process.env.OPENAI_API_KEY;
  const voiceItem =
    VOICE_CATALOG.find((v) => v.id === storyboard.voiceId) || VOICE_CATALOG[1];
  const edgeVoiceName = resolveEdgeVoiceShortName(storyboard.voiceId);
  const isEn = edgeVoiceName.startsWith('en-');

  let providerLabel = 'Estimated Timing (Offline fallback)';
  let cursor = 0;
  const updatedScenes: SceneSpec[] = [];

  for (const scene of storyboard.scenes) {
    let audioUrl = scene.audioUrl;
    let durationSec = scene.durationSec;

    // 1. ElevenLabs (when configured)
    if (elevenKey && (voiceItem.provider === 'elevenlabs' || storyboard.voiceId === 'auto')) {
      const filename = `${scene.id}.mp3`;
      const outPath = path.join(audioDir, filename);
      const voiceId =
        voiceItem.provider === 'elevenlabs'
          ? voiceItem.providerVoiceId
          : 'EXAVITQu4vr4xnSDxMaL';
      const ok = await generateElevenLabsScene(scene.ttsText, voiceId, elevenKey, outPath);
      if (ok) {
        audioUrl = `/api/media/audio/${jobId}/${filename}`;
        providerLabel = 'ElevenLabs Multilingual v2';
      }
    }

    // 2. OpenAI TTS (when configured)
    if (!audioUrl && openaiKey && voiceItem.provider === 'openai') {
      const filename = `${scene.id}.mp3`;
      const outPath = path.join(audioDir, filename);
      const ok = await generateOpenAiScene(scene.ttsText, openaiKey, outPath);
      if (ok) {
        audioUrl = `/api/media/audio/${jobId}/${filename}`;
        providerLabel = 'OpenAI TTS';
      }
    }

    // 3. Microsoft Edge Neural TTS (FREE Vietnamese Hoài My / Nam Minh!)
    if (!audioUrl) {
      const edge = await synthesizeWithEdgeTts(scene.ttsText, edgeVoiceName, '+8%');
      if (edge) {
        const filename = `${scene.id}.mp3`;
        const outPath = path.join(audioDir, filename);
        fs.writeFileSync(outPath, edge.buffer);
        audioUrl = `/api/media/audio/${jobId}/${filename}`;
        durationSec = Number(Math.max(2.6, edge.durationSec + 0.35).toFixed(2));
        providerLabel = `Edge Neural TTS (${edge.voiceUsed})`;
      }
    }

    // 4. Google TTS fallback
    if (!audioUrl) {
      const gtts = await synthesizeWithGoogleTts(scene.ttsText, isEn ? 'en' : 'vi');
      if (gtts) {
        const filename = `${scene.id}.mp3`;
        const outPath = path.join(audioDir, filename);
        fs.writeFileSync(outPath, gtts.buffer);
        audioUrl = `/api/media/audio/${jobId}/${filename}`;
        durationSec = Number(Math.max(2.6, gtts.durationSec + 0.35).toFixed(2));
        providerLabel = 'Google TTS';
      }
    }

    // 5. Local macOS Linh / Samantha offline fallback
    if (!audioUrl) {
      const macVoice = isEn ? 'Samantha' : await detectMacVietnameseVoice();
      if (macVoice) {
        const filename = `${scene.id}.wav`;
        const outPath = path.join(audioDir, filename);
        const actualDur = await generateMacSayWav(scene.ttsText, macVoice, outPath);
        if (actualDur) {
          audioUrl = `/api/media/audio/${jobId}/${filename}`;
          durationSec = Math.max(2.6, Math.min(actualDur + 0.35, 16));
          providerLabel = `macOS Voice (${macVoice})`;
        }
      }
    }

    const startSec = Number(cursor.toFixed(2));
    const endSec = Number((cursor + durationSec).toFixed(2));
    cursor += durationSec;

    updatedScenes.push({
      ...scene,
      audioUrl,
      durationSec,
      startSec,
      endSec,
      wordTimings: rebuildEstimatedWordTimings(scene.narration, durationSec),
    });
  }

  return {
    ...storyboard,
    voiceProvider: providerLabel,
    totalDurationSec: Number(cursor.toFixed(2)),
    scenes: updatedScenes,
  };
}
