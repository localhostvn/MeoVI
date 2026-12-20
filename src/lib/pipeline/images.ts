import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getStorageDir } from '../db';

function isValidPhotoUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  if (/(logo|icon|avatar|sprite|pixel|banner|badge|svg|gif|transparent|placeholder)/i.test(url)) {
    return false;
  }
  return true;
}

/**
 * Extracts crisp Vietnamese/English search keywords from an article title or topic.
 */
function buildSearchQuery(raw: string): string {
  const cleaned = raw
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[“”"'?!()[\]:;,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.split(' ').slice(0, 9).join(' ');
}

/**
 * Searches Bing Images public HTML for editorial photos (fast, supports Vietnamese queries well).
 */
async function searchBingImages(query: string, limit: number): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const url = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&qft=+filterui:imagesize-large+filterui:photo-photo&form=IRFLTR`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8',
      },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const matches = Array.from(html.matchAll(/murl&quot;:&quot;(https?:\/\/[^&]+?)&quot;/g));
    const found: string[] = [];
    for (const m of matches) {
      const candidate = m[1].replace(/\\u002f/g, '/').replace(/\\/g, '');
      if (isValidPhotoUrl(candidate) && !found.includes(candidate)) {
        found.push(candidate);
        if (found.length >= limit) break;
      }
    }
    return found;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fallback search via Wikimedia Commons API (clean, license-friendly editorial imagery).
 */
async function searchWikimediaImages(query: string, limit: number): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit + 4}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1280&format=json`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'AiniusStudio/1.0' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          { imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string; width?: number }> }
        >;
      };
    };
    const pages = Object.values(data.query?.pages || {});
    const urls: string[] = [];
    for (const p of pages) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      if (info.mime && !/^image\/(jpeg|png|webp)$/i.test(info.mime)) continue;
      if (info.width && info.width < 500) continue;
      const u = info.thumburl || info.url;
      if (u && isValidPhotoUrl(u) && !urls.includes(u)) {
        urls.push(u);
        if (urls.length >= limit) break;
      }
    }
    return urls;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Curated high-res editorial fallbacks by topic when completely offline.
 */
function getTopicFallbackImages(text: string): string[] {
  const lower = text.toLowerCase();
  if (/(vàng|chứng khoán|tài chính|ngân hàng|kinh tế|giá)/i.test(lower)) {
    return [
      'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=1080&q=80',
      'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1080&q=80',
      'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=1080&q=80',
    ];
  }
  if (/(ai|công nghệ|chip|phần mềm|robot|iphone|startup)/i.test(lower)) {
    return [
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1080&q=80',
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1080&q=80',
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1080&q=80',
    ];
  }
  if (/(bóng đá|thể thao|cầu thủ|tuyển|vđv)/i.test(lower)) {
    return [
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1080&q=80',
      'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?auto=format&fit=crop&w=1080&q=80',
    ];
  }
  return [
    'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1080&q=80',
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1080&q=80',
  ];
}

export async function searchWebImages(queryText: string, limit = 5): Promise<string[]> {
  const query = buildSearchQuery(queryText);
  if (!query) return [];

  const bing = await searchBingImages(query, limit);
  if (bing.length >= 2) return bing;

  const wiki = await searchWikimediaImages(query, limit);
  const combined = Array.from(new Set([...bing, ...wiki]));
  if (combined.length > 0) return combined.slice(0, limit);

  return getTopicFallbackImages(queryText).slice(0, limit);
}

/**
 * Wraps external image URLs with our local caching proxy so hotlink-protected
 * Vietnamese news CDNs always load reliably inside Remotion headless Chrome & browser.
 */
export function toProxiedImageUrl(rawUrl: string): string {
  if (!rawUrl || rawUrl.startsWith('/') || rawUrl.startsWith('data:')) {
    return rawUrl;
  }
  return `/api/media/proxy?url=${encodeURIComponent(rawUrl)}`;
}

export async function fetchAndCacheExternalImage(
  rawUrl: string,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const cacheDir = path.join(getStorageDir(), 'cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const hash = crypto.createHash('sha256').update(rawUrl).digest('hex').slice(0, 24);
  const metaPath = path.join(cacheDir, `${hash}.meta.json`);
  const binPath = path.join(cacheDir, `${hash}.bin`);

  if (fs.existsSync(metaPath) && fs.existsSync(binPath)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { contentType: string };
      return { buffer: fs.readFileSync(binPath), contentType: meta.contentType };
    } catch {
      // fall through
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const parsed = new URL(rawUrl);
    const res = await fetch(rawUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        Referer: `${parsed.origin}/`,
      },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 1000) return null;

    fs.writeFileSync(binPath, buffer);
    fs.writeFileSync(metaPath, JSON.stringify({ contentType }));
    return { buffer, contentType };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
