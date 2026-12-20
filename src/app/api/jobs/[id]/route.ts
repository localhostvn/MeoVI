import { NextRequest, NextResponse } from 'next/server';
import { deleteJob, getJob, saveJob } from '@/lib/db';
import type { Storyboard } from '@/lib/types';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const job = getJob(id);
  if (!job) {
    return NextResponse.json({ error: 'Không tìm thấy job' }, { status: 404 });
  }
  return NextResponse.json({ job });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const job = getJob(id);
  if (!job) {
    return NextResponse.json({ error: 'Không tìm thấy job' }, { status: 404 });
  }
  const body = (await req.json()) as {
    isFavorite?: boolean;
    feedback?: 'publishable' | 'needs_work';
    storyboard?: Storyboard;
    title?: string;
  };

  if (typeof body.isFavorite === 'boolean') {
    job.isFavorite = body.isFavorite;
  }
  if (body.feedback === 'publishable' || body.feedback === 'needs_work') {
    job.feedback = body.feedback;
  }
  if (body.storyboard) {
    job.storyboard = body.storyboard;
    job.title = body.storyboard.title || job.title;
    job.durationSec = body.storyboard.totalDurationSec;
  }
  if (body.title) {
    job.title = body.title;
  }
  job.updatedAt = new Date().toISOString();
  saveJob(job);
  return NextResponse.json({ job });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const ok = deleteJob(id);
  if (!ok) {
    return NextResponse.json({ error: 'Không tìm thấy job' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
