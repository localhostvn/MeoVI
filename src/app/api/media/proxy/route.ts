import { NextRequest, NextResponse } from 'next/server';
import { fetchAndCacheExternalImage } from '@/lib/pipeline/images';

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get('url');
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
  }
  const result = await fetchAndCacheExternalImage(rawUrl);
  if (!result) {
    return NextResponse.json({ error: 'Unable to fetch image' }, { status: 502 });
  }
  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      'Content-Type': result.contentType,
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
