import { galleryPath, withBase } from './site.ts';

/** Resolve a content link (`area:`, `gallery:`, `site:` or https) to an href. */
export function resolveLink(to: string): string {
  if (to.startsWith('area:')) {
    const [slug, hash] = to.slice(5).split('#');
    return withBase(`/areas/${slug}/`) + (hash ? `#${hash}` : '');
  }
  if (to.startsWith('gallery:')) return galleryPath(to.slice(8));
  if (to.startsWith('site:')) return withBase(to.slice(5));
  if (to.startsWith('https://')) return to;
  throw new Error(`Unsupported link: ${to}`);
}
