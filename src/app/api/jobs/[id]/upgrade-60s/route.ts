import { NextRequest, NextResponse } from 'next/server';
import { getJob } from '@/lib/db';
import { createJobAndStart } from '@/lib/pipeline/queue';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const existing = getJob(id);
    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy job gốc' }, { status: 404 });
    }
    const newJob = createJobAndStart(
      {
        ...existing.config,
        lengthTier: 's60',
      },
      req.nextUrl.origin,
    );
    return NextResponse.json({ job: newJob }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể tạo bản 60 giây';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
