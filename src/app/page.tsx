'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  ArrowRight,
  Link2,
  MessageSquareText,
  FileText,
  ShieldCheck,
  Film,
  Mic,
  Wand2,
  Layers,
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'url' | 'topic' | 'text'>('url');
  const [input, setInput] = useState('');

  const handleQuickStart = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    qs.set('mode', mode);
    if (input.trim()) qs.set('q', input.trim());
    router.push(`/app?${qs.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090b10]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-violet-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">Ainius Studio</span>
            <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
              Local MVP
            </span>
          </div>
          <nav className="flex items-center gap-5 text-sm text-slate-300">
            <Link href="/app/tools" className="hover:text-white transition">
              Bộ công cụ
            </Link>
            <Link href="/app/credits" className="hover:text-white transition">
              Bảng giá
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition"
            >
              Mở Studio <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-6 pt-20 pb-16">
        <div
          className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-96 max-w-3xl rounded-full opacity-25 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.6) 0%, rgba(168,85,247,0.35) 55%, transparent 100%)',
          }}
        />
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-sky-300">
            <Sparkles className="h-3.5 w-3.5" /> Multi-Agent AI · Remotion Broadcast Renderer · Tự động kiểm chứng số liệu
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl leading-[1.12]">
            Dán link bài báo,{' '}
            <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
              ra video tin tức
            </span>{' '}
            trong 3 phút
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-slate-400 sm:text-lg">
            Biến bài báo, chủ đề nóng hoặc bài đăng mạng xã hội thành video dọc 9:16 chuẩn
            TikTok / Shorts / Reels: tự viết kịch bản, tô sáng trích dẫn bài báo, đồ họa số liệu,
            giọng đọc tiếng Việt & phụ đề khớp từng từ.
          </p>

          {/* Hero Quick Input */}
          <form
            onSubmit={handleQuickStart}
            className="mx-auto mt-10 max-w-3xl rounded-2xl border border-white/15 bg-[#111520] p-4 shadow-2xl shadow-black/50 text-left"
          >
            <div className="mb-3 flex flex-wrap gap-2">
              {[
                { id: 'url', label: 'Link bài báo → video', icon: Link2 },
                { id: 'topic', label: 'Chủ đề → video', icon: MessageSquareText },
                { id: 'text', label: 'Bài viết → video', icon: FileText },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMode(tab.id as 'url' | 'topic' | 'text')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      mode === tab.id
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === 'url'
                    ? 'Dán link VnExpress, Kenh14, CafeF, Tuổi Trẻ...'
                    : mode === 'topic'
                      ? 'Ví dụ: Giá vàng hôm nay biến động mạnh vì sao?'
                      : 'Dán nội dung bài viết bạn muốn chuyển thành video...'
                }
                className="flex-1 rounded-xl border border-white/10 bg-[#090b10] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-6 py-3 text-sm font-bold text-slate-950 hover:brightness-110 transition cursor-pointer"
              >
                Tạo video ngay <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Feature Highlights */}
          <div className="mt-14 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Rào an toàn 2 lớp',
                desc: 'Kiểm chứng số liệu với bài gốc & lọc ảnh khớp bối cảnh trước khi dựng.',
              },
              {
                icon: Layers,
                title: '9 loại cảnh đồ họa',
                desc: 'Tô chữ bài báo, Con số nổi bật, Biểu đồ, Danh sách, Dòng thời gian, So sánh.',
              },
              {
                icon: Mic,
                title: 'Giọng đọc & Phát âm VN',
                desc: 'Từ điển viết tắt TPHCM, CSGT, BHXH... chuẩn xác mà vẫn giữ nguyên chữ phụ đề.',
              },
              {
                icon: Film,
                title: 'Màn Duyệt & Render MP4',
                desc: 'Xem trước trực tiếp trên trình duyệt, sửa lời từng cảnh rồi xuất file MP4 H.264.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-white/10 bg-[#111520]/80 p-5"
                >
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-white text-sm">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{f.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-10">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300"
            >
              <Wand2 className="h-4 w-4" /> Vào thẳng Studio tạo video (có sẵn Tin nóng hôm nay) →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
