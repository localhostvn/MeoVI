import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ainius Studio — Dán link bài báo, ra video tin tức AI',
  description:
    'Hệ thống AI đa tác nhân chuyển bài báo, chủ đề và bài viết thành video tin tức ngắn 9:16 chuẩn broadcast.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen bg-[#090b10] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
