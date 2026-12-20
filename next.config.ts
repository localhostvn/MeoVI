import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: [
    '@remotion/bundler',
    '@remotion/renderer',
    'esbuild',
    'msedge-tts',
    'ws',
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
