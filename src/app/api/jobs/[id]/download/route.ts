import fs from 'node:fs';
import { NextRequest, NextResponse } from 'next/server';
import { getJob } from '@/lib/db';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const job = getJob(id);
  if (!job || !job.outputVideoPath || !fs.existsSync(job.outputVideoPath)) {
    return NextResponse.json({ error: 'Video chưa được kết xuất' }, { status: 404 });
  }

  const stat = fs.statSync(job.outputVideoPath);
  const fileSize = stat.size;
  const isDownload = req.nextUrl.searchParams.get('download') === '1';
  const range = req.headers.get('range');

  const baseHeaders: Record<string, string> = {
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  };
  if (isDownload) {
    baseHeaders['Content-Disposition'] = `attachment; filename="ainius-${id}.mp4"`;
  }

  if (range) {
    const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
    const start = parseInt(startStr, 10);
    const end = endStr ? parseInt(endStr, 10) : fileSize - 1;
    const chunkSize = end - start + 1;
    const buffer = Buffer.alloc(chunkSize);
    const fd = fs.openSync(job.outputVideoPath, 'r');
    try {
      fs.readSync(fd, buffer, 0, chunkSize, start);
    } finally {
      fs.closeSync(fd);
    }
    return new NextResponse(buffer, {
      status: 206,
      headers: {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Content-Length': String(chunkSize),
      },
    });
  }

  const fileBuf = fs.readFileSync(job.outputVideoPath);
  return new NextResponse(fileBuf, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Content-Length': String(fileSize),
    },
  });
}
