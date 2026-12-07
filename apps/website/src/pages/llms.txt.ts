import type { APIRoute } from 'astro';
import { AREAS } from '@/data/areas';
import { withBase } from '@/lib/site';
import { llmsTxt } from '@/lib/twins';

export const GET: APIRoute = () =>
  new Response(
    llmsTxt(AREAS, (p) => withBase(p)),
    { headers: { 'content-type': 'text/plain; charset=utf-8' } }
  );
