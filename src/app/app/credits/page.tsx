'use client';

import React, { useEffect, useState } from 'react';
import {
  Coins,
  Crown,
  Check,
  Gift,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { PLANS_CATALOG, type PlanDefinition } from '@/lib/catalog';
import type { AccountState } from '@/lib/types';

export default function CreditsPage() {
  const [account, setAccount] = useState<AccountState | null>(null);
  const [giftCode, setGiftCode] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<PlanDefinition | null>(null);

  const loadAccount = () => {
    fetch('/api/account', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setAccount(d.account))
      .catch(() => {});
  };

  useEffect(() => {
    loadAccount();
  }, []);

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    const res = await fetch('/api/account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'redeem_gift', code: giftCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
    } else {
      setAccount(data.account);
      setMessage(data.message);
      setGiftCode('');
    }
  }

  async function confirmPlanUpgrade(plan: PlanDefinition) {
    const res = await fetch('/api/account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upgrade', planId: plan.id }),
    });
    const data = await res.json();
    if (res.ok) {
      setAccount(data.account);
      setMessage(data.message);
      setCheckoutPlan(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl pb-14">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Tín dụng & Gói cước</h1>
          <p className="mt-1 text-sm text-slate-400">
            Công thức đơn giản: <strong>30s = 2 credit</strong> · <strong>60s = 4 credit</strong> ·{' '}
            <strong>90s = 6 credit</strong>. Thanh toán 1 lần qua VietQR, không tự gia hạn.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-sky-400/30 bg-sky-500/10 px-4 py-2.5">
          <Coins className="h-5 w-5 text-amber-300" />
          <div>
            <div className="text-xs text-slate-300">Số dư hiện tại</div>
            <div className="text-lg font-black text-white">
              {account?.credits ?? '—'} tín dụng
            </div>
          </div>
        </div>
      </div>

      {message && (
        <div className="mb-5 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-xs font-bold text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/15 px-4 py-3 text-xs font-bold text-rose-300">
          {error}
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLANS_CATALOG.map((plan) => {
          const isCurrent = account?.plan === plan.id;
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-3xl border p-5 ${
                plan.featured
                  ? 'border-sky-400 bg-gradient-to-b from-sky-950/40 to-[#111520] shadow-xl shadow-sky-500/10'
                  : 'border-white/10 bg-[#111520]'
              }`}
            >
              {plan.featured && (
                <span className="mb-2 inline-flex w-fit items-center gap-1 rounded-full bg-sky-500 px-2.5 py-0.5 text-[10px] font-black text-slate-950">
                  <Sparkles className="h-3 w-3" /> PHỔ BIẾN NHẤT
                </span>
              )}
              <div className="text-base font-black text-white">{plan.name}</div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-white">
                  {plan.priceVnd === 0
                    ? '0 ₫'
                    : `${plan.priceVnd.toLocaleString('vi-VN')} ₫`}
                </span>
                <span className="text-xs text-slate-400">/ {plan.durationDays} ngày</span>
              </div>

              <ul className="mt-4 flex-1 space-y-2 text-xs text-slate-300">
                {plan.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={plan.priceVnd === 0 || isCurrent}
                onClick={() => setCheckoutPlan(plan)}
                className={`mt-5 w-full rounded-xl py-2.5 text-xs font-bold transition ${
                  isCurrent
                    ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-300 cursor-default'
                    : plan.priceVnd === 0
                      ? 'border border-white/10 bg-white/5 text-slate-500 cursor-not-allowed'
                      : plan.featured
                        ? 'cursor-pointer bg-sky-400 text-slate-950 hover:bg-sky-300'
                        : 'cursor-pointer bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {isCurrent
                  ? 'Đang sử dụng'
                  : plan.priceVnd === 0
                    ? 'Gói mặc định'
                    : `Nâng cấp ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Gift Code + Transaction Ledger */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleRedeem}
          className="rounded-3xl border border-white/10 bg-[#111520] p-5 lg:col-span-5"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Gift className="h-4 w-4 text-amber-300" /> Nhập mã quà tặng
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Thử ngay mã demo <code className="rounded bg-white/10 px-1.5 py-0.5 text-sky-300">AINIUS50</code> để nhận +50 tín dụng miễn phí!
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={giftCode}
              onChange={(e) => setGiftCode(e.target.value)}
              placeholder="Nhập mã (VD: AINIUS50)"
              className="flex-1 rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white uppercase outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              Áp dụng
            </button>
          </div>
        </form>

        <div className="rounded-3xl border border-white/10 bg-[#111520] p-5 lg:col-span-7">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <Crown className="h-4 w-4 text-sky-400" /> Lịch sử giao dịch tín dụng
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-white/10 text-xs">
            {(account?.transactions || []).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-medium text-slate-200">{tx.reason}</div>
                  <div className="text-[11px] text-slate-500">
                    {new Date(tx.createdAt).toLocaleString('vi-VN')}
                  </div>
                </div>
                <span
                  className={`font-bold ${
                    tx.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {tx.delta >= 0 ? `+${tx.delta}` : tx.delta} credit
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Simulated VietQR Checkout Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#111520] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-black text-white">
                <QrCode className="h-5 w-5 text-sky-400" /> Thanh toán VietQR (Demo)
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Gói <strong>{checkoutPlan.name}</strong> —{' '}
              <strong className="text-white">
                {checkoutPlan.priceVnd.toLocaleString('vi-VN')} ₫
              </strong>{' '}
              (+{checkoutPlan.credits + checkoutPlan.firstBonusCredits} tín dụng). Bản local MVP cho
              phép kích hoạt thử ngay để trải nghiệm 1080p, bỏ watermark & Brand Kit.
            </p>
            <div className="my-5 flex flex-col items-center rounded-2xl border border-dashed border-sky-400/35 bg-[#090b10] p-5 text-center">
              <QrCode className="h-24 w-24 text-sky-400" />
              <div className="mt-2 text-[11px] text-slate-400">
                Tích hợp SePay / PayOS webhook khi triển khai production
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="flex-1 cursor-pointer rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-slate-300"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => confirmPlanUpgrade(checkoutPlan)}
                className="flex-1 cursor-pointer rounded-xl bg-sky-400 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
              >
                Xác nhận kích hoạt ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
