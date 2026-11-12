import type { APIRoute } from 'astro';
import { galleryPath } from '@/lib/site';

export const GET: APIRoute = ({ site }) => {
  const lines = ['User-agent: *', 'Allow: /'];
  if (site) {
    // The gallery keeps its own sitemap under its mount; list both.
    lines.push(`Sitemap: ${new URL('sitemap.xml', site).href}`);
    lines.push(`Sitemap: ${new URL(galleryPath('sitemap.xml'), site).href}`);
  }
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
};
