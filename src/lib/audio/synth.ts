import fs from 'node:fs';
import path from 'node:path';
import { getStorageDir } from '../db';

const SAMPLE_RATE = 44100;

function encodeStereoWav(left: Float32Array, right: Float32Array): Buffer {
  const numSamples = left.length;
  const numChannels = 2;
  const bitsPerSample = 16;
  const byteRate = (SAMPLE_RATE * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = numSamples * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-0.95, Math.min(0.95, left[i]));
    const r = Math.max(-0.95, Math.min(0.95, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  return buffer;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface BgmRecipe {
  bpm: number;
  chords: number[][]; // 4 bars of MIDI notes
  arpPattern: number[];
  kickSteps: number[]; // 16th-note steps in a bar
  hatSteps: number[];
  padGain: number;
  pluckGain: number;
  bassGain: number;
}

const BGM_RECIPES: Record<string, BgmRecipe> = {
  news_pulse: {
    bpm: 120,
    chords: [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [55, 59, 62, 67], // G6
      [52, 55, 59, 64], // Em7
    ],
    arpPattern: [0, 2, 1, 3, 0, 2, 3, 1],
    kickSteps: [0, 4, 8, 12],
    hatSteps: [2, 6, 10, 14],
    padGain: 0.14,
    pluckGain: 0.12,
    bassGain: 0.18,
  },
  tech_minimal: {
    bpm: 112,
    chords: [
      [50, 53, 57, 60], // Dm7
      [58, 62, 65, 69], // Bbmaj7
      [53, 57, 60, 64], // Fmaj7
      [55, 58, 62, 65], // Gm7
    ],
    arpPattern: [0, 1, 2, 3, 2, 1, 3, 0],
    kickSteps: [0, 6, 8, 14],
    hatSteps: [2, 4, 10, 12],
    padGain: 0.15,
    pluckGain: 0.14,
    bassGain: 0.17,
  },
  finance_focus: {
    bpm: 104,
    chords: [
      [48, 52, 55, 59], // Cmaj7
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [55, 59, 62, 65], // G7
    ],
    arpPattern: [0, 2, 3, 2, 1, 2, 3, 1],
    kickSteps: [0, 8],
    hatSteps: [4, 12],
    padGain: 0.16,
    pluckGain: 0.11,
    bassGain: 0.15,
  },
  showbiz_upbeat: {
    bpm: 124,
    chords: [
      [52, 56, 59, 64], // E
      [59, 63, 66, 71], // B
      [56, 59, 63, 68], // G#m
      [57, 61, 64, 69], // A
    ],
    arpPattern: [0, 3, 1, 2, 0, 3, 2, 1],
    kickSteps: [0, 4, 8, 12],
    hatSteps: [2, 6, 10, 14, 15],
    padGain: 0.12,
    pluckGain: 0.15,
    bassGain: 0.2,
  },
  story_warm: {
    bpm: 92,
    chords: [
      [53, 57, 60, 65], // F
      [48, 52, 55, 60], // C
      [50, 53, 57, 62], // Dm
      [58, 62, 65, 70], // Bb
    ],
    arpPattern: [0, 1, 2, 1, 3, 2, 1, 0],
    kickSteps: [0, 10],
    hatSteps: [4, 12],
    padGain: 0.18,
    pluckGain: 0.1,
    bassGain: 0.14,
  },
};

function renderBgmTrack(id: string): Buffer {
  const recipe = BGM_RECIPES[id] || BGM_RECIPES.news_pulse;
  const beatsPerBar = 4;
  const bars = 4;
  const beatSec = 60 / recipe.bpm;
  const barSec = beatSec * beatsPerBar;
  const totalSec = barSec * bars;
  const totalSamples = Math.floor(totalSec * SAMPLE_RATE);

  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // Deterministic pseudo-random for crisp subtle hi-hats
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.min(bars - 1, Math.floor(t / barSec));
    const tInBar = t - barIdx * barSec;
    const chord = recipe.chords[barIdx];

    // Smooth crossfade envelope per bar so loop is seamless
    const barFade =
      Math.min(1, tInBar / 0.08) * Math.min(1, (barSec - tInBar) / 0.08);

    // 1. Warm stereo electric-piano pad (fundamental + gentle 2nd harmonic)
    let padL = 0;
    let padR = 0;
    for (let n = 0; n < chord.length; n++) {
      const f = midiToFreq(chord[n]);
      const sig =
        Math.sin(2 * Math.PI * f * t) * 0.72 +
        Math.sin(2 * Math.PI * f * 2 * t) * 0.22 +
        Math.sin(2 * Math.PI * f * 3 * t) * 0.06;
      const pan = n % 2 === 0 ? 0.65 : 0.35;
      padL += sig * pan;
      padR += sig * (1 - pan);
    }
    padL = (padL / chord.length) * recipe.padGain * barFade;
    padR = (padR / chord.length) * recipe.padGain * barFade;

    // 2. Soft sub-bass pulse on root note (octave down)
    const bassFreq = midiToFreq(chord[0] - 12);
    const halfBeat = beatSec / 2;
    const tHalf = tInBar % halfBeat;
    const bassEnv = Math.exp(-tHalf * 5.5) * Math.min(1, tHalf / 0.008);
    const bass =
      (Math.sin(2 * Math.PI * bassFreq * t) * 0.85 +
        Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.15) *
      bassEnv *
      recipe.bassGain;

    // 3. Rhythmic broadcast synth pluck (8th notes)
    const eighthIdx = Math.floor(tInBar / halfBeat) % recipe.arpPattern.length;
    const tEighth = tInBar % halfBeat;
    const arpNote = chord[recipe.arpPattern[eighthIdx] % chord.length] + 12;
    const pluckFreq = midiToFreq(arpNote);
    const pluckEnv = Math.exp(-tEighth * 11) * Math.min(1, tEighth / 0.005);
    const pluck =
      (Math.sin(2 * Math.PI * pluckFreq * t) * 0.75 +
        Math.sin(2 * Math.PI * pluckFreq * 2 * t) * 0.25) *
      pluckEnv *
      recipe.pluckGain;
    const pluckPan = eighthIdx % 2 === 0 ? 0.35 : 0.65;

    // 4. Soft studio kick & muted tick hat on 16th grid
    const sixteenth = beatSec / 4;
    const stepIdx = Math.floor(tInBar / sixteenth) % 16;
    const tStep = tInBar % sixteenth;

    let kick = 0;
    if (recipe.kickSteps.includes(stepIdx) && tStep < 0.12) {
      const kFreq = 48 + 85 * Math.exp(-tStep * 36);
      kick = Math.sin(2 * Math.PI * kFreq * tStep) * Math.exp(-tStep * 24) * 0.22;
    }

    let hat = 0;
    if (recipe.hatSteps.includes(stepIdx) && tStep < 0.045) {
      hat = (rand() * 2 - 1) * Math.exp(-tStep * 75) * 0.045;
    }

    // Gentle loop boundary fade (15ms)
    const edgeFade =
      Math.min(1, i / (SAMPLE_RATE * 0.015)) *
      Math.min(1, (totalSamples - 1 - i) / (SAMPLE_RATE * 0.015));

    left[i] = (padL + bass + pluck * pluckPan + kick + hat * 0.8) * edgeFade;
    right[i] = (padR + bass + pluck * (1 - pluckPan) + kick + hat * 1.1) * edgeFade;
  }

  return encodeStereoWav(left, right);
}

function renderSfx(type: 'whoosh' | 'pop' | 'hit'): Buffer {
  const durSec = type === 'pop' ? 0.22 : type === 'whoosh' ? 0.42 : 0.55;
  const totalSamples = Math.floor(durSec * SAMPLE_RATE);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  if (type === 'pop') {
    for (let i = 0; i < totalSamples; i++) {
      const t = i / SAMPLE_RATE;
      const env = Math.sin(Math.min(1, t / 0.012) * Math.PI * 0.5) * Math.exp(-t * 24);
      const freq = 520 + 440 * Math.exp(-t * 32);
      const s =
        (Math.sin(2 * Math.PI * freq * t) * 0.8 +
          Math.sin(2 * Math.PI * freq * 2.02 * t) * 0.2) *
        env *
        0.55;
      left[i] = s;
      right[i] = s;
    }
  } else if (type === 'hit') {
    for (let i = 0; i < totalSamples; i++) {
      const t = i / SAMPLE_RATE;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * 7.5);
      const subFreq = 46 + 90 * Math.exp(-t * 22);
      const impact = Math.sin(2 * Math.PI * subFreq * t) * 0.72;
      const shimmer = Math.sin(2 * Math.PI * 220 * t) * Math.exp(-t * 18) * 0.18;
      const s = (impact + shimmer) * env * 0.65;
      left[i] = s;
      right[i] = s;
    }
  } else {
    // Filtered pink-like stereo whoosh sweep
    let lpL = 0;
    let lpR = 0;
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return ((seed - 1) / 2147483646) * 2 - 1;
    };
    for (let i = 0; i < totalSamples; i++) {
      const p = i / totalSamples;
      const env = Math.sin(Math.PI * p) * Math.pow(Math.sin(Math.PI * p), 0.4);
      const cutoff = 0.03 + 0.24 * Math.sin(Math.PI * p);
      lpL += cutoff * (rand() - lpL);
      lpR += cutoff * (rand() - lpR);
      const panL = 1 - p * 0.65;
      const panR = 0.35 + p * 0.65;
      left[i] = lpL * env * panL * 0.55;
      right[i] = lpR * env * panR * 0.55;
    }
  }

  return encodeStereoWav(left, right);
}

export function ensureAudioAsset(
  category: 'bgm' | 'sfx',
  id: string,
): string | null {
  const safeId = id.replace(/[^a-z0-9_-]/gi, '');
  if (!safeId || safeId === 'none') return null;

  const dir = path.join(getStorageDir(), 'assets', category);
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `${safeId}.wav`);

  if (!fs.existsSync(filePath)) {
    if (category === 'bgm') {
      const resolvedId = BGM_RECIPES[safeId] ? safeId : 'news_pulse';
      const wav = renderBgmTrack(resolvedId);
      fs.writeFileSync(filePath, wav);
    } else {
      const sfxId =
        safeId === 'pop' || safeId === 'hit' || safeId === 'whoosh'
          ? safeId
          : 'whoosh';
      const wav = renderSfx(sfxId);
      fs.writeFileSync(filePath, wav);
    }
  }
  return filePath;
}
