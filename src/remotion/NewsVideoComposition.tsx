import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { VIDEO_THEMES, type ThemePalette } from '../lib/catalog';
import type { FooterEdgeId, SceneSpec, SfxLevel, Storyboard } from '../lib/types';

export interface NewsVideoProps {
  storyboard: Storyboard;
  mediaBaseUrl?: string;
}

const SFX_VOLUME: Record<SfxLevel, number> = {
  off: 0,
  light: 0.22,
  normal: 0.42,
  strong: 0.68,
};

function resolveMediaUrl(url: string, mediaBaseUrl?: string): string {
  if (!url) return url;
  if (url.startsWith('/') && mediaBaseUrl) {
    return `${mediaBaseUrl}${url}`;
  }
  return url;
}

function SceneTransitionWrapper({ children }: { children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 7], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(8, durationInFrames - 6), durationInFrames],
    [1, 0.82],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      {children}
    </AbsoluteFill>
  );
}

function BackgroundLayer({
  imageUrl,
  theme,
  dim = 0.52,
  blur = 0,
  motionVariant = 0,
  mediaBaseUrl,
}: {
  imageUrl?: string;
  theme: ThemePalette;
  dim?: number;
  blur?: number;
  motionVariant?: number;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const dur = Math.max(1, durationInFrames);

  // Alternate Ken Burns directions so consecutive scenes feel alive
  const variant = motionVariant % 4;
  let scale = 1.08;
  let tx = 0;
  let ty = 0;
  if (variant === 0) {
    scale = interpolate(frame, [0, dur], [1.03, 1.15], { extrapolateRight: 'clamp' });
    ty = interpolate(frame, [0, dur], [0, -14], { extrapolateRight: 'clamp' });
  } else if (variant === 1) {
    scale = interpolate(frame, [0, dur], [1.14, 1.04], { extrapolateRight: 'clamp' });
    tx = interpolate(frame, [0, dur], [-16, 16], { extrapolateRight: 'clamp' });
  } else if (variant === 2) {
    scale = interpolate(frame, [0, dur], [1.05, 1.16], { extrapolateRight: 'clamp' });
    tx = interpolate(frame, [0, dur], [18, -14], { extrapolateRight: 'clamp' });
  } else {
    scale = interpolate(frame, [0, dur], [1.04, 1.13], { extrapolateRight: 'clamp' });
    ty = interpolate(frame, [0, dur], [-12, 12], { extrapolateRight: 'clamp' });
  }

  const resolvedImg = imageUrl ? resolveMediaUrl(imageUrl, mediaBaseUrl) : undefined;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, overflow: 'hidden' }}>
      {resolvedImg ? (
        <Img
          src={resolvedImg}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale}) translate(${tx}px, ${ty}px)`,
            filter: blur > 0 ? `blur(${blur}px)` : undefined,
          }}
        />
      ) : (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 20% 20%, ${theme.accent}38, transparent 55%), radial-gradient(circle at 80% 80%, ${theme.accent}25, transparent 55%), linear-gradient(160deg, ${theme.bg} 0%, ${theme.bgSecondary} 100%)`,
          }}
        />
      )}
      <AbsoluteFill
        style={{
          background: theme.isDark
            ? `linear-gradient(180deg, rgba(0,0,0,${dim * 0.7}) 0%, rgba(0,0,0,${dim * 0.42}) 42%, rgba(0,0,0,${Math.min(0.92, dim + 0.35)}) 100%)`
            : `linear-gradient(180deg, rgba(248,250,252,${dim * 0.85}) 0%, rgba(248,250,252,${dim * 0.55}) 45%, rgba(15,23,42,0.84) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
}

function HookScene({
  scene,
  storyboard,
  theme,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });
  const slideY = interpolate(pop, [0, 1], [42, 0]);
  const accent = storyboard.brandAccent || theme.accent;
  const layout = storyboard.hookLayout;
  const resolvedImg = scene.imageUrl ? resolveMediaUrl(scene.imageUrl, mediaBaseUrl) : undefined;

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={layout === 'blur_frame' ? 0.64 : 0.46}
        blur={layout === 'blur_frame' ? 16 : 0}
        motionVariant={0}
        mediaBaseUrl={mediaBaseUrl}
      />

      <AbsoluteFill
        style={{
          padding: '110px 42px 250px',
          justifyContent: layout === 'tv_lower_third' ? 'flex-end' : 'center',
          alignItems: 'center',
        }}
      >
        {layout === 'blur_frame' && resolvedImg && (
          <div
            style={{
              width: '88%',
              height: 360,
              borderRadius: 24,
              overflow: 'hidden',
              border: `3px solid ${accent}`,
              boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
              marginBottom: 28,
              transform: `scale(${interpolate(pop, [0, 1], [0.92, 1])})`,
            }}
          >
            <Img src={resolvedImg} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        )}

        <div
          style={{
            width: '100%',
            backgroundColor:
              layout === 'rounded_card' || layout === 'tv_lower_third'
                ? theme.surface
                : 'rgba(10, 15, 28, 0.76)',
            border: `2px solid ${accent}`,
            borderRadius: layout === 'magazine_cover' ? 8 : 24,
            padding: '28px 30px',
            boxShadow: `0 24px 64px rgba(0,0,0,0.5), 0 0 40px ${accent}25`,
            transform: `translateY(${slideY}px)`,
            opacity: pop,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <span
              style={{
                backgroundColor: accent,
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 18,
                letterSpacing: 1.4,
                padding: '6px 14px',
                borderRadius: 999,
                textTransform: 'uppercase',
              }}
            >
              TIN NÓNG
            </span>
            <span
              style={{
                color: '#cbd5e1',
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              {scene.subheadline || storyboard.sourceDomain}
            </span>
          </div>

          <div
            style={{
              color: layout === 'rounded_card' && !theme.isDark ? theme.text : '#ffffff',
              fontSize: layout === 'magazine_cover' ? 46 : 38,
              fontWeight: 900,
              lineHeight: 1.22,
              letterSpacing: -0.5,
            }}
          >
            {scene.headline || storyboard.title}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function ArticleHighlightScene({
  scene,
  storyboard,
  theme,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = spring({ frame, fps, config: { damping: 15, stiffness: 115 } });
  const highlightProgress = interpolate(frame, [10, 44], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={0.68}
        blur={9}
        motionVariant={1}
        mediaBaseUrl={mediaBaseUrl}
      />
      <AbsoluteFill
        style={{
          padding: '120px 38px 250px',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            backgroundColor: '#ffffff',
            color: '#0f172a',
            borderRadius: 22,
            padding: '28px 30px',
            boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
            transform: `translateY(${interpolate(cardIn, [0, 1], [40, 0])}px) rotate(-0.8deg)`,
            opacity: cardIn,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '2px solid #e2e8f0',
              paddingBottom: 14,
              marginBottom: 18,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  backgroundColor: '#dc2626',
                }}
              />
              <span style={{ fontSize: 20, fontWeight: 800, color: '#334155', textTransform: 'uppercase' }}>
                {scene.sourceDomain || storyboard.sourceDomain}
              </span>
            </div>
            <span style={{ fontSize: 16, fontWeight: 600, color: '#64748b' }}>TRÍCH BÀI BÁO</span>
          </div>

          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: '#0f172a',
              marginBottom: 18,
              lineHeight: 1.3,
            }}
          >
            {scene.headline || storyboard.title}
          </div>

          <div
            style={{
              fontSize: 27,
              lineHeight: 1.5,
              fontWeight: 700,
              color: '#1e293b',
            }}
          >
            <span
              style={{
                backgroundImage: `linear-gradient(90deg, #fde047 ${highlightProgress}%, transparent ${highlightProgress}%)`,
                padding: '4px 8px',
                borderRadius: 6,
                boxDecorationBreak: 'clone',
              }}
            >
              “{scene.highlightSentence || scene.narration}”
            </span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function formatAnimatedKeyNumber(raw: string, progress01: number): string {
  const m = raw.match(/^([^0-9]*)(\d+(?:[.,]\d+)?)(.*)$/);
  if (!m) return raw;
  const [, prefix, numStr, suffix] = m;
  const usesComma = numStr.includes(',');
  const normalized = Number(numStr.replace(',', '.'));
  if (!Number.isFinite(normalized)) return raw;

  const hasDecimal = /[.,]/.test(numStr);
  const current = normalized * progress01;
  const formatted = hasDecimal
    ? current.toFixed(1).replace('.', usesComma ? ',' : '.')
    : String(Math.round(current));
  return `${prefix}${formatted}${suffix}`;
}

function KeyFigureScene({
  scene,
  storyboard,
  theme,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 130 } });
  const countProgress = interpolate(frame, [4, 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const accent = storyboard.brandAccent || theme.accent;
  const displayNumber = formatAnimatedKeyNumber(scene.keyNumber || '100%', countProgress);

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={0.72}
        blur={10}
        motionVariant={2}
        mediaBaseUrl={mediaBaseUrl}
      />
      <AbsoluteFill
        style={{
          padding: '120px 44px 260px',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            transform: `scale(${interpolate(pop, [0, 1], [0.76, 1])})`,
            opacity: pop,
            width: '100%',
            backgroundColor: 'rgba(10, 15, 28, 0.86)',
            border: `2px solid ${accent}`,
            borderRadius: 28,
            padding: '44px 32px',
            boxShadow: `0 0 70px ${accent}44`,
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: 2.2,
              color: accent,
              textTransform: 'uppercase',
              marginBottom: 18,
            }}
          >
            {scene.keyNumberLabel || 'CON SỐ NỔI BẬT'}
          </div>
          <div
            style={{
              fontSize: 78,
              fontWeight: 900,
              color: '#ffffff',
              lineHeight: 1.05,
              marginBottom: 20,
              textShadow: `0 6px 28px ${accent}66`,
            }}
          >
            {displayNumber}
          </div>
          <div
            style={{
              fontSize: 24,
              color: '#e2e8f0',
              lineHeight: 1.4,
              fontWeight: 500,
            }}
          >
            {scene.keyNumberContext || scene.narration}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function BulletListScene({
  scene,
  storyboard,
  theme,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = storyboard.brandAccent || theme.accent;
  const bullets = scene.bullets && scene.bullets.length > 0 ? scene.bullets : [scene.narration];

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={0.75}
        blur={12}
        motionVariant={3}
        mediaBaseUrl={mediaBaseUrl}
      />
      <AbsoluteFill
        style={{
          padding: '120px 40px 250px',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontSize: 32,
            fontWeight: 900,
            color: '#ffffff',
            marginBottom: 26,
            borderLeft: `6px solid ${accent}`,
            paddingLeft: 18,
          }}
        >
          {scene.headline || 'Điểm chính cần nắm'}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {bullets.slice(0, 4).map((item, idx) => {
            const enter = spring({
              frame: Math.max(0, frame - idx * 10),
              fps,
              config: { damping: 15, stiffness: 120 },
            });
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 16,
                  backgroundColor: 'rgba(15, 23, 42, 0.88)',
                  border: `1px solid ${accent}66`,
                  borderRadius: 18,
                  padding: '20px 22px',
                  transform: `translateX(${interpolate(enter, [0, 1], [-40, 0])}px)`,
                  opacity: enter,
                }}
              >
                <div
                  style={{
                    minWidth: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: accent,
                    color: '#0f172a',
                    fontWeight: 900,
                    fontSize: 20,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {idx + 1}
                </div>
                <div style={{ fontSize: 24, color: '#f8fafc', fontWeight: 600, lineHeight: 1.35 }}>
                  {item}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function ChartScene({
  scene,
  storyboard,
  theme,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = storyboard.brandAccent || theme.accent;
  const data = scene.chartData?.length
    ? scene.chartData
    : [
        { label: 'Trước', value: 35, unit: '%' },
        { label: 'Hiện tại', value: 88, unit: '%' },
      ];
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={0.78}
        blur={12}
        motionVariant={1}
        mediaBaseUrl={mediaBaseUrl}
      />
      <AbsoluteFill style={{ padding: '125px 44px 260px', justifyContent: 'center' }}>
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            border: `2px solid ${accent}55`,
            borderRadius: 24,
            padding: 32,
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 900, color: '#ffffff', marginBottom: 32 }}>
            {scene.headline || 'Biểu đồ diễn biến'}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-around',
              height: 300,
              gap: 20,
            }}
          >
            {data.map((d, idx) => {
              const grow = spring({
                frame: Math.max(0, frame - idx * 8),
                fps,
                config: { damping: 14, stiffness: 100 },
              });
              const pct = (d.value / maxVal) * 220 * grow;
              return (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <span style={{ fontSize: 24, fontWeight: 900, color: accent }}>
                    {Math.round(d.value * grow)}
                    {d.unit || ''}
                  </span>
                  <div
                    style={{
                      width: '72%',
                      height: Math.max(12, pct),
                      borderRadius: '14px 14px 4px 4px',
                      background: `linear-gradient(180deg, ${accent} 0%, ${accent}88 100%)`,
                    }}
                  />
                  <span style={{ fontSize: 20, fontWeight: 700, color: '#cbd5e1', textAlign: 'center' }}>
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function TimelineScene({
  scene,
  storyboard,
  theme,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = storyboard.brandAccent || theme.accent;
  const items = scene.timeline?.length
    ? scene.timeline
    : [
        { date: 'Bắt đầu', text: storyboard.title },
        { date: 'Hiện tại', text: scene.narration },
      ];

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={0.78}
        blur={10}
        motionVariant={2}
        mediaBaseUrl={mediaBaseUrl}
      />
      <AbsoluteFill style={{ padding: '125px 44px 260px', justifyContent: 'center' }}>
        <div style={{ fontSize: 32, fontWeight: 900, color: '#ffffff', marginBottom: 28 }}>
          {scene.headline || 'Dòng thời gian sự kiện'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, borderLeft: `4px solid ${accent}`, paddingLeft: 26 }}>
          {items.map((item, idx) => {
            const enter = spring({
              frame: Math.max(0, frame - idx * 12),
              fps,
              config: { damping: 16, stiffness: 120 },
            });
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: 'rgba(15, 23, 42, 0.88)',
                  borderRadius: 16,
                  padding: '18px 22px',
                  border: `1px solid ${accent}44`,
                  opacity: enter,
                  transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 800, color: accent, marginBottom: 6 }}>
                  {item.date}
                </div>
                <div style={{ fontSize: 23, fontWeight: 600, color: '#f8fafc', lineHeight: 1.35 }}>
                  {item.text}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function CompareScene({
  scene,
  storyboard,
  theme,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const cmp = scene.compare || {
    leftTitle: 'Góc nhìn A',
    leftValue: 'Cơ hội mới nổi bật',
    rightTitle: 'Góc nhìn B',
    rightValue: 'Thách thức cần cân nhắc',
  };

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={0.78}
        blur={10}
        motionVariant={3}
        mediaBaseUrl={mediaBaseUrl}
      />
      <AbsoluteFill style={{ padding: '125px 38px 260px', justifyContent: 'center' }}>
        <div style={{ fontSize: 30, fontWeight: 900, color: '#ffffff', marginBottom: 24, textAlign: 'center' }}>
          {scene.headline || 'So sánh 2 góc nhìn'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: pop }}>
          <div
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.2)',
              border: '2px solid #10b981',
              borderRadius: 20,
              padding: '24px 24px',
            }}
          >
            <div style={{ fontSize: 20, fontWeight: 800, color: '#34d399', marginBottom: 8 }}>
              {cmp.leftTitle}
            </div>
            <div style={{ fontSize: 25, fontWeight: 700, color: '#ffffff' }}>{cmp.leftValue}</div>
          </div>
          <div
            style={{
              backgroundColor: 'rgba(249, 115, 22, 0.2)',
              border: '2px solid #f97316',
              borderRadius: 20,
              padding: '24px 24px',
            }}
          >
            <div style={{ fontSize: 20, fontWeight: 800, color: '#fb923c', marginBottom: 8 }}>
              {cmp.rightTitle}
            </div>
            <div style={{ fontSize: 25, fontWeight: 700, color: '#ffffff' }}>{cmp.rightValue}</div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function PhotoScene({
  scene,
  storyboard,
  theme,
  index,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  index: number;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
  const accent = storyboard.brandAccent || theme.accent;

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={0.34}
        motionVariant={index}
        mediaBaseUrl={mediaBaseUrl}
      />
      {scene.headline && (
        <div
          style={{
            position: 'absolute',
            top: 115,
            left: 36,
            right: 36,
            opacity: pop,
            transform: `translateY(${interpolate(pop, [0, 1], [-18, 0])}px)`,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              backgroundColor: 'rgba(15, 23, 42, 0.84)',
              borderLeft: `5px solid ${accent}`,
              color: '#ffffff',
              fontSize: 22,
              fontWeight: 800,
              padding: '10px 18px',
              borderRadius: '0 12px 12px 0',
              boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
            }}
          >
            {scene.headline}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
}

function OutroScene({
  scene,
  storyboard,
  theme,
  mediaBaseUrl,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
  mediaBaseUrl?: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const accent = storyboard.brandAccent || theme.accent;

  return (
    <AbsoluteFill>
      <BackgroundLayer
        imageUrl={scene.imageUrl}
        theme={theme}
        dim={0.8}
        blur={14}
        motionVariant={0}
        mediaBaseUrl={mediaBaseUrl}
      />
      <AbsoluteFill
        style={{
          padding: '120px 44px 250px',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            transform: `scale(${interpolate(pop, [0, 1], [0.9, 1])})`,
            opacity: pop,
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            border: `2px solid ${accent}`,
            borderRadius: 28,
            padding: '40px 32px',
            width: '100%',
            boxShadow: `0 0 60px ${accent}33`,
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: accent,
              letterSpacing: 2,
              textTransform: 'uppercase',
              marginBottom: 14,
            }}
          >
            {storyboard.brandName}
          </div>
          <div style={{ fontSize: 38, fontWeight: 900, color: '#ffffff', lineHeight: 1.25, marginBottom: 16 }}>
            {scene.headline || 'Bạn nghĩ sao về tin này?'}
          </div>
          <div style={{ fontSize: 22, color: '#cbd5e1', lineHeight: 1.4 }}>
            {scene.subheadline || 'Bình luận ngay bên dưới & theo dõi kênh mỗi ngày!'}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function FooterEdgeBand({ edge, accent }: { edge: FooterEdgeId; accent: string }) {
  if (edge === 'straight') {
    return (
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 8,
          backgroundColor: accent,
          opacity: 0.9,
        }}
      />
    );
  }

  let pathD = 'M0,18 Q360,0 720,18 L720,28 L0,28 Z';
  if (edge === 'wave') {
    pathD = 'M0,16 Q180,0 360,16 T720,16 L720,28 L0,28 Z';
  } else if (edge === 'slant') {
    pathD = 'M0,22 L720,4 L720,28 L0,28 Z';
  } else if (edge === 'zigzag') {
    pathD =
      'M0,18 L60,6 L120,18 L180,6 L240,18 L300,6 L360,18 L420,6 L480,18 L540,6 L600,18 L660,6 L720,18 L720,28 L0,28 Z';
  }

  return (
    <svg
      viewBox="0 0 720 28"
      preserveAspectRatio="none"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: '100%',
        height: 24,
        opacity: 0.85,
      }}
    >
      <path d={pathD} fill={accent} />
    </svg>
  );
}

function SubtitleBar({
  scene,
  storyboard,
  theme,
}: {
  scene: SceneSpec;
  storyboard: Storyboard;
  theme: ThemePalette;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;
  const accent = storyboard.brandAccent || theme.accent;

  const words = scene.wordTimings;
  if (!words || words.length === 0) return null;

  let activeIdx = words.findIndex((w) => currentSec >= w.startSec && currentSec <= w.endSec);
  if (activeIdx === -1) {
    activeIdx = words.findIndex((w) => currentSec < w.startSec);
    if (activeIdx === -1) activeIdx = words.length - 1;
    else activeIdx = Math.max(0, activeIdx - 1);
  }

  const chunkSize = 7;
  const chunkStart = Math.floor(activeIdx / chunkSize) * chunkSize;
  const visibleWords = words.slice(chunkStart, chunkStart + chunkSize);

  const styleType = storyboard.subtitleStyle;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: storyboard.watermarked ? 105 : 75,
        left: 34,
        right: 34,
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          backgroundColor:
            styleType === 'bold_stroke'
              ? 'transparent'
              : styleType === 'minimal_clean'
                ? 'rgba(15, 23, 42, 0.58)'
                : 'rgba(10, 15, 28, 0.86)',
          padding: styleType === 'bold_stroke' ? '6px 10px' : '14px 22px',
          borderRadius: 16,
          border: styleType === 'news_box' ? `2px solid ${accent}` : undefined,
          textAlign: 'center',
          maxWidth: '96%',
          lineHeight: 1.38,
        }}
      >
        {visibleWords.map((w, i) => {
          const globalIdx = chunkStart + i;
          const isActive = globalIdx === activeIdx;
          return (
            <span
              key={`${globalIdx}_${w.word}`}
              style={{
                display: 'inline-block',
                marginRight: 8,
                fontSize: styleType === 'bold_stroke' ? 36 : 30,
                fontWeight: 900,
                color:
                  isActive && styleType === 'karaoke_pop'
                    ? theme.highlight
                    : isActive
                      ? accent
                      : '#ffffff',
                transform: isActive && styleType === 'karaoke_pop' ? 'scale(1.1)' : 'scale(1)',
                textShadow:
                  styleType === 'bold_stroke'
                    ? '-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, 0 4px 12px rgba(0,0,0,0.85)'
                    : '0 2px 8px rgba(0,0,0,0.65)',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export const NewsVideoComposition: React.FC<NewsVideoProps> = ({
  storyboard,
  mediaBaseUrl,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const theme = VIDEO_THEMES[storyboard.themeId] || VIDEO_THEMES.dark_tech;
  const accent = storyboard.brandAccent || theme.accent;
  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100);

  // Precompute frame offsets & speech intervals for smooth BGM auto-ducking
  const sceneLayout: Array<{
    scene: SceneSpec;
    from: number;
    duration: number;
    speechStartFrame: number;
    speechEndFrame: number;
  }> = [];

  let frameCursor = 0;
  for (const scene of storyboard.scenes) {
    const duration = Math.max(15, Math.round(scene.durationSec * fps));
    const firstW = scene.wordTimings?.[0];
    const lastW = scene.wordTimings?.[scene.wordTimings.length - 1];
    const speechStartFrame = frameCursor + Math.round((firstW?.startSec ?? 0.1) * fps);
    const speechEndFrame =
      frameCursor + Math.round((lastW?.endSec ?? Math.max(0.5, scene.durationSec - 0.3)) * fps);
    sceneLayout.push({
      scene,
      from: frameCursor,
      duration,
      speechStartFrame,
      speechEndFrame,
    });
    frameCursor += duration;
  }

  const baseBgmVol = Math.max(0, Math.min(1, storyboard.bgmVolume ?? 0.25));
  const bgmEnabled = storyboard.bgmId && storyboard.bgmId !== 'none' && baseBgmVol > 0.01;
  const bgmSrc = bgmEnabled
    ? resolveMediaUrl(`/api/media/assets/bgm/${storyboard.bgmId}.wav`, mediaBaseUrl)
    : null;
  const sfxVol = SFX_VOLUME[storyboard.sfxLevel] ?? 0.42;

  // Frame-accurate auto-ducking curve: ducks smoothly during narration, swells between scenes, fades out at end
  const getBgmVolumeAtFrame = (f: number): number => {
    const fadeOut = interpolate(
      f,
      [Math.max(0, durationInFrames - 20), durationInFrames],
      [1, 0],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
    );
    const rampFrames = 8;
    let duckFactor = 1;
    for (const item of sceneLayout) {
      if (!item.scene.audioUrl) continue;
      if (f >= item.speechStartFrame - rampFrames && f <= item.speechEndFrame + rampFrames) {
        if (f < item.speechStartFrame) {
          const p = (f - (item.speechStartFrame - rampFrames)) / rampFrames;
          duckFactor = Math.min(duckFactor, 1 - 0.72 * p);
        } else if (f > item.speechEndFrame) {
          const p = (f - item.speechEndFrame) / rampFrames;
          duckFactor = Math.min(duckFactor, 0.28 + 0.72 * p);
        } else {
          duckFactor = 0.28;
        }
        break;
      }
    }
    return baseBgmVol * duckFactor * fadeOut;
  };

  const brandLogoResolved = storyboard.brandLogoUrl
    ? resolveMediaUrl(storyboard.brandLogoUrl, mediaBaseUrl)
    : undefined;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bg,
        fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      {/* Background Music Loop with Real-Time Auto-Ducking */}
      {bgmSrc ? <Audio src={bgmSrc} loop volume={getBgmVolumeAtFrame} /> : null}

      {sceneLayout.map(({ scene, from, duration }, idx) => {
        const sfxName = scene.sfx && scene.sfx !== 'none' ? scene.sfx : undefined;
        const sfxSrc =
          sfxName && sfxVol > 0
            ? resolveMediaUrl(`/api/media/assets/sfx/${sfxName}.wav`, mediaBaseUrl)
            : null;
        const voiceSrc = scene.audioUrl
          ? resolveMediaUrl(scene.audioUrl, mediaBaseUrl)
          : null;

        return (
          <Sequence key={scene.id} from={from} durationInFrames={duration}>
            {voiceSrc ? <Audio src={voiceSrc} volume={1} /> : null}
            {sfxSrc ? <Audio src={sfxSrc} volume={sfxVol} /> : null}

            <SceneTransitionWrapper>
              {scene.type === 'hook' && (
                <HookScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
              {scene.type === 'article_highlight' && (
                <ArticleHighlightScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
              {scene.type === 'key_figure' && (
                <KeyFigureScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
              {scene.type === 'bullet_list' && (
                <BulletListScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
              {scene.type === 'chart' && (
                <ChartScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
              {scene.type === 'timeline' && (
                <TimelineScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
              {scene.type === 'compare' && (
                <CompareScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
              {scene.type === 'photo_scene' && (
                <PhotoScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  index={idx}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
              {scene.type === 'outro' && (
                <OutroScene
                  scene={scene}
                  storyboard={storyboard}
                  theme={theme}
                  mediaBaseUrl={mediaBaseUrl}
                />
              )}
            </SceneTransitionWrapper>

            <SubtitleBar scene={scene} storyboard={storyboard} theme={theme} />
          </Sequence>
        );
      })}

      {/* Persistent Top Progress Bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 6,
          backgroundColor: 'rgba(255,255,255,0.16)',
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: '100%',
            backgroundColor: accent,
          }}
        />
      </div>

      {/* Persistent Brand Header */}
      <div
        style={{
          position: 'absolute',
          top: 26,
          left: 28,
          right: 28,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            backgroundColor: 'rgba(10, 15, 28, 0.74)',
            padding: '8px 16px',
            borderRadius: 999,
            border: `1px solid ${accent}66`,
          }}
        >
          {brandLogoResolved ? (
            <Img
              src={brandLogoResolved}
              style={{ width: 24, height: 24, borderRadius: 6, objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                backgroundColor: accent,
              }}
            />
          )}
          <span style={{ color: '#ffffff', fontWeight: 800, fontSize: 16, letterSpacing: 0.6 }}>
            {storyboard.brandName}
          </span>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(10, 15, 28, 0.68)',
            color: '#cbd5e1',
            fontSize: 15,
            fontWeight: 700,
            padding: '7px 14px',
            borderRadius: 999,
          }}
        >
          {storyboard.sourceDomain}
        </div>
      </div>

      {/* Brand Footer Edge Motif */}
      <FooterEdgeBand edge={storyboard.footerEdge || 'straight'} accent={accent} />

      {/* Free-tier Watermark */}
      {storyboard.watermarked && (
        <div
          style={{
            position: 'absolute',
            bottom: 30,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.64)',
              color: 'rgba(255, 255, 255, 0.88)',
              fontSize: 17,
              fontWeight: 700,
              padding: '6px 18px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
            }}
          >
            Video làm bởi Ainius Studio
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
