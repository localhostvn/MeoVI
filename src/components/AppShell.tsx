'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sparkles,
  Plus,
  Cpu,
  Sliders,
  History,
  Coins,
  PanelLeftClose,
  PanelLeftOpen,
  KeyRound,
  Crown,
} from 'lucide-react';
import type { AccountState } from '@/lib/types';

const NAV_ITEMS = [
  { href: '/app', label: 'Tạo video', icon: Plus, exact: true },
  { href: '/app/tools', label: 'Bộ công cụ', icon: Cpu, exact: false },
  { href: '/app/config', label: 'Cấu hình', icon: Sliders, exact: false },
  { href: '/app/library', label: 'Lịch sử', icon: History, exact: false },
  { href: '/app/credits', label: 'Tín dụng', icon: Coins, exact: false },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [account, setAccount] = useState<AccountState | null>(null);

  useEffect(() => {
    let active = true;
    const loadAccount = () => {
      fetch('/api/account')
        .then((r) => r.json())
        .then((d) => {
          if (active && d.account) setAccount(d.account);
        })
        .catch(() => {});
    };
    loadAccount();
    const timer = setInterval(loadAccount, 12000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pathname]);

  const planLabel =
    account?.plan === 'standard'
      ? 'Standard'
      : account?.plan === 'pro'
        ? 'Pro'
        : account?.plan === 'advanced'
          ? 'Advanced'
          : 'Miễn phí';

  return (
    <div className="flex min-h-screen bg-[#090b10] text-slate-100">
      {/* Left Sidebar */}
      <aside
        className={`${
          collapsed ? 'w-[72px]' : 'w-[240px]'
        } sticky top-0 h-screen shrink-0 border-r border-white/10 bg-[#0d1017] transition-all duration-200 flex flex-col`}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-violet-600 shadow-lg shadow-sky-500/20">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <div className="font-bold tracking-tight text-white">Ainius Studio</div>
                <div className="text-[11px] text-sky-400/90 font-medium">AI News Video</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
            title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Account / Credits Box */}
        <div className="p-3 border-t border-white/10">
          {!collapsed ? (
            <Link
              href="/app/credits"
              className="block rounded-xl border border-white/10 bg-white/[0.03] p-3 hover:border-sky-400/40 transition"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                  <Crown className="h-3.5 w-3.5" /> Gói {planLabel}
                </span>
                <span className="text-sky-300 font-bold">
                  {account ? `${account.credits} credit` : '...'}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-500"
                  style={{
                    width: `${Math.min(100, ((account?.credits || 0) / 30) * 100)}%`,
                  }}
                />
              </div>
              <div className="mt-2 text-[11px] text-slate-400">
                Nâng Standard bỏ watermark & 1080p →
              </div>
            </Link>
          ) : (
            <Link
              href="/app/credits"
              className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] py-2 text-xs font-bold text-sky-300"
              title="Tín dụng"
            >
              <Coins className="h-4 w-4 mb-0.5 text-amber-300" />
              {account?.credits ?? '-'}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/10 bg-[#090b10]/85 px-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition"
            >
              <Plus className="h-4 w-4" /> Tạo video mới
            </Link>
            <Link
              href="/app/config?tab=api"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 transition"
            >
              <KeyRound className="h-3.5 w-3.5 text-sky-400" /> Kết nối AI Keys
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/app/credits"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold hover:border-sky-400/40 transition"
            >
              <Coins className="h-3.5 w-3.5 text-amber-300" />
              <span className="text-white">{account?.credits ?? '—'} tín dụng</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                {planLabel}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
