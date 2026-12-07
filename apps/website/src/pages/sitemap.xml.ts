import type { APIRoute } from 'astro';
import { AREAS } from '@/data/areas';
import { galleryPath, withBase } from '@/lib/site';

/** The website's own routes, plus the gallery's root. robots.txt also names the gallery's own sitemap. */
export const GET: APIRoute = ({ site }) => {
  if (!site) return new Response('', { status: 404 });
  const paths = [
    withBase('/'),
    withBase('/areas/'),
    ...AREAS.map((a) => withBase(`/areas/${a.slug}/`)),
    withBase('/cloud/'),
    withBase('/perf/'),
    galleryPath(),
  ];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    {
      headers: { 'content-type': 'application/xml; charset=utf-8' },
    }
  );
};
