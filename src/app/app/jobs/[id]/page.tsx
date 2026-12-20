'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Film,
  Loader2,
  Play,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Wand2,
  Bell,
  Crown,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import { RemotionPreview } from '@/components/RemotionPreview';
import { HOOK_LAYOUTS, SUBTITLE_STYLES, VIDEO_THEMES } from '@/lib/catalog';
import type {
  AccountState,
  HookLayoutId,
  JobRecord,
  JobStatus,
  ResolvedThemeId,
  SceneSpec,
  Storyboard,
  SubtitleStyleId,
} from '@/lib/types';

const PIPELINE_STEPS: Array<{ id: JobStatus; label: string }> = [
  { id: 'queued', label: 'Hàng đợi' },
  { id: 'preparing', label: 'Chuẩn bị' },
  { id: 'ready_to_render', label: 'Sẵn sàng kết xuất' },
  { id: 'rendering', label: 'Dựng video' },
  { id: 'done', label: 'Hoàn tất' },
];

const STEP_INDEX: Record<JobStatus, number> = {
  queued: 0,
  preparing: 1,
  ready_to_render: 2,
  rendering: 3,
  done: 4,
  failed: 1,
};

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const jobId = params.id;

  const [job, setJob] = useState<JobRecord | null>(null);
  const [account, setAccount] = useState<AccountState | null>(null);
  const [loading, setLoading] = useState(true);
  const [playerTab, setPlayerTab] = useState<'mp4' | 'live'>('live');
  const [draftStoryboard, setDraftStoryboard] = useState<Storyboard | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [renderingAction, setRenderingAction] = useState(false);
  const [upgrading60, setUpgrading60] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [dailyTopic, setDailyTopic] = useState<'breaking' | 'tech' | 'finance' | 'sports'>('breaking');
  const [dailySaved, setDailySaved] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchJob = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`, { cache: 'no-store' });
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const data = (await res.json()) as { job: JobRecord };
      setJob(data.job);
      setLoading(false);

      setDraftStoryboard((prev) => {
        if (!prev && data.job.storyboard) return data.job.storyboard;
        if (data.job.status === 'done' && data.job.storyboard && !showEditor) {
          return data.job.storyboard;
        }
        return prev;
      });

      if (data.job.status === 'ready_to_render') {
        setShowEditor(true);
        setPlayerTab('live');
      } else if (data.job.status === 'done' && data.job.outputVideoUrl) {
        setPlayerTab((cur) => (cur === 'live' && !showEditor ? 'mp4' : cur));
      }
    } catch {
      setLoading(false);
    }
  }, [jobId, showEditor]);

  useEffect(() => {
    void fetchJob();
    fetch('/api/account')
      .then((r) => r.json())
      .then((d) => setAccount(d.account))
      .catch(() => {});
  }, [fetchJob]);

  // Live polling while job is running
  useEffect(() => {
    if (!job) return;
    if (job.status === 'queued' || job.status === 'preparing' || job.status === 'rendering') {
      const timer = setInterval(() => {
        void fetchJob();
      }, 1500);
      return () => clearInterval(timer);
    }
  }, [job, fetchJob]);

  function updateScene(sceneId: string, patch: Partial<SceneSpec>) {
    setDraftStoryboard((prev) => {
      if (!prev) return prev;
      const nextScenes = prev.scenes.map((s) => {
        if (s.id !== sceneId) return s;
        const nextNarration = patch.narration ?? s.narration;
        const nextDur = patch.durationSec ?? s.durationSec;
        // Recalculate word timings on narration/duration edit for instant karaoke preview
        const words = nextNarration.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
        const totalW = words.reduce((acc, w) => acc + Math.max(2, w.length), 0) || 1;
        let c = 0;
        const wordTimings = words.map((word) => {
          const share = (Math.max(2, word.length) / totalW) * nextDur;
          const wt = {
            word,
            startSec: Number(c.toFixed(3)),
            endSec: Number((c + share).toFixed(3)),
          };
          c += share;
          return wt;
        });
        return {
          ...s,
          ...patch,
          ttsText: nextNarration,
          wordTimings,
        };
      });
      const totalDurationSec = Number(
        nextScenes.reduce((acc, s) => acc + s.durationSec, 0).toFixed(2),
      );
      return { ...prev, scenes: nextScenes, totalDurationSec };
    });
  }

  function removeScene(sceneId: string) {
    setDraftStoryboard((prev) => {
      if (!prev || prev.scenes.length <= 2) return prev;
      const nextScenes = prev.scenes.filter((s) => s.id !== sceneId);
      const totalDurationSec = Number(
        nextScenes.reduce((acc, s) => acc + s.durationSec, 0).toFixed(2),
      );
      return { ...prev, scenes: nextScenes, totalDurationSec };
    });
  }

  async function handleStartRender() {
    if (!draftStoryboard) return;
    setRenderingAction(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/jobs/${jobId}/render`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storyboard: draftStoryboard }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Lỗi bắt đầu kết xuất');
      } else {
        setJob(data.job);
        setShowEditor(false);
      }
    } catch {
      setActionError('Lỗi kết nối tới server');
    } finally {
      setRenderingAction(false);
    }
  }

  async function handleUpgrade60s() {
    setUpgrading60(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/jobs/${jobId}/upgrade-60s`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Không thể tạo bản 60 giây');
      } else {
        router.push(`/app/jobs/${data.job.id}`);
      }
    } catch {
      setActionError('Lỗi kết nối');
    } finally {
      setUpgrading60(false);
    }
  }

  async function handleFeedback(fb: 'publishable' | 'needs_work') {
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedback: fb }),
    });
    if (res.ok) {
      const data = await res.json();
      setJob(data.job);
    }
  }

  async function handleToggleFavorite() {
    if (!job) return;
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFavorite: !job.isFavorite }),
    });
    if (res.ok) {
      const data = await res.json();
      setJob(data.job);
    }
  }

  async function handleEnableDaily() {
    await fetch('/api/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dailyAutoVideo: { enabled: true, topic: dailyTopic, hourLocal: 7 },
      }),
    });
    setDailySaved(true);
  }

  function handleCopyShare() {
    if (typeof window !== 'undefined') {
      void navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-sky-400" /> Đang tải job...
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-[#111520] p-8 text-center">
        <p className="text-lg font-bold text-white">Không tìm thấy video</p>
        <Link
          href="/app/library"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" /> Về Lịch sử
        </Link>
      </div>
    );
  }

  const activeStepIdx = STEP_INDEX[job.status];
  const previewStoryboard = draftStoryboard || job.storyboard;
  const isFree = !account || account.plan === 'free';

  return (
    <div className="mx-auto max-w-7xl">
      {/* Split-Pane Layout matching ainius.net */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT / CENTER STAGE: Video Player */}
        <div className="lg:col-span-5 xl:col-span-5">
          <div className="sticky top-22 rounded-3xl border border-white/10 bg-[#111520] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Film className="h-4 w-4 text-sky-400" /> Video của bạn
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-slate-300">
                  {job.resolutionLabel}
                </span>
              </div>

              {job.status === 'done' && job.outputVideoUrl && previewStoryboard && (
                <div className="flex rounded-xl border border-white/10 bg-[#090b10] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPlayerTab('mp4')}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 font-semibold transition ${
                      playerTab === 'mp4' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    MP4 đã xuất
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlayerTab('live')}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 font-semibold transition ${
                      playerTab === 'live' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    Live Preview
                  </button>
                </div>
              )}
            </div>

            {/* Player Frame */}
            {job.status === 'done' && job.outputVideoUrl && playerTab === 'mp4' ? (
              <div className="mx-auto flex justify-center">
                <video
                  key={job.updatedAt}
                  src={job.outputVideoUrl}
                  controls
                  playsInline
                  className="max-h-[560px] rounded-2xl border border-white/15 bg-black shadow-2xl"
                />
              </div>
            ) : previewStoryboard ? (
              <RemotionPreview storyboard={previewStoryboard} maxHeight={560} />
            ) : (
              <div className="flex h-[520px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#090b10] p-8 text-center">
                <Loader2 className="h-10 w-10 animate-spin text-sky-400" />
                <p className="mt-4 text-sm font-bold text-white">{job.progressMessage}</p>
                <p className="mt-1 text-xs text-slate-400">Tiến độ: {job.progress}%</p>
              </div>
            )}

            {/* Publish Confidence Quick Survey */}
            {previewStoryboard && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#090b10] px-4 py-3">
                <span className="text-xs font-semibold text-slate-300">
                  Video này bạn có dám đăng không?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleFeedback('publishable')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      job.feedback === 'publishable'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-white/10 bg-white/5 text-slate-200 hover:bg-emerald-500/20'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> Dám đăng
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFeedback('needs_work')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      job.feedback === 'needs_work'
                        ? 'bg-rose-500 text-white'
                        : 'border border-white/10 bg-white/5 text-slate-200 hover:bg-rose-500/20'
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" /> Chưa ổn
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Pipeline, Review Editor, Actions & Upsells */}
        <div className="space-y-5 lg:col-span-7 xl:col-span-7">
          {/* Header + Breadcrumb */}
          <div className="rounded-3xl border border-white/10 bg-[#111520] p-5">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Link href="/app/library" className="inline-flex items-center gap-1 hover:text-white">
                  <ArrowLeft className="h-3.5 w-3.5" /> Lịch sử
                </Link>
                <span>›</span>
                <span className="font-mono text-[11px] text-slate-500">{job.id}</span>
              </div>
              <button
                type="button"
                onClick={handleToggleFavorite}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  job.isFavorite
                    ? 'bg-amber-400/20 text-amber-300'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${job.isFavorite ? 'fill-amber-300' : ''}`} />
                {job.isFavorite ? 'Đã thích' : 'Yêu thích'}
              </button>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-xl font-black text-white leading-snug">{job.title}</h1>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                  job.status === 'done'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : job.status === 'ready_to_render'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      : job.status === 'failed'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                        : 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                }`}
              >
                {job.status === 'done'
                  ? 'Hoàn tất'
                  : job.status === 'ready_to_render'
                    ? 'Chờ bạn duyệt'
                    : job.status === 'rendering'
                      ? `Đang dựng ${job.progress}%`
                      : job.status === 'failed'
                        ? 'Thất bại'
                        : 'Đang chuẩn bị'}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {previewStoryboard ? `${previewStoryboard.totalDurationSec}s` : job.config.lengthTier}
              </span>
              {previewStoryboard && (
                <>
                  <span>· AI: {previewStoryboard.aiEngine}</span>
                  <span>· Giọng: {previewStoryboard.voiceProvider}</span>
                </>
              )}
              {job.config.sourceUrl && (
                <a
                  href={job.config.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                >
                  Nguồn gốc <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {/* 5-Step Pipeline Progress Bar */}
            <div className="mt-5 grid grid-cols-5 gap-2">
              {PIPELINE_STEPS.map((st, idx) => {
                const isDone = job.status === 'done' || idx < activeStepIdx;
                const isCurrent = idx === activeStepIdx && job.status !== 'done';
                return (
                  <div
                    key={st.id}
                    className={`rounded-xl border px-2.5 py-2 text-center transition ${
                      isDone
                        ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                        : isCurrent
                          ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                          : 'border-white/5 bg-white/[0.02] text-slate-500'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase opacity-70">B{idx + 1}</div>
                    <div className="mt-0.5 text-[11px] font-semibold leading-tight">{st.label}</div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>{job.progressMessage}</span>
              <button
                type="button"
                onClick={() => setShowLogs((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1 text-sky-400 hover:underline"
              >
                Nhật ký pipeline ({job.logs.length})
                {showLogs ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>

            {showLogs && (
              <div className="mt-3 max-h-40 overflow-y-auto rounded-xl border border-white/10 bg-[#090b10] p-3 font-mono text-[11px] text-slate-300 space-y-1">
                {job.logs.map((l, i) => (
                  <div key={i}>
                    <span className="text-slate-500">
                      [{new Date(l.at).toLocaleTimeString('vi-VN')}]
                    </span>{' '}
                    <span className="text-sky-400">{l.step}</span>: {l.message}
                  </div>
                ))}
              </div>
            )}

            {job.error && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{job.error}</span>
              </div>
            )}
          </div>

          {/* Guardrails Report Card */}
          {previewStoryboard?.guardrails && (
            <div className="rounded-3xl border border-emerald-400/20 bg-emerald-950/15 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" /> Báo cáo Rào an toàn (Đúng người & Kiểm số liệu)
              </div>
              <ul className="mt-2 space-y-1 text-xs text-slate-300">
                {previewStoryboard.guardrails.notes.map((n, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> {n}
                  </li>
                ))}
              </ul>
              {previewStoryboard.guardrails.pronunciationApplied.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {previewStoryboard.guardrails.pronunciationApplied.map((p) => (
                    <span
                      key={p.from}
                      className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-200"
                    >
                      {p.from} ⇒ {p.to}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MÀN DUYỆT TRƯỚC KHI DỰNG (Review Storyboard Editor) */}
          {previewStoryboard && (
            <div className="rounded-3xl border border-white/12 bg-[#111520] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-white">
                    <Wand2 className="h-4 w-4 text-sky-400" /> Màn Duyệt & Chỉnh sửa Kịch bản (
                    {previewStoryboard.scenes.length} cảnh)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Mọi thay đổi cập nhật trực tiếp lên Live Preview bên trái trước khi kết xuất MP4.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditor((v) => !v)}
                  className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  {showEditor ? 'Thu gọn trình sửa' : 'Mở trình sửa cảnh'}
                </button>
              </div>

              {showEditor && draftStoryboard && (
                <div className="mt-4 space-y-4">
                  {/* Global Visual Style Controls */}
                  <div className="grid gap-3 rounded-2xl border border-white/10 bg-[#090b10] p-3.5 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Mẫu video</label>
                      <select
                        value={draftStoryboard.themeId}
                        onChange={(e) =>
                          setDraftStoryboard((prev) =>
                            prev ? { ...prev, themeId: e.target.value as ResolvedThemeId } : prev,
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#111520] px-2.5 py-1.5 text-xs text-white"
                      >
                        {Object.values(VIDEO_THEMES).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Bố cục Hook mở đầu</label>
                      <select
                        value={draftStoryboard.hookLayout}
                        onChange={(e) =>
                          setDraftStoryboard((prev) =>
                            prev ? { ...prev, hookLayout: e.target.value as HookLayoutId } : prev,
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#111520] px-2.5 py-1.5 text-xs text-white"
                      >
                        {HOOK_LAYOUTS.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Kiểu phụ đề</label>
                      <select
                        value={draftStoryboard.subtitleStyle}
                        onChange={(e) =>
                          setDraftStoryboard((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  subtitleStyle: e.target.value as Exclude<SubtitleStyleId, 'auto'>,
                                }
                              : prev,
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#111520] px-2.5 py-1.5 text-xs text-white"
                      >
                        {SUBTITLE_STYLES.filter((s) => s.id !== 'auto').map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Scene Cards */}
                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {draftStoryboard.scenes.map((scene, idx) => (
                      <div
                        key={scene.id}
                        className="rounded-2xl border border-white/10 bg-[#090b10] p-3.5"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                              Cảnh {idx + 1} · {scene.label}
                            </span>
                            <span className="text-[11px] text-slate-500">{scene.type}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-[11px] text-slate-400">
                              Thời lượng:
                              <input
                                type="number"
                                min={2}
                                max={20}
                                step={0.5}
                                value={scene.durationSec}
                                onChange={(e) =>
                                  updateScene(scene.id, {
                                    durationSec: Math.max(2, Number(e.target.value) || 4),
                                  })
                                }
                                className="w-14 rounded-lg border border-white/10 bg-[#111520] px-1.5 py-0.5 text-center text-xs text-white"
                              />
                              s
                            </label>
                            {draftStoryboard.scenes.length > 2 && (
                              <button
                                type="button"
                                onClick={() => removeScene(scene.id)}
                                className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                                title="Xóa cảnh"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {scene.headline !== undefined && (
                          <input
                            type="text"
                            value={scene.headline}
                            onChange={(e) => updateScene(scene.id, { headline: e.target.value })}
                            placeholder="Tiêu đề trên màn hình"
                            className="mb-2 w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-sky-400"
                          />
                        )}

                        <textarea
                          rows={2}
                          value={scene.narration}
                          onChange={(e) => updateScene(scene.id, { narration: e.target.value })}
                          placeholder="Lời đọc thuyết minh & phụ đề..."
                          className="w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-slate-200 outline-none focus:border-sky-400"
                        />

                        <input
                          type="text"
                          value={scene.imageUrl || ''}
                          onChange={(e) => updateScene(scene.id, { imageUrl: e.target.value })}
                          placeholder="Link ảnh minh họa (https://... hoặc /api/media/...)"
                          className="mt-2 w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-1.5 text-[11px] text-slate-300 outline-none focus:border-sky-400"
                        />
                      </div>
                    ))}
                  </div>

                  {actionError && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {actionError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      disabled={renderingAction || job.status === 'rendering'}
                      onClick={handleStartRender}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-violet-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/20 hover:brightness-110 disabled:opacity-50"
                    >
                      {renderingAction || job.status === 'rendering' ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Đang kết xuất MP4...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-white" /> Duyệt & Dựng video MP4 ngay
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PRIMARY ACTION FOOTER (Ready / Download / Upgrade 60s) */}
          <div className="rounded-3xl border border-white/12 bg-[#111520] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {job.status === 'done' ? '🎉 Video đã sẵn sàng!' : 'Thao tác nhanh'}
              </h3>
              {job.status === 'ready_to_render' && (
                <button
                  type="button"
                  onClick={handleStartRender}
                  disabled={renderingAction}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
                >
                  <Play className="h-3.5 w-3.5" /> Dựng MP4 ngay
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              {job.status === 'done' && job.outputVideoUrl ? (
                <a
                  href={`${job.outputVideoUrl}?download=1`}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition"
                >
                  <Download className="h-4 w-4" /> Tải xuống MP4
                </a>
              ) : null}

              {job.config.lengthTier === 's30' && (
                <button
                  type="button"
                  onClick={handleUpgrade60s}
                  disabled={upgrading60}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 transition"
                >
                  {upgrading60 ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Làm bản 60 giây đầy đủ hơn (4 credit · còn {account?.credits ?? '—'})
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                <Share2 className="h-3.5 w-3.5" />
                {copiedShare ? 'Đã sao chép link!' : 'Chia sẻ video'}
              </button>

              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Dán link khác
              </Link>
            </div>
          </div>

          {/* Daily 7:00 AM Auto-Video Hook Widget */}
          <div className="rounded-3xl border border-sky-400/20 bg-gradient-to-br from-sky-950/35 to-[#111520] p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
                <Bell className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-bold text-white">
                  Mỗi sáng 7:00, tự động làm sẵn 1 video từ tin nóng nhất cho bạn
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Chọn 1 chủ đề yêu thích (2 credit/ngày, tự bỏ qua nếu hết tín dụng).
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'breaking', label: 'Tin nóng' },
                      { id: 'tech', label: 'Công nghệ' },
                      { id: 'finance', label: 'Kinh tế – tài chính' },
                      { id: 'sports', label: 'Thể thao' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setDailyTopic(t.id);
                        setDailySaved(false);
                      }}
                      className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        dailyTopic === t.id
                          ? 'bg-sky-500 text-slate-950'
                          : 'border border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleEnableDaily}
                    className="ml-auto cursor-pointer rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-slate-200"
                  >
                    {dailySaved ? '✓ Đã bật 7:00 sáng' : 'Bật video mỗi sáng'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Free Tier Upgrade Offer Card */}
          {isFree && (
            <div className="rounded-3xl border border-amber-400/25 bg-gradient-to-r from-amber-950/30 via-[#111520] to-violet-950/30 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <Crown className="h-4 w-4" /> Gói Standard 299.000 ₫ + 30 credit thưởng
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Bỏ watermark (kể cả video đã tạo trong 7 ngày qua), xuất Full HD 1080p, mở khóa
                    Brand Kit logo/màu thương hiệu & video 90 giây.
                  </p>
                </div>
                <Link
                  href="/app/credits"
                  className="shrink-0 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 transition"
                >
                  Nâng gói Standard →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
