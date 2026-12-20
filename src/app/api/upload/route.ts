import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getStorageDir } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Thiếu file tải lên' }, { status: 400 });
    }
    const ext = path.extname(file.name) || '.png';
    const safeName = `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${ext}`;
    const targetPath = path.join(getStorageDir(), 'uploads', safeName);
    const bytes = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(targetPath, bytes);
    return NextResponse.json({ url: `/api/media/uploads/${safeName}` });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi tải ảnh';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
