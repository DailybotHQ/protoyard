import type { Platform, RegistryEntry } from './types';

export const PLATFORM_LABEL: Record<Platform, string> = {
  desktop: 'Desktop',
  mobile: 'Mobile',
  responsive: 'Responsive',
};

export const STATUS_LABEL: Record<RegistryEntry['status'], string> = {
  draft: 'Draft',
  active: 'Active',
  ready: 'Ready',
  archived: 'Archived',
};

/** Initials fallback when a manifest declares no icon. */
export function monogram(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/);
  return ((words[0]?.[0] ?? '?') + (words[1]?.[0] ?? '')).toUpperCase();
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Where the header logo points: the website root when the gallery is built
 * inside the composed public site (`protoyard showcase --with-website` sets
 * PUBLIC_PROTOYARD_WEBSITE_URL to the site base), else null and the logo
 * stays on the gallery home. Only a same-site path (`/`, `/sub/`, never
 * `//host`) or an https URL counts, so a bad value never links off-site by
 * accident.
 */
export function websiteHomeUrl(
  raw: string | undefined = import.meta.env.PUBLIC_PROTOYARD_WEBSITE_URL
): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (value.startsWith('/')) {
    return !value.startsWith('//') && !/[\s\\"'<>`]/.test(value) ? value : null;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
