'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Mic,
  Music,
  MessageSquareText,
  BookOpen,
  Palette,
  KeyRound,
  Plus,
  Trash2,
  CheckCircle2,
  Save,
  Volume2,
  Square,
  Loader2,
} from 'lucide-react';
import {
  BGM_CATALOG,
  FOOTER_EDGES,
  HOOK_LAYOUTS,
  VOICE_CATALOG,
} from '@/lib/catalog';
import type {
  FooterEdgeId,
  HookLayoutId,
  PronunciationRule,
  SfxLevel,
  WorkspaceConfig,
} from '@/lib/types';

type ConfigTab = 'voice' | 'bgm' | 'prompt' | 'pronunciation' | 'brand' | 'api';

function ConfigInner() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as ConfigTab) || 'voice';
  const [tab, setTab] = useState<ConfigTab>(initialTab);
  const [config, setConfig] = useState<WorkspaceConfig | null>(null);
  const [envStatus, setEnvStatus] = useState<{
    hasGemini: boolean;
    hasOpenAI: boolean;
    hasElevenLabs: boolean;
  }>({ hasGemini: false, hasOpenAI: false, hasElevenLabs: false });
  const [savedToast, setSavedToast] = useState(false);

  // New pronunciation rule inputs
  const [newWritten, setNewWritten] = useState('');
  const [newSpoken, setNewSpoken] = useState('');

  // Live audio preview state
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  function stopPreviewAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingId(null);
  }

  async function playVoicePreview(voiceId: string) {
    if (playingId === `voice_${voiceId}`) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    setAudioNotice(null);
    setLoadingAudioId(`voice_${voiceId}`);
    try {
      const res = await fetch('/api/tts/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voiceId }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setAudioNotice(errData.error || 'Không thể phát giọng đọc mẫu');
        return;
      }
      const provider = res.headers.get('X-TTS-Provider');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingId(`voice_${voiceId}`);
      if (provider) setAudioNotice(`Đang phát qua ${provider}`);
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setPlayingId(null);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        setPlayingId(null);
        setAudioNotice('Trình duyệt không thể phát file âm thanh mẫu');
      };
      await audio.play();
    } catch {
      setAudioNotice('Lỗi phát âm thanh (kiểm tra âm lượng trình duyệt)');
    } finally {
      setLoadingAudioId(null);
    }
  }

  async function playAssetPreview(category: 'bgm' | 'sfx', id: string) {
    const key = `${category}_${id}`;
    if (playingId === key) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    setAudioNotice(null);
    const audio = new Audio(`/api/media/assets/${category}/${id}.wav`);
    if (category === 'bgm' && config) {
      audio.volume = Math.max(0.25, config.bgmVolume);
    }
    audioRef.current = audio;
    setPlayingId(key);
    audio.onended = () => setPlayingId(null);
    await audio.play().catch(() => {
      setPlayingId(null);
      setAudioNotice('Không thể phát âm thanh mẫu');
    });
  }

  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((d) => {
        if (d.config) setConfig(d.config);
        if (d.envKeys) setEnvStatus(d.envKeys);
      })
      .catch(() => {});
  }, []);

  async function savePatch(patch: Partial<WorkspaceConfig>) {
    const res = await fetch('/api/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setConfig(data.config);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    }
  }

  function handleAddPronunciation(e: React.FormEvent) {
    e.preventDefault();
    if (!config || !newWritten.trim() || !newSpoken.trim()) return;
    const rule: PronunciationRule = {
      id: `pr_${Date.now()}`,
      written: newWritten.trim(),
      spoken: newSpoken.trim(),
      caseSensitive: false,
      enabled: true,
    };
    const next = [rule, ...config.pronunciationRules];
    setNewWritten('');
    setNewSpoken('');
    void savePatch({ pronunciationRules: next });
  }

  function handleDeletePronunciation(id: string) {
    if (!config) return;
    const next = config.pronunciationRules.filter((r) => r.id !== id);
    void savePatch({ pronunciationRules: next });
  }

  if (!config) {
    return <div className="p-8 text-sm text-slate-400">Đang tải cấu hình...</div>;
  }

  const TABS: Array<{ id: ConfigTab; label: string; icon: React.ElementType }> = [
    { id: 'voice', label: 'Giọng đọc', icon: Mic },
    { id: 'bgm', label: 'Nhạc nền & SFX', icon: Music },
    { id: 'prompt', label: 'Lời dặn AI', icon: MessageSquareText },
    { id: 'pronunciation', label: 'Phát âm', icon: BookOpen },
    { id: 'brand', label: 'Thương hiệu', icon: Palette },
    { id: 'api', label: 'API Keys AI', icon: KeyRound },
  ];

  return (
    <div className="mx-auto max-w-5xl pb-12">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Cấu hình Workspace</h1>
          <p className="mt-1 text-sm text-slate-400">
            Mọi thiết lập mặc định dưới đây sẽ tự động áp dụng cho toàn bộ video bạn tạo mới.
          </p>
        </div>
        {savedToast && (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> Đã lưu cấu hình
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                  : 'border-white/10 bg-[#111520] text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Voice */}
      {tab === 'voice' && (
        <div className="rounded-3xl border border-white/10 bg-[#111520] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Giọng đọc mặc định</h2>
              <p className="mt-1 text-xs text-slate-400">
                Hỗ trợ sẵn <strong>Microsoft Edge Neural TTS miễn phí</strong> (Hoài My, Nam Minh, Aria, Guy) + tự dự phòng Google TTS / macOS Linh.
              </p>
            </div>
            {audioNotice && (
              <span className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
                {audioNotice}
              </span>
            )}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {VOICE_CATALOG.map((v) => {
              const selected = config.defaultVoiceId === v.id;
              const isPlaying = playingId === `voice_${v.id}`;
              const isLoading = loadingAudioId === `voice_${v.id}`;
              return (
                <div
                  key={v.id}
                  onClick={() => savePatch({ defaultVoiceId: v.id })}
                  className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
                    selected
                      ? 'border-sky-400 bg-sky-500/15'
                      : 'border-white/10 bg-[#090b10] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{v.name}</span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                      {v.region} · {v.gender}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{v.description}</p>
                  {v.id !== 'auto' && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void playVoicePreview(v.id);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20"
                      >
                        {isLoading ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isPlaying ? (
                          <Square className="h-3 w-3 fill-sky-300" />
                        ) : (
                          <Volume2 className="h-3 w-3" />
                        )}
                        {isLoading ? 'Đang tạo mẫu...' : isPlaying ? 'Dừng nghe' : 'Nghe thử giọng'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: BGM & SFX */}
      {tab === 'bgm' && (
        <div className="space-y-5 rounded-3xl border border-white/10 bg-[#111520] p-6">
          <div>
            <h2 className="text-base font-bold text-white">Nhạc nền & Auto-Ducking</h2>
            <p className="mt-1 text-xs text-slate-400">
              Nhạc nền broadcast tổng hợp sẵn không lo bản quyền, tự động giảm xuống 28% khi có giọng đọc (auto-ducking theo từng frame).
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#090b10] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>Âm lượng nhạc nền cơ bản</span>
              <span className="text-sky-300">{Math.round(config.bgmVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={config.bgmVolume}
              onChange={(e) => savePatch({ bgmVolume: Number(e.target.value) })}
              className="mt-2 w-full accent-sky-400"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {BGM_CATALOG.map((b) => {
              const isPlaying = playingId === `bgm_${b.id}`;
              return (
                <div
                  key={b.id}
                  onClick={() => savePatch({ defaultBgmId: b.id })}
                  className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
                    config.defaultBgmId === b.id
                      ? 'border-sky-400 bg-sky-500/15'
                      : 'border-white/10 bg-[#090b10] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{b.name}</span>
                    <span className="text-[11px] text-sky-300">{b.mood}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{b.description}</p>
                  {b.id !== 'auto' && b.id !== 'none' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void playAssetPreview('bgm', b.id);
                      }}
                      className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20"
                    >
                      {isPlaying ? (
                        <Square className="h-3 w-3 fill-sky-300" />
                      ) : (
                        <Volume2 className="h-3 w-3" />
                      )}
                      {isPlaying ? 'Dừng nhạc' : 'Nghe thử nhạc nền'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-300">Cường độ hiệu ứng âm thanh (SFX)</span>
              <div className="flex gap-1.5">
                {(['hit', 'whoosh', 'pop'] as const).map((sfx) => (
                  <button
                    key={sfx}
                    type="button"
                    onClick={() => void playAssetPreview('sfx', sfx)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10"
                  >
                    <Volume2 className="h-3 w-3 text-sky-400" /> Thử {sfx}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['off', 'light', 'normal', 'strong'] as SfxLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => savePatch({ defaultSfxLevel: lvl })}
                  className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold ${
                    config.defaultSfxLevel === lvl
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-white/10 bg-[#090b10] text-slate-400'
                  }`}
                >
                  {lvl === 'off' ? 'Tắt' : lvl === 'light' ? 'Nhẹ' : lvl === 'normal' ? 'Chuẩn' : 'Mạnh'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: System Prompt */}
      {tab === 'prompt' && (
        <div className="rounded-3xl border border-white/10 bg-[#111520] p-6">
          <h2 className="text-base font-bold text-white">Lời dặn AI (System Prompt mặc định)</h2>
          <p className="mt-1 text-xs text-slate-400">
            Cố định phong cách kể chuyện, tệp khán giả, cách xưng hô và câu kêu gọi cuối video (tối đa 500 ký tự).
          </p>
          <textarea
            rows={5}
            maxLength={500}
            value={config.systemPrompt}
            onChange={(e) => setConfig({ ...config, systemPrompt: e.target.value })}
            className="mt-4 w-full rounded-2xl border border-white/10 bg-[#090b10] p-4 text-sm text-white outline-none focus:border-sky-400"
          />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-500">{config.systemPrompt.length}/500 ký tự</span>
            <button
              type="button"
              onClick={() => savePatch({ systemPrompt: config.systemPrompt })}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
            >
              <Save className="h-3.5 w-3.5" /> Lưu lời dặn AI
            </button>
          </div>
        </div>
      )}

      {/* Tab 4: Pronunciation Dictionary */}
      {tab === 'pronunciation' && (
        <div className="rounded-3xl border border-white/10 bg-[#111520] p-6">
          <h2 className="text-base font-bold text-white">Từ điển phát âm tiếng Việt</h2>
          <p className="mt-1 text-xs text-slate-400">
            Điều chỉnh cách giọng đọc phát âm chữ viết tắt hoặc tên riêng mà <strong>không làm thay đổi chữ hiển thị trên phụ đề</strong>.
          </p>

          <form onSubmit={handleAddPronunciation} className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={newWritten}
              onChange={(e) => setNewWritten(e.target.value)}
              placeholder="Chữ viết (VD: VN-Index)"
              className="flex-1 min-w-[160px] rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
            />
            <input
              type="text"
              value={newSpoken}
              onChange={(e) => setNewSpoken(e.target.value)}
              placeholder="Đọc là (VD: Vê En In Đếch)"
              className="flex-1 min-w-[200px] rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
            >
              <Plus className="h-4 w-4" /> Thêm quy tắc
            </button>
          </form>

          <div className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#090b10]">
            {config.pronunciationRules.map((rule) => (
              <div key={rule.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                <div className="flex items-center gap-3">
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono font-bold text-sky-300">
                    {rule.written}
                  </span>
                  <span className="text-slate-500">⇒</span>
                  <span className="font-medium text-slate-200">{rule.spoken}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePronunciation(rule.id)}
                  className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Brand Kit */}
      {tab === 'brand' && (
        <div className="grid gap-6 rounded-3xl border border-white/10 bg-[#111520] p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-base font-bold text-white">Brand Kit — Logo, Màu sắc & Cảnh mở đầu</h2>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">Tên kênh hiển thị góc trên</label>
              <input
                type="text"
                value={config.brandKit.channelName}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    brandKit: { ...config.brandKit, channelName: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">Màu nhấn thương hiệu</label>
              <div className="flex flex-wrap items-center gap-2">
                {['#38bdf8', '#a855f7', '#10b981', '#f97316', '#ef4444', '#eab308'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        brandKit: { ...config.brandKit, accentColor: hex },
                      })
                    }
                    className={`h-8 w-8 cursor-pointer rounded-full border-2 ${
                      config.brandKit.accentColor === hex ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={config.brandKit.accentColor}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      brandKit: { ...config.brandKit, accentColor: e.target.value },
                    })
                  }
                  className="h-8 w-10 cursor-pointer rounded bg-transparent"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                Bố cục Cảnh mở đầu (Hook Layout)
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {HOOK_LAYOUTS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        brandKit: { ...config.brandKit, hookLayout: h.id as HookLayoutId },
                      })
                    }
                    className={`cursor-pointer rounded-xl border p-3 text-left ${
                      config.brandKit.hookLayout === h.id
                        ? 'border-sky-400 bg-sky-500/15'
                        : 'border-white/10 bg-[#090b10]'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{h.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{h.description}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-400">Kiểu mép cắt footer</label>
              <div className="flex flex-wrap gap-2">
                {FOOTER_EDGES.map((edge) => (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        brandKit: { ...config.brandKit, footerEdge: edge.id as FooterEdgeId },
                      })
                    }
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      config.brandKit.footerEdge === edge.id
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-[#090b10] text-slate-400'
                    }`}
                  >
                    {edge.name}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => savePatch({ brandKit: config.brandKit })}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
            >
              <Save className="h-4 w-4" /> Lưu Brand Kit
            </button>
          </div>

          {/* 9:16 Live Mock Preview */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Xem trước 9:16
            </div>
            <div className="relative flex h-[380px] w-[214px] flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-slate-900 to-black p-4 shadow-2xl">
              <div
                className="absolute inset-x-0 top-0 h-1.5"
                style={{ backgroundColor: config.brandKit.accentColor }}
              />
              <div className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold text-white border border-white/15">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: config.brandKit.accentColor }}
                />
                {config.brandKit.channelName || 'AINIUS'}
              </div>

              <div
                className="rounded-2xl bg-slate-900/90 p-3"
                style={{ border: `1.5px solid ${config.brandKit.accentColor}` }}
              >
                <span
                  className="inline-block rounded-full px-2 py-0.5 text-[9px] font-black text-white"
                  style={{ backgroundColor: config.brandKit.accentColor }}
                >
                  TIN NÓNG
                </span>
                <div className="mt-1.5 text-xs font-black leading-snug text-white">
                  Tiêu đề bản tin mẫu sẽ hiển thị nổi bật tại đây
                </div>
              </div>

              <div className="rounded-xl bg-black/75 px-2.5 py-1.5 text-center text-[10px] font-bold text-white">
                Phụ đề <span style={{ color: config.brandKit.accentColor }}>nổi bật</span> từng từ
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: API Keys */}
      {tab === 'api' && (
        <div className="space-y-4 rounded-3xl border border-white/10 bg-[#111520] p-6">
          <div>
            <h2 className="text-base font-bold text-white">Kết nối API Keys (Tùy chọn)</h2>
            <p className="mt-1 text-xs text-slate-400">
              App vẫn chạy đầy đủ không cần key nhờ bộ máy biên tập tích hợp sẵn. Khi thêm key Gemini/OpenAI &amp; ElevenLabs, kịch bản và giọng đọc sẽ đạt chất lượng cao nhất.
            </p>
          </div>

          <div className="grid gap-4">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-300">Gemini API Key (Viết kịch bản & Đạo diễn cảnh)</label>
                <span className={envStatus.hasGemini ? 'text-emerald-400' : 'text-slate-500'}>
                  {envStatus.hasGemini ? '● Đã kết nối' : '○ Chưa thiết lập'}
                </span>
              </div>
              <input
                type="password"
                value={config.apiKeys.geminiApiKey || ''}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    apiKeys: { ...config.apiKeys, geminiApiKey: e.target.value },
                  })
                }
                placeholder="AIzaSy..."
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-300">OpenAI API Key (LLM &amp; OpenAI TTS)</label>
                <span className={envStatus.hasOpenAI ? 'text-emerald-400' : 'text-slate-500'}>
                  {envStatus.hasOpenAI ? '● Đã kết nối' : '○ Chưa thiết lập'}
                </span>
              </div>
              <input
                type="password"
                value={config.apiKeys.openaiApiKey || ''}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    apiKeys: { ...config.apiKeys, openaiApiKey: e.target.value },
                  })
                }
                placeholder="sk-..."
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-300">ElevenLabs API Key (Giọng đọc Multilingual v2 / Cloning)</label>
                <span className={envStatus.hasElevenLabs ? 'text-emerald-400' : 'text-slate-500'}>
                  {envStatus.hasElevenLabs ? '● Đã kết nối' : '○ Chưa thiết lập'}
                </span>
              </div>
              <input
                type="password"
                value={config.apiKeys.elevenLabsApiKey || ''}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    apiKeys: { ...config.apiKeys, elevenLabsApiKey: e.target.value },
                  })
                }
                placeholder="sk_..."
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => savePatch({ apiKeys: config.apiKeys })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
          >
            <Save className="h-4 w-4" /> Lưu API Keys
          </button>
        </div>
      )}
    </div>
  );
}

export default function ConfigPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-400">Đang tải...</div>}>
      <ConfigInner />
    </Suspense>
  );
}
