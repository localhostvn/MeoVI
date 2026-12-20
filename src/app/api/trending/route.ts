import { NextResponse } from 'next/server';
import { fetchTrendingNews } from '@/lib/pipeline/scraper';

export async function GET() {
  const articles = await fetchTrendingNews();
  return NextResponse.json({ articles });
}
