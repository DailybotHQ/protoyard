import type { APIRoute } from 'astro';
import { AREAS } from '@/data/areas';
import { withBase } from '@/lib/site';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      {
        areas: AREAS.map((a) => ({
          id: a.id,
          name: a.name,
          status: a.status,
          headline: a.headline,
          summary: a.summary,
          url: withBase(`/areas/${a.slug}/`),
          markdown: withBase(`/areas/${a.slug}.md`),
          quickstart: a.quickstart.commands,
        })),
      },
      null,
      2
    ),
    { headers: { 'content-type': 'application/json; charset=utf-8' } }
  );
