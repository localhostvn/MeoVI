import { NextRequest, NextResponse } from 'next/server';
import { adjustCredits, getAccountState, upgradePlan } from '@/lib/db';
import type { PlanId } from '@/lib/types';

export async function GET() {
  return NextResponse.json({ account: getAccountState() });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action: 'upgrade' | 'redeem_gift';
      planId?: PlanId;
      code?: string;
    };

    if (body.action === 'upgrade' && body.planId) {
      const account = upgradePlan(body.planId, true);
      return NextResponse.json({ account, message: `Đã kích hoạt gói ${body.planId.toUpperCase()} thành công!` });
    }

    if (body.action === 'redeem_gift') {
      const code = (body.code || '').trim().toUpperCase();
      if (code === 'AINIUS50' || code === 'WELCOME20' || code === 'VIP100') {
        const amount = code === 'VIP100' ? 100 : code === 'AINIUS50' ? 50 : 20;
        const account = adjustCredits(amount, `Đổi mã quà tặng ${code}`);
        return NextResponse.json({ account, message: `Nhận thành công +${amount} tín dụng từ mã ${code}!` });
      }
      return NextResponse.json(
        { error: 'Mã quà tặng không hợp lệ (thử mã demo: AINIUS50 hoặc WELCOME20)' },
        { status: 400 },
      );
    }

    return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi cập nhật tài khoản';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
