import type { APIRoute, GetStaticPaths } from 'astro';
import { AREAS, type Area } from '@/data/areas';
import { galleryPath } from '@/lib/site';
import { areaMarkdown } from '@/lib/twins';

export const getStaticPaths: GetStaticPaths = () =>
  AREAS.map((area) => ({ params: { slug: area.slug }, props: { area } }));

export const GET: APIRoute = ({ props }) =>
  new Response(
    areaMarkdown((props as { area: Area }).area, (g) => galleryPath(`docs/${g}/`)),
    {
      headers: { 'content-type': 'text/markdown; charset=utf-8' },
    }
  );
