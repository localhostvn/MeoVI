import { NextRequest, NextResponse } from 'next/server';
import { triggerRenderFromReview } from '@/lib/pipeline/queue';
import type { Storyboard } from '@/lib/types';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    let storyboard: Storyboard | undefined;
    try {
      const body = (await req.json()) as { storyboard?: Storyboard };
      storyboard = body.storyboard;
    } catch {
      // empty body ok
    }
    const job = await triggerRenderFromReview(id, storyboard, req.nextUrl.origin);
    return NextResponse.json({ job });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể bắt đầu kết xuất';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
