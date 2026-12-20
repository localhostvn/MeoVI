'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles,
  Link2,
  MessageSquareText,
  FileText,
  ImagePlus,
  Globe,
  Eye,
  Clock,
  Sliders,
  Flame,
  ArrowRight,
  Lock,
  Loader2,
  X,
} from 'lucide-react';
import {
  BGM_CATALOG,
  CREDIT_COST,
  SUBTITLE_STYLES,
  VIDEO_THEMES,
  VOICE_CATALOG,
} from '@/lib/catalog';
import type {
  AccountState,
  AspectRatio,
  InputMode,
  LengthTier,
  OutputLang,
  SfxLevel,
  SubtitleStyleId,
  ThemeId,
  TrendingArticle,
} from '@/lib/types';

function StudioCreateInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [inputMode, setInputMode] = useState<InputMode>(
    (searchParams.get('mode') as InputMode) || 'url',
  );
  const [rawInput, setRawInput] = useState(searchParams.get('q') || '');
  const [lengthTier, setLengthTier] = useState<LengthTier>('s30');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [outputLang, setOutputLang] = useState<OutputLang>('vi');
  const [reviewBeforeRender, setReviewBeforeRender] = useState(true);
  const [themeId, setThemeId] = useState<ThemeId>('auto');
  const [voiceId, setVoiceId] = useState('auto');
  const [bgmId, setBgmId] = useState('auto');
  const [subtitleStyleId, setSubtitleStyleId] = useState<SubtitleStyleId>('auto');
  const [sfxLevel, setSfxLevel] = useState<SfxLevel>('normal');
  const [webImageSearch, setWebImageSearch] = useState(true);
  const [customBrief, setCustomBrief] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);

  const [account, setAccount] = useState<AccountState | null>(null);
  const [trending, setTrending] = useState<TrendingArticle[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/account')
      .then((r) => r.json())
      .then((d) => setAccount(d.account))
      .catch(() => {});
    fetch('/api/trending')
      .then((r) => r.json())
      .then((d) => setTrending(d.articles || []))
      .catch(() => {});
  }, []);

  const cost = CREDIT_COST[lengthTier];
  const isFree = !account || account.plan === 'free';

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    for (const file of Array.from(files).slice(0, 5)) {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (res.ok) {
        const data = await res.json();
        if (data.url) setUploadedImages((prev) => [...prev, data.url]);
      }
    }
    e.target.value = '';
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!rawInput.trim()) {
      setError('Vui lòng dán link bài báo, nhập chủ đề hoặc chọn một tin nóng bên dưới.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputMode,
          rawInput,
          lengthTier,
          aspectRatio,
          outputLang,
          reviewBeforeRender,
          themeId,
          voiceId,
          bgmId,
          subtitleStyleId,
          sfxLevel,
          webImageSearch,
          customBrief: customBrief.trim() || undefined,
          uploadedImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Không thể khởi tạo job');
        setSubmitting(false);
        return;
      }
      router.push(`/app/jobs/${data.job.id}`);
    } catch {
      setError('Lỗi kết nối tới server');
      setSubmitting(false);
    }
  }

  function pickTrendingArticle(article: TrendingArticle) {
    setInputMode('text');
    setRawInput(`${article.title}\n\n${article.summary}\n\nNguồn: ${article.source} (${article.url})`);
    if (article.imageUrl && !uploadedImages.includes(article.imageUrl)) {
      setUploadedImages([article.imageUrl]);
    }
    setError(null);
  }

  return (
    <div className="mx-auto max-w-4xl pb-16">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-black tracking-tight text-white">
          Hôm nay bạn kể tin gì?
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Dán link bài báo, nhập chủ đề hoặc chọn tin nóng — hệ thống đa tác nhân AI sẽ lo từ kịch
          bản, kiểm chứng số liệu đến dựng video MP4.
        </p>
      </div>

      {/* Main Studio Input Card */}
      <form
        onSubmit={handleCreate}
        className="rounded-3xl border border-white/12 bg-[#111520] p-5 shadow-2xl shadow-black/40"
      >
        {/* Mode Tabs */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'url', label: 'Link bài báo', icon: Link2 },
              { id: 'topic', label: 'Chủ đề tự do', icon: MessageSquareText },
              { id: 'text', label: 'Dán bài viết / MXH', icon: FileText },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInputMode(tab.id as InputMode)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    inputMode === tab.id
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {tab.label}
                </button>
              );
            })}
          </div>

          <Link
            href="/app/tools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-sky-400/40 hover:text-white transition"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-400" /> Bộ công cụ AI
          </Link>
        </div>

        {/* Prompt Textarea */}
        <textarea
          rows={inputMode === 'text' ? 5 : 3}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder={
            inputMode === 'url'
              ? 'Dán link bài báo (VnExpress, Kenh14, Tuổi Trẻ, Dân trí, CafeF...)'
              : inputMode === 'topic'
                ? 'Nhập chủ đề bạn muốn làm bản tin, ví dụ: "Giá vàng hôm nay vì sao biến động mạnh?"'
                : 'Dán toàn bộ nội dung bài báo hoặc bài đăng mạng xã hội vào đây...'
          }
          className="w-full resize-none rounded-2xl border border-white/10 bg-[#090b10] p-4 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-400 transition"
        />

        {/* Uploaded Images Preview */}
        {uploadedImages.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {uploadedImages.map((url, idx) => (
              <div
                key={`${url}_${idx}`}
                className="group relative h-14 w-14 overflow-hidden rounded-xl border border-white/15"
              >
                <img src={url} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    setUploadedImages((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="absolute top-0.5 right-0.5 rounded-full bg-black/80 p-0.5 text-white opacity-0 group-hover:opacity-100 transition"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Quick Controls Row */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 transition">
            <ImagePlus className="h-3.5 w-3.5 text-sky-400" />
            Thêm ảnh
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => setWebImageSearch((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              webImageSearch
                ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-white/[0.04] text-slate-400'
            }`}
          >
            <Globe className="h-3.5 w-3.5" /> Tìm ảnh web: {webImageSearch ? 'Bật' : 'Tắt'}
          </button>

          <button
            type="button"
            onClick={() => setReviewBeforeRender((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              reviewBeforeRender
                ? 'border-sky-400/35 bg-sky-500/15 text-sky-300'
                : 'border-white/10 bg-white/[0.04] text-slate-400'
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> Duyệt trước khi dựng:{' '}
            {reviewBeforeRender ? 'Bật' : 'Tắt'}
          </button>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 transition"
          >
            <Sliders className="h-3.5 w-3.5" /> {showAdvanced ? 'Ẩn tùy chọn' : 'Tùy chọn sâu'}
          </button>
        </div>

        {/* Length Tier + Aspect Ratio Row */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Clock className="h-3.5 w-3.5" /> Độ dài video
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 's30', label: '30 giây', sub: '2 credit', locked: false },
                  { id: 's60', label: '60 giây', sub: '4 credit', locked: false },
                  { id: 's90', label: '90 giây', sub: '6 credit', locked: isFree },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={opt.locked}
                  onClick={() => setLengthTier(opt.id)}
                  className={`rounded-xl border px-2 py-2 text-center transition ${
                    lengthTier === opt.id
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : opt.locked
                        ? 'border-white/5 bg-white/[0.02] text-slate-500 cursor-not-allowed'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-xs font-bold">
                    {opt.locked && <Lock className="h-3 w-3 text-amber-400" />}
                    {opt.label}
                  </div>
                  <div className="text-[10px] text-slate-400">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-3">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Tỉ lệ khung hình
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: '9:16', label: '9:16', sub: 'TikTok' },
                  { id: '16:9', label: '16:9', sub: 'YouTube' },
                  { id: '1:1', label: '1:1', sub: 'Vuông' },
                  { id: '3:4', label: '3:4', sub: 'Feed' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setAspectRatio(r.id)}
                  className={`rounded-xl border px-2 py-2 text-center transition cursor-pointer ${
                    aspectRatio === r.id
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-bold">{r.label}</div>
                  <div className="text-[10px] text-slate-400">{r.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Advanced Selectors */}
        {showAdvanced && (
          <div className="mt-4 grid gap-3 rounded-2xl border border-white/10 bg-[#0b0e15] p-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Mẫu video (Theme)
              </label>
              <select
                value={themeId}
                onChange={(e) => setThemeId(e.target.value as ThemeId)}
                className="w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              >
                <option value="auto">✨ AI chọn theo chủ đề</option>
                {Object.values(VIDEO_THEMES).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.tag})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Giọng đọc
              </label>
              <select
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              >
                {VOICE_CATALOG.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Kiểu phụ đề
              </label>
              <select
                value={subtitleStyleId}
                onChange={(e) => setSubtitleStyleId(e.target.value as SubtitleStyleId)}
                className="w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              >
                {SUBTITLE_STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Nhạc nền
              </label>
              <select
                value={bgmId}
                onChange={(e) => setBgmId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              >
                {BGM_CATALOG.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Hiệu ứng âm thanh (SFX)
              </label>
              <select
                value={sfxLevel}
                onChange={(e) => setSfxLevel(e.target.value as SfxLevel)}
                className="w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              >
                <option value="off">Tắt</option>
                <option value="light">Nhẹ</option>
                <option value="normal">Chuẩn</option>
                <option value="strong">Mạnh</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Ngôn ngữ đầu ra
              </label>
              <select
                value={outputLang}
                onChange={(e) => setOutputLang(e.target.value as OutputLang)}
                className="w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              >
                <option value="vi">Tiếng Việt</option>
                <option value="en">English</option>
                <option value="de">Deutsch</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Dặn thêm riêng cho video này (tùy chọn)
              </label>
              <input
                type="text"
                value={customBrief}
                onChange={(e) => setCustomBrief(e.target.value)}
                placeholder="Ví dụ: Nhấn mạnh góc nhìn người tiêu dùng, mở đầu bằng câu hỏi gây sốc..."
                className="w-full rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-400"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300">
            {error}
          </div>
        )}

        {/* Credit Estimator & Submit Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="text-xs text-slate-400">
            Chi phí: <span className="font-bold text-white">{cost} tín dụng</span> · Bạn còn{' '}
            <span className="font-bold text-sky-300">{account?.credits ?? '—'}</span> ·{' '}
            {isFree ? (
              <Link href="/app/credits" className="text-amber-300 hover:underline">
                720p có watermark · Nâng Standard 1080p →
              </Link>
            ) : (
              <span className="text-emerald-300 font-semibold">Full HD 1080p · Không watermark</span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-violet-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/20 hover:brightness-110 disabled:opacity-60 transition"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang khởi tạo...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Tạo video ({cost} credit)
              </>
            )}
          </button>
        </div>
      </form>

      {/* Live Trending News Feed */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-400" />
            <h2 className="text-base font-bold text-white">Tin nóng hôm nay — Chọn 1 chạm</h2>
          </div>
          <span className="text-xs text-slate-400">Tự điền nội dung & ảnh minh họa</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {trending.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => pickTrendingArticle(article)}
              className="group flex cursor-pointer items-start gap-3.5 rounded-2xl border border-white/10 bg-[#111520] p-3.5 text-left hover:border-sky-400/40 hover:bg-[#151b2a] transition"
            >
              <img
                src={article.imageUrl}
                alt=""
                className="h-20 w-20 shrink-0 rounded-xl object-cover bg-slate-800"
              />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2 text-[11px]">
                  <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-300">
                    {article.source}
                  </span>
                  <span className="text-slate-500">{article.publishedLabel}</span>
                </div>
                <div className="line-clamp-2 text-sm font-semibold text-slate-100 group-hover:text-sky-300 transition">
                  {article.title}
                </div>
                <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-sky-400">
                  Dùng tin này <ArrowRight className="h-3 w-3" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function StudioCreatePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-400">Đang tải Studio...</div>}>
      <StudioCreateInner />
    </Suspense>
  );
}
