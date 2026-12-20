'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Star,
  Trash2,
  Film,
  Clock,
  Plus,
  ExternalLink,
} from 'lucide-react';
import type { JobRecord } from '@/lib/types';

export default function LibraryPage() {
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [days, setDays] = useState(0);

  const loadJobs = useCallback(async () => {
    const qs = new URLSearchParams();
    if (q.trim()) qs.set('q', q.trim());
    if (status !== 'all') qs.set('status', status);
    if (favoriteOnly) qs.set('favorite', 'true');
    if (days > 0) qs.set('days', String(days));

    const res = await fetch(`/api/jobs?${qs.toString()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setJobs(data.jobs || []);
    }
    setLoading(false);
  }, [q, status, favoriteOnly, days]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  async function toggleFavorite(job: JobRecord) {
    await fetch(`/api/jobs/${job.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFavorite: !job.isFavorite }),
    });
    void loadJobs();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
    void loadJobs();
  }

  return (
    <div className="mx-auto max-w-5xl pb-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Lịch sử video</h1>
          <p className="mt-1 text-sm text-slate-400">
            Quản lý toàn bộ video đã dựng, đang chờ duyệt hoặc đánh dấu yêu thích.
          </p>
        </div>
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" /> Tạo video mới
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2.5 rounded-2xl border border-white/10 bg-[#111520] p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo tiêu đề, link báo hoặc nội dung..."
            className="w-full rounded-xl border border-white/10 bg-[#090b10] py-2 pr-3 pl-9 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>

        <button
          type="button"
          onClick={() => setFavoriteOnly((v) => !v)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
            favoriteOnly
              ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
              : 'border-white/10 bg-[#090b10] text-slate-400'
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${favoriteOnly ? 'fill-amber-300' : ''}`} /> Yêu thích
        </button>

        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-slate-200"
        >
          <option value={0}>Mọi lúc</option>
          <option value={1}>Hôm nay</option>
          <option value={7}>7 ngày qua</option>
          <option value={30}>30 ngày qua</option>
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-slate-200"
        >
          <option value="all">Mọi trạng thái</option>
          <option value="done">Hoàn tất</option>
          <option value="ready_to_render">Chờ bạn duyệt</option>
          <option value="rendering">Đang dựng</option>
          <option value="failed">Thất bại</option>
        </select>
      </div>

      {/* Job List */}
      {loading ? (
        <div className="p-8 text-center text-sm text-slate-400">Đang tải danh sách...</div>
      ) : jobs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#111520]/60 p-12 text-center">
          <Film className="mx-auto h-10 w-10 text-slate-500" />
          <p className="mt-3 text-sm font-bold text-white">Chưa có video nào</p>
          <p className="mt-1 text-xs text-slate-400">
            Hãy dán 1 link bài báo hoặc chọn tin nóng hôm nay để tạo video đầu tiên của bạn.
          </p>
          <Link
            href="/app"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950"
          >
            <Plus className="h-4 w-4" /> Tạo video đầu tiên
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111520] p-4 hover:border-sky-400/30 transition"
            >
              <Link href={`/app/jobs/${job.id}`} className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      job.status === 'done'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : job.status === 'ready_to_render'
                          ? 'bg-amber-500/20 text-amber-300'
                          : job.status === 'failed'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {job.status === 'done'
                      ? 'Hoàn tất'
                      : job.status === 'ready_to_render'
                        ? 'Chờ duyệt'
                        : job.status === 'failed'
                          ? 'Thất bại'
                          : 'Đang xử lý'}
                  </span>
                  <span className="text-[11px] text-slate-500">{job.resolutionLabel}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="h-3 w-3" /> {job.durationSec ? `${job.durationSec}s` : job.config.lengthTier}
                  </span>
                </div>
                <div className="mt-1.5 truncate text-sm font-bold text-white hover:text-sky-300">
                  {job.title}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {new Date(job.createdAt).toLocaleString('vi-VN')} · {job.id}
                </div>
              </Link>

              <div className="flex items-center gap-2">
                <Link
                  href={`/app/jobs/${job.id}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Mở <ExternalLink className="h-3 w-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => toggleFavorite(job)}
                  className={`cursor-pointer rounded-xl p-2 transition ${
                    job.isFavorite ? 'text-amber-300 bg-amber-400/15' : 'text-slate-500 hover:bg-white/5'
                  }`}
                >
                  <Star className={`h-4 w-4 ${job.isFavorite ? 'fill-amber-300' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(job.id)}
                  className="cursor-pointer rounded-xl p-2 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
