'use client';

import React, { useMemo } from 'react';
import { Player } from '@remotion/player';
import { NewsVideoComposition } from '@/remotion/NewsVideoComposition';
import type { Storyboard } from '@/lib/types';

export function RemotionPreview({
  storyboard,
  maxHeight = 560,
}: {
  storyboard: Storyboard;
  maxHeight?: number;
}) {
  const fps = storyboard.fps || 30;
  const durationInFrames = useMemo(() => {
    const sum = storyboard.scenes.reduce(
      (acc, s) => acc + Math.max(15, Math.round(s.durationSec * fps)),
      0,
    );
    return Math.max(30, sum);
  }, [storyboard.scenes, fps]);

  const width = storyboard.width || 720;
  const height = storyboard.height || 1280;
  const ratio = width / height;

  return (
    <div
      className="relative mx-auto overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl shadow-black/60"
      style={{
        height: ratio < 1 ? maxHeight : undefined,
        width: ratio < 1 ? Math.round(maxHeight * ratio) : '100%',
        maxWidth: ratio >= 1 ? 640 : '100%',
        aspectRatio: `${width} / ${height}`,
      }}
    >
      <Player
        component={NewsVideoComposition}
        inputProps={{ storyboard }}
        durationInFrames={durationInFrames}
        fps={fps}
        compositionWidth={width}
        compositionHeight={height}
        controls
        loop
        style={{
          width: '100%',
          height: '100%',
        }}
      />
    </div>
  );
}
