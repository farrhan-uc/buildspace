import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://buildspace-three-eosin.vercel.app';
  return ['/', '/visualizer'].map((path) => ({ url: new URL(path, origin).href }));
}
