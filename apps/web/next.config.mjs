import { config as loadEnv } from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Load env vars from the monorepo root .env so the same file feeds web + extension.
// Local apps/web/.env (if present) still wins because dotenv won't override existing keys.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(__dirname, '../../.env') });

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co' },
      { protocol: 'https', hostname: '*.supabase.in' },
    ],
  },
  experimental: {
    serverActions: { bodySizeLimit: '4mb' },
  },
  transpilePackages: ['@screencapture/shared'],
};

export default nextConfig;
