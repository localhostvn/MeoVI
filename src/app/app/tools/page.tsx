'use client';

import React, { useEffect, useState } from 'react';
import {
  Cpu,
  LayoutGrid,
  Orbit,
  Lock,
  ShieldCheck,
  Sparkles,
  Check,
} from 'lucide-react';
import { AI_TOOLS_CATALOG, type AiToolDefinition } from '@/lib/catalog';

const GROUP_META: Record<
  AiToolDefinition['group'],
  { title: string; color: string; badge: string }
> = {
  core: { title: 'Lõi (Core)', color: 'text-sky-300', badge: 'bg-sky-500/15 border-sky-400/30' },
  safety: { title: 'Rào an toàn (Luôn bật)', color: 'text-emerald-300', badge: 'bg-emerald-500/15 border-emerald-400/30' },
  visual: { title: 'Hình ảnh', color: 'text-violet-300', badge: 'bg-violet-500/15 border-violet-400/30' },
  graphics: { title: 'Đồ hoạ chuyển động', color: 'text-amber-300', badge: 'bg-amber-500/15 border-amber-400/30' },
  motion: { title: 'Chuyển động & âm thanh', color: 'text-cyan-300', badge: 'bg-cyan-500/15 border-cyan-400/30' },
  coming_soon: { title: 'Sắp có', color: 'text-slate-400', badge: 'bg-white/5 border-white/10' },
};

export default function ToolsPage() {
  const [view, setView] = useState<'orbit' | 'list'>('orbit');
  const [enabled, setEnabled] = useState<string[]>(
    AI_TOOLS_CATALOG.filter((t) => t.defaultEnabled).map((t) => t.id),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((d) => {
        if (d.config?.enabledTools) setEnabled(d.config.enabledTools);
      })
      .catch(() => {});
  }, []);

  async function toggleTool(tool: AiToolDefinition) {
    if (tool.locked || tool.comingSoon) return;
    const next = enabled.includes(tool.id)
      ? enabled.filter((id) => id !== tool.id)
      : [...enabled, tool.id];
    setEnabled(next);
    setSaving(true);
    await fetch('/api/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabledTools: next }),
    }).catch(() => {});
    setSaving(false);
  }

  const activeTools = AI_TOOLS_CATALOG.filter((t) => !t.comingSoon);
  const enabledCount = activeTools.filter((t) => t.locked || enabled.includes(t.id)).length;

  return (
    <div className="mx-auto max-w-6xl pb-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Bộ công cụ — Bộ não Ainius</h1>
          <p className="mt-1 text-sm text-slate-400">
            Đang bật <span className="font-bold text-sky-300">{enabledCount}/{activeTools.length}</span>{' '}
            module AI. Hệ thống tự động chọn công cụ phù hợp cho từng cảnh trong video.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {saving && <span className="text-xs text-sky-400">Đang lưu...</span>}
          <div className="flex rounded-xl border border-white/10 bg-[#111520] p-1 text-xs">
            <button
              type="button"
              onClick={() => setView('orbit')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                view === 'orbit' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" /> Quỹ đạo
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                view === 'list' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Danh sách
            </button>
          </div>
        </div>
      </div>

      {/* Orbital Diagram View */}
      {view === 'orbit' && (
        <div className="mb-8 rounded-3xl border border-white/10 bg-[#111520] p-6">
          <div className="relative mx-auto flex min-h-[430px] max-w-4xl flex-col items-center justify-center">
            {/* Concentric decorative rings */}
            <div className="pointer-events-none absolute h-[240px] w-[240px] rounded-full border border-sky-400/20" />
            <div className="pointer-events-none absolute h-[380px] w-[380px] rounded-full border border-violet-400/15" />

            {/* Center AI Brain */}
            <div className="relative z-10 mb-6 flex h-32 w-32 flex-col items-center justify-center rounded-full border-2 border-sky-400/60 bg-gradient-to-br from-sky-500/25 via-blue-600/25 to-violet-600/35 text-center shadow-2xl shadow-sky-500/20">
              <Cpu className="h-8 w-8 text-sky-300" />
              <div className="mt-1 text-xs font-black text-white">Bộ não AI</div>
              <div className="text-[10px] text-sky-300">{enabledCount} công cụ</div>
            </div>

            {/* Orbital Group Pills */}
            <div className="relative z-10 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(['core', 'safety', 'visual', 'graphics', 'motion', 'coming_soon'] as const).map(
                (groupKey) => {
                  const groupTools = AI_TOOLS_CATALOG.filter((t) => t.group === groupKey);
                  const meta = GROUP_META[groupKey];
                  return (
                    <div
                      key={groupKey}
                      className="rounded-2xl border border-white/10 bg-[#090b10]/90 p-4 backdrop-blur"
                    >
                      <div className={`mb-2.5 flex items-center justify-between text-xs font-bold ${meta.color}`}>
                        <span>{meta.title}</span>
                        <span className="text-[11px] opacity-75">
                          {groupTools.filter((t) => t.locked || enabled.includes(t.id)).length}/
                          {groupTools.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {groupTools.map((tool) => {
                          const isOn = tool.locked || enabled.includes(tool.id);
                          return (
                            <button
                              key={tool.id}
                              type="button"
                              onClick={() => toggleTool(tool)}
                              disabled={tool.locked || tool.comingSoon}
                              title={tool.description}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                tool.comingSoon
                                  ? 'border-white/5 bg-white/[0.02] text-slate-500 cursor-not-allowed'
                                  : isOn
                                    ? `${meta.badge} text-white cursor-pointer`
                                    : 'border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/25 cursor-pointer'
                              }`}
                            >
                              {tool.locked ? (
                                <Lock className="h-2.5 w-2.5 opacity-80" />
                              ) : isOn ? (
                                <Check className="h-2.5 w-2.5" />
                              ) : null}
                              {tool.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </div>
        </div>
      )}

      {/* Detailed List View */}
      {view === 'list' && (
        <div className="space-y-6">
          {(['core', 'safety', 'visual', 'graphics', 'motion', 'coming_soon'] as const).map(
            (groupKey) => {
              const groupTools = AI_TOOLS_CATALOG.filter((t) => t.group === groupKey);
              const meta = GROUP_META[groupKey];
              return (
                <section
                  key={groupKey}
                  className="rounded-3xl border border-white/10 bg-[#111520] p-5"
                >
                  <div className="mb-4 flex items-center gap-2">
                    {groupKey === 'safety' ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-sky-400" />
                    )}
                    <h2 className={`text-sm font-bold ${meta.color}`}>{meta.title}</h2>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {groupTools.map((tool) => {
                      const isOn = tool.locked || enabled.includes(tool.id);
                      return (
                        <div
                          key={tool.id}
                          onClick={() => toggleTool(tool)}
                          className={`rounded-2xl border p-4 transition ${
                            tool.comingSoon
                              ? 'border-white/5 bg-[#090b10]/40 opacity-60 cursor-not-allowed'
                              : isOn
                                ? 'border-sky-400/35 bg-[#0b101b] cursor-pointer'
                                : 'border-white/10 bg-[#090b10] opacity-75 hover:opacity-100 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white">{tool.name}</span>
                            {tool.locked ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                <Lock className="h-2.5 w-2.5" /> Luôn bật
                              </span>
                            ) : tool.comingSoon ? (
                              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-400">
                                Sắp có
                              </span>
                            ) : (
                              <div
                                className={`h-5 w-9 rounded-full p-0.5 transition ${
                                  isOn ? 'bg-sky-500' : 'bg-white/15'
                                }`}
                              >
                                <div
                                  className={`h-4 w-4 rounded-full bg-white transition ${
                                    isOn ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </div>
                            )}
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-slate-400">
                            {tool.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            },
          )}
        </div>
      )}
    </div>
  );
}
