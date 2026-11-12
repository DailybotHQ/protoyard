/**
 * Site-wide settings and pure helpers. Everything here is computed at build
 * time; nothing reads the browser.
 */

export const SITE_NAME = 'Protoyard';
export const REPO_URL = 'https://github.com/DailybotHQ/protoyard';
export const TEXULI_URL = 'https://texuli.com';

/** Prefix a site path with the configured base (`/` or `/sub/`). */
export function withBase(path: string, base: string = import.meta.env.BASE_URL): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('#')) return path;
  return b + path.replace(/^\/+/, '');
}

/**
 * The gallery path in the composed site. The gallery is a separate build
 * mounted under this path; the website only links to it.
 */
export function galleryPath(
  sub = '',
  raw: string | undefined = import.meta.env.PROTOYARD_GALLERY_PATH
): string {
  const root = normalizeDir(raw ?? '/gallery/');
  return withBase(`${root}${sub.replace(/^\/+/, '')}`);
}

function normalizeDir(path: string): string {
  const trimmed = path.trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? `${trimmed}/` : '';
}

export interface CloudCta {
  readonly href: string;
  readonly label: string;
}

/**
 * The header's Cloud button. It renders only when the build sets
 * PROTOYARD_CLOUD_URL to an https URL; anything else hides it, so forks and
 * self-hosted builds never send people to Protoyard Cloud.
 */
export function cloudCta(
  raw: string | undefined = import.meta.env.PROTOYARD_CLOUD_URL
): CloudCta | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  return { href: url.href, label: 'Sign in' };
}
