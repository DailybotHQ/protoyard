import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { listFiles } from './checksum.ts';
import { CliError } from './output.ts';
import { SHOWCASE_MARKER } from './output-guard.ts';
import { REVIEW_ROUTES_FILE, REVIEW_WORKER_FILE } from './review-worker.ts';

/**
 * The composed public site (`protoyard showcase --with-website`): the
 * narrative website (`apps/website`) at `<base>` and the whole showcase (the
 * gallery, its demos, the player and the shared avatars) under
 * `<base>gallery/`. Every page the gallery used to serve at the site root
 * gets a static redirect page at its old path and a 301 rule in the
 * Cloudflare Pages `_redirects` file (ADR-048).
 *
 * Only this repository has the website: it is private and never published,
 * so a consumer workspace never composes it, and `protoyard gallery` keeps
 * serving its own workspace browser at `/`.
 */

/** The folder (and path segment) the gallery lives under in the composed site. */
export const COMPOSED_GALLERY_DIR = 'gallery';

/** Cloudflare Pages limits for `_redirects`: static and dynamic (splat) rules. */
export const CLOUDFLARE_REDIRECT_LIMITS = { static: 2000, dynamic: 100 } as const;

export interface ShowcaseLayout {
  /** Public base of the whole site, `/` or `/sub/`. */
  base: string;
  /** Public base of the gallery: `base` alone, or `<base>gallery/` when composed. */
  galleryBase: string;
  /** Site-relative folder of the gallery: `''`, or `gallery/` when composed. */
  galleryDir: string;
  /** Where the gallery's header logo points back to (the website root), when composed. */
  websiteUrl?: string;
}

/** Where everything goes; without the website it is exactly the plain showcase. */
export function showcaseLayout(base: string, withWebsite: boolean): ShowcaseLayout {
  if (!withWebsite) return { base, galleryBase: base, galleryDir: '' };
  const galleryDir = `${COMPOSED_GALLERY_DIR}/`;
  return { base, galleryBase: `${base}${galleryDir}`, galleryDir, websiteUrl: base };
}

/**
 * The website app (`apps/website`) in this repository, or a `not_found`
 * CliError: the composed site only builds from the Protoyard repository.
 */
export function requireWebsiteDir(root: string): string {
  const dir = join(root, 'apps', 'website');
  try {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { name?: unknown };
    if (pkg.name === '@protoyard/website' && existsSync(join(dir, 'astro.config.mjs'))) {
      return realpathSync(dir);
    }
  } catch {
    // fall through to the error below
  }
  throw new CliError('not_found', '--with-website needs the Protoyard website (apps/website).', {
    hint: 'The website is private to the Protoyard repository; run the showcase without --with-website elsewhere.',
  });
}

/** One folder name in a redirected path: what Astro emits for routes and slugs. */
const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Trees that are not gallery pages: build output, demos, the player and avatars. */
const NOT_PAGES = /^(?:_astro|player|avatars)(?:\/|$)|^[pt]\/[^/]+\/app(?:\/|$)/;

/**
 * The gallery's public pages, as site-relative folders (`marketplace/`,
 * `docs/quickstart/`, `p/crm-demo/compare/`), from the file list of its
 * build (POSIX paths relative to the gallery output). The root page is the
 * website's now, 404.html is not a page anyone links to, and anything that
 * is not a `<folder>/index.html` page or has an unexpected character in a
 * segment is left out, so every rule written from this list is well-formed.
 */
export function galleryRedirectPaths(files: readonly string[]): string[] {
  const pages = new Set<string>();
  for (const file of files) {
    if (!file.endsWith('/index.html')) continue;
    const folder = file.slice(0, -'index.html'.length);
    if (NOT_PAGES.test(folder)) continue;
    const segments = folder.slice(0, -1).split('/');
    if (!segments.every((segment) => SAFE_SEGMENT.test(segment))) continue;
    // A gallery route under /gallery/ would be overwritten by its own redirect
    // page in the composed site, so it is refused rather than clobbered.
    if (segments[0] === COMPOSED_GALLERY_DIR) {
      throw new Error(
        `gallery page "${folder}" collides with the composed site's /${COMPOSED_GALLERY_DIR}/ mount: rename the route`
      );
    }
    pages.add(folder);
  }
  return [...pages].sort();
}

export interface ShowcaseRedirect {
  /** Old public path, root-relative, e.g. `/marketplace/`. */
  from: string;
  /** New public path in the gallery, root-relative, e.g. `/gallery/marketplace/`. */
  to: string;
}

/**
 * A same-site, root-relative path: starts with one `/`, never `//` (a
 * protocol-relative URL), and has no backslash, whitespace, quote, angle
 * bracket or scheme. Every redirect target must pass it (no open redirect).
 */
export function isSameSitePath(path: string): boolean {
  return (
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !/[\s\\"'<>`]/.test(path) &&
    !/^\/[^/]*:/.test(path) &&
    path.split('/').every((segment) => segment !== '..' && segment !== '.')
  );
}

/** Old path → gallery path for every page folder, refusing anything not same-site. */
export function showcaseRedirects(
  folders: readonly string[],
  layout: Pick<ShowcaseLayout, 'base' | 'galleryBase'>
): ShowcaseRedirect[] {
  return folders.map((folder) => {
    const redirect = { from: `${layout.base}${folder}`, to: `${layout.galleryBase}${folder}` };
    if (!isSameSitePath(redirect.from) || !isSameSitePath(redirect.to)) {
      throw new CliError('validation', `Refusing a redirect that leaves the site: ${folder}`);
    }
    return redirect;
  });
}

/** A splat rule for a whole tree, e.g. `/p/*` → `/gallery/p/:splat` (bundled demos). */
export function showcaseSplatRedirect(
  prefix: string,
  layout: Pick<ShowcaseLayout, 'base' | 'galleryBase'>
): ShowcaseRedirect {
  if (!SAFE_SEGMENT.test(prefix)) throw new CliError('validation', `Bad redirect prefix ${prefix}`);
  return { from: `${layout.base}${prefix}/*`, to: `${layout.galleryBase}${prefix}/:splat` };
}

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

/**
 * The static fallback page at an old path: a meta refresh, a canonical link
 * and a visible link, `noindex`. A two-line script keeps the query and the
 * fragment (a `/play/#bp=…` share link carries its blueprint there), which a
 * meta refresh drops; without JavaScript the meta refresh still lands on the
 * page itself. `site` makes the canonical link absolute.
 */
export function redirectPageHtml(redirect: ShowcaseRedirect, site?: string): string {
  if (!isSameSitePath(redirect.to)) {
    throw new CliError('validation', `Refusing a redirect that leaves the site: ${redirect.to}`);
  }
  const target = escapeHtml(redirect.to);
  const canonical = escapeHtml(site ? new URL(redirect.to, site).href : redirect.to);
  // JSON.stringify plus `<` escaping keeps the literal inert inside <script>.
  const literal = JSON.stringify(redirect.to).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Moved to the Protoyard gallery</title>
    <meta name="robots" content="noindex" />
    <meta http-equiv="refresh" content="0; url=${target}" />
    <link rel="canonical" href="${canonical}" />
    <script>location.replace(${literal} + location.search + location.hash);</script>
  </head>
  <body>
    <p>This page moved to <a href="${target}">${target}</a>.</p>
  </body>
</html>
`;
}

/**
 * The Cloudflare Pages `_redirects` file: one `from to 301` line per rule,
 * static rules before splats (the first match wins). `prefix` keeps the
 * website's own rules first when it ships a `_redirects` file.
 */
export function cloudflareRedirectsFile(
  rules: readonly ShowcaseRedirect[],
  splats: readonly ShowcaseRedirect[] = [],
  prefix = ''
): string {
  const lines = [...rules, ...splats].map((rule) => {
    if (!isSameSitePath(rule.from) || !isSameSitePath(rule.to)) {
      throw new CliError('validation', `Refusing a redirect that leaves the site: ${rule.to}`);
    }
    return `${rule.from} ${rule.to} 301`;
  });
  const head = prefix.trim();
  return `${[
    head,
    '# Generated by `protoyard showcase --with-website`: the gallery moved under /gallery/.',
    ...lines,
  ]
    .filter(Boolean)
    .join('\n')}\n`;
}

export interface WebsiteMerge {
  /** Site-relative POSIX paths of every file the website build emitted. */
  files: string[];
  /** The website's own `_redirects` rules, kept ahead of the generated ones. */
  redirectsPrefix: string;
}

/** Files only the showcase writes at the site root. */
const RESERVED_ROOT_FILES = new Set([SHOWCASE_MARKER, REVIEW_WORKER_FILE, REVIEW_ROUTES_FILE]);

/**
 * Copies the website build into the site root. Nothing is overwritten: a
 * website file under `gallery/`, at a reserved root file, or at any path the
 * showcase already wrote is a collision and stops the build. `_headers` is
 * the one file both may write; the website's rules go first. Its
 * `_redirects` is returned to be prepended to the generated file.
 */
export async function mergeWebsiteBuild(
  websiteOut: string,
  siteDir: string,
  layout: Pick<ShowcaseLayout, 'galleryDir'>
): Promise<WebsiteMerge> {
  if (!existsSync(join(websiteOut, 'index.html'))) {
    throw new CliError('validation', 'The website build did not emit index.html.');
  }
  const files = (await listFiles(websiteOut)).map((file) =>
    relative(websiteOut, file).split(sep).join('/')
  );
  const collisions = files.filter(
    (path) =>
      (layout.galleryDir && path.startsWith(layout.galleryDir)) ||
      RESERVED_ROOT_FILES.has(path) ||
      (path !== '_headers' && path !== '_redirects' && existsSync(join(siteDir, path)))
  );
  if (collisions.length > 0) {
    throw new CliError(
      'validation',
      `The website build collides with the showcase at ${collisions.slice(0, 5).join(', ')}${collisions.length > 5 ? ` (+${collisions.length - 5} more)` : ''}.`,
      { hint: 'The website owns the site root except gallery/; move those files.' }
    );
  }
  let redirectsPrefix = '';
  for (const path of files) {
    const source = join(websiteOut, ...path.split('/'));
    const target = join(siteDir, ...path.split('/'));
    if (path === '_redirects') {
      redirectsPrefix = await readFile(source, 'utf8');
      continue;
    }
    if (path === '_headers' && existsSync(target)) {
      const ours = await readFile(target, 'utf8');
      const theirs = await readFile(source, 'utf8');
      await writeFile(target, `${[theirs.trim(), ours.trim()].filter(Boolean).join('\n\n')}\n`);
      continue;
    }
    await mkdir(dirname(target), { recursive: true });
    await copyFile(source, target);
  }
  return { files, redirectsPrefix };
}

export interface WrittenRedirects {
  /** Pages redirected (a static page and a 301 rule each). */
  pages: ShowcaseRedirect[];
  /** Tree rules (`/p/*`, `/t/*`, `/player/*`) that keep demo deep links working. */
  splats: ShowcaseRedirect[];
  /** Old paths the website serves itself, so they get no redirect. */
  skipped: string[];
}

/** Trees of the old site that hold apps rather than pages; only a splat rule reaches inside. */
const SPLAT_TREES = ['p', 't', 'player'] as const;

/**
 * Writes a redirect page at every old gallery path the website does not
 * serve, plus `_redirects` at the site root. `galleryFiles` is the gallery
 * build's own file list, taken before demos and the player are added;
 * `websiteFiles` is the website build's, which owns any path it serves.
 */
export async function writeShowcaseRedirects(
  siteDir: string,
  galleryFiles: readonly string[],
  layout: ShowcaseLayout,
  options: { site?: string; redirectsPrefix?: string; websiteFiles?: readonly string[] } = {}
): Promise<WrittenRedirects> {
  const websiteFiles = new Set(options.websiteFiles ?? []);
  const folders = galleryRedirectPaths(galleryFiles);
  const skipped = folders.filter((folder) => websiteFiles.has(`${folder}index.html`));
  const owned = folders.filter((folder) => !websiteFiles.has(`${folder}index.html`));
  const pages = showcaseRedirects(owned, layout);
  for (const [index, folder] of owned.entries()) {
    const target = join(siteDir, ...folder.split('/').filter(Boolean), 'index.html');
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, redirectPageHtml(pages[index] as ShowcaseRedirect, options.site));
  }
  const websiteTrees = new Set([...websiteFiles].map((path) => path.split('/')[0]));
  const splats = SPLAT_TREES.filter(
    (tree) => existsSync(join(siteDir, layout.galleryDir, tree)) && !websiteTrees.has(tree)
  ).map((tree) => showcaseSplatRedirect(tree, layout));
  await writeFile(
    join(siteDir, '_redirects'),
    cloudflareRedirectsFile(pages, splats, options.redirectsPrefix ?? '')
  );
  return { pages, splats, skipped };
}
