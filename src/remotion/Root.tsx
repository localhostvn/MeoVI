import React from 'react';
import { Composition } from 'remotion';
import type { Storyboard } from '../lib/types';
import { NewsVideoComposition, type NewsVideoProps } from './NewsVideoComposition';

const DEFAULT_STORYBOARD: Storyboard = {
  title: 'Tin tức AI tạo video tự động',
  summary: 'Bản tin mẫu từ Ainius Studio',
  sourceDomain: 'ainius.local',
  themeId: 'dark_tech',
  hookLayout: 'breaking_news',
  subtitleStyle: 'karaoke_pop',
  aspectRatio: '9:16',
  fps: 30,
  width: 720,
  height: 1280,
  totalDurationSec: 10,
  watermarked: true,
  brandName: 'AINIUS STUDIO',
  brandAccent: '#38bdf8',
  footerEdge: 'straight',
  bgmId: 'news_pulse',
  bgmVolume: 0.25,
  sfxLevel: 'normal',
  voiceId: 'vi_hoaimy',
  voiceProvider: 'default',
  aiEngine: 'default',
  scenes: [
    {
      id: 'scene_1',
      type: 'hook',
      label: 'Mở đầu',
      narration: 'Chào mừng đến với Ainius Studio',
      ttsText: 'Chào mừng đến với Ainius Studio',
      durationSec: 10,
      startSec: 0,
      endSec: 10,
      headline: 'Chào mừng đến với Ainius Studio',
      wordTimings: [
        { word: 'Chào', startSec: 0, endSec: 1.5 },
        { word: 'mừng', startSec: 1.5, endSec: 3.0 },
        { word: 'đến', startSec: 3.0, endSec: 4.5 },
        { word: 'với', startSec: 4.5, endSec: 6.0 },
        { word: 'Ainius', startSec: 6.0, endSec: 8.0 },
        { word: 'Studio', startSec: 8.0, endSec: 10.0 },
      ],
    },
  ],
  guardrails: {
    factCheckPassed: true,
    entityCheckPassed: true,
    checkedClaims: [],
    pronunciationApplied: [],
    notes: [],
  },
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="NewsVideo"
      component={NewsVideoComposition as unknown as React.ComponentType<Record<string, unknown>>}
      durationInFrames={300}
      fps={30}
      width={720}
      height={1280}
      defaultProps={{ storyboard: DEFAULT_STORYBOARD } as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const typedProps = props as unknown as NewsVideoProps;
        const sb = typedProps.storyboard || DEFAULT_STORYBOARD;
        const fps = sb.fps || 30;
        const totalFrames = Math.max(
          30,
          sb.scenes.reduce((acc, s) => acc + Math.max(15, Math.round(s.durationSec * fps)), 0),
        );
        return {
          durationInFrames: totalFrames,
          fps,
          width: sb.width || 720,
          height: sb.height || 1280,
        };
      }}
    />
  );
};
