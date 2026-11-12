// @vitest-environment node

import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { websiteBuildEnv } from '../src/commands/showcase.ts';
import {
  cloudflareRedirectsFile,
  galleryRedirectPaths,
  isSameSitePath,
  redirectPageHtml,
  showcaseLayout,
  showcaseRedirects,
  showcaseSplatRedirect,
} from '../src/lib/showcase-website.ts';
import { addPrototype, cli, createWorkspace, type TempWorkspace } from './helpers.ts';

/**
 * `protoyard showcase --with-website` (PLAN_014, AC-gallery): the composed
 * public site puts the website at `<base>` and the gallery with its demos
 * under `<base>gallery/`, and redirects every old gallery page. The Astro
 * builds and the demo builds are stubbed: the stub writes a small fake
 * output, so the test checks the plan and the composition, not Astro.
 */

interface AstroCall {
  cwd: string;
  outDir: string;
  env: Record<string, string | undefined>;
}

const astroCalls = vi.hoisted(() => [] as AstroCall[]);

/** What a gallery build emits (one page per route family, plus non-pages). */
const GALLERY_FILES = [
  'index.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  '_astro/gallery.js',
  'docs/index.html',
  'docs/quickstart/index.html',
  'docs/publishing/index.html',
  'docs/search-index.json',
  'design-systems/index.html',
  'features/index.html',
  'marketplace/index.html',
  'marketplace/prototype/crm-demo/index.html',
  'marketplace/blueprint/booking-scheduling/index.html',
  'new/index.html',
  'p/crm-demo/index.html',
  'p/crm-demo/compare/index.html',
  'play/index.html',
  't/blank/index.html',
  'themes/index.html',
];

const WEBSITE_FILES = ['index.html', '_astro/site.css', 'robots.txt'];

function writeFakeBuild(outDir: string, files: readonly string[], label: string) {
  for (const file of files) {
    const path = join(outDir, ...file.split('/'));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(
      path,
      file.endsWith('.html') ? `<!doctype html><h1>${label} ${file}</h1>` : label
    );
  }
}

vi.mock('node:child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:child_process')>();
  return {
    ...actual,
    spawn: (command: string, args: readonly string[], options: Record<string, unknown>) => {
      const outIndex = args.indexOf('--outDir');
      if (!args.includes('build') || outIndex < 0) {
        return (actual.spawn as (...a: unknown[]) => unknown)(command, args, options);
      }
      const outDir = args[outIndex + 1] as string;
      const env = (options.env ?? {}) as Record<string, string | undefined>;
      astroCalls.push({ cwd: String(options.cwd), outDir, env });
      const child = Object.assign(new EventEmitter(), {
        stdout: new EventEmitter(),
        stderr: new EventEmitter(),
      });
      setImmediate(() => {
        if (env.WEBSITE_BASE !== undefined) writeFakeBuild(outDir, WEBSITE_FILES, 'website');
        else writeFakeBuild(outDir, GALLERY_FILES, 'gallery');
        child.emit('close', 0);
      });
      return child;
    },
  };
});

vi.mock('../src/lib/build.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/build.ts')>();
  return {
    ...actual,
    buildPrototype: async (
      _ctx: unknown,
      _entry: unknown,
      _dir: string,
      options: { out: string; base: string; avatarBase: string }
    ) => {
      mkdirSync(options.out, { recursive: true });
      writeFileSync(
        join(options.out, 'index.html'),
        `<!doctype html><meta name="base" content="${options.base}"><meta name="avatars" content="${options.avatarBase}">`
      );
      return { outDir: options.out, manifest: { totalBytes: 100 } };
    },
    scanForForeignCode: async () => [],
  };
});

/** A workspace the showcase can run in with every build stubbed. */
function composedWorkspace(options: { website?: boolean } = {}): TempWorkspace {
  const ws = createWorkspace();
  addPrototype(ws, 'crm-demo');
  ws.write('apps/gallery/package.json', { name: '@protoyard/gallery', private: true });
  ws.write('apps/gallery/astro.config.mjs', 'export default {};\n');
  if (options.website !== false) {
    ws.write('apps/website/package.json', { name: '@protoyard/website', private: true });
    ws.write('apps/website/astro.config.mjs', 'export default {};\n');
  }
  // Astro is resolved before the (stubbed) spawn; the player is the prebuilt npm shape.
  ws.write('node_modules/astro/package.json', {
    name: 'astro',
    version: '0.0.0',
    bin: { astro: 'astro.js' },
  });
  ws.write('node_modules/astro/astro.js', '');
  ws.write('packages/player/package.json', { name: '@protoyard/player', version: '0.0.0' });
  ws.write('packages/player/dist/app/index.html', '<!doctype html><title>player</title>');
  ws.write('packages/player/dist/app/_headers', '/*\n  X-Content-Type-Options: nosniff\n');
  return ws;
}

type Envelope = {
  ok: boolean;
  data: {
    base: string;
    targets: { slug: string; appPath: string; ok: boolean }[];
    website?: { galleryBase: string; redirects: number; splats: string[]; skipped: string[] };
  };
  error?: { code: string; message: string };
};

describe('showcase layout', () => {
  it('keeps the plain showcase at the base and composes the gallery under gallery/', () => {
    expect(showcaseLayout('/', false)).toEqual({ base: '/', galleryBase: '/', galleryDir: '' });
    expect(showcaseLayout('/', true)).toEqual({
      base: '/',
      galleryBase: '/gallery/',
      galleryDir: 'gallery/',
      websiteUrl: '/',
    });
    expect(showcaseLayout('/protoyard/', true).galleryBase).toBe('/protoyard/gallery/');
  });

  it('builds the website at the base with its gallery links on gallery/', () => {
    expect(websiteBuildEnv('/', 'gallery/', 'https://protoyard.app')).toEqual({
      WEBSITE_BASE: '/',
      WEBSITE_SITE: 'https://protoyard.app',
      PROTOYARD_GALLERY_PATH: '/gallery/',
    });
    expect(websiteBuildEnv('/sub/', 'gallery/')).toEqual({
      WEBSITE_BASE: '/sub/',
      PROTOYARD_GALLERY_PATH: '/gallery/',
    });
  });
});

describe('redirects from the old gallery paths', () => {
  const layout = showcaseLayout('/', true);

  it('maps every gallery page, docs pages included, and leaves the root to the website', () => {
    const folders = galleryRedirectPaths(GALLERY_FILES);
    expect(folders).toEqual([
      'design-systems/',
      'docs/',
      'docs/publishing/',
      'docs/quickstart/',
      'features/',
      'marketplace/',
      'marketplace/blueprint/booking-scheduling/',
      'marketplace/prototype/crm-demo/',
      'new/',
      'p/crm-demo/',
      'p/crm-demo/compare/',
      'play/',
      't/blank/',
      'themes/',
    ]);
    // Every `<folder>/index.html` page except the root is covered.
    const pages = GALLERY_FILES.filter((f) => f.endsWith('/index.html'));
    expect(folders).toHaveLength(pages.length);
    expect(folders).not.toContain('');
  });

  it('ignores demos, the player, assets and unsafe folder names', () => {
    expect(
      galleryRedirectPaths([
        'p/crm-demo/app/index.html',
        't/blank/app/nested/index.html',
        'player/index.html',
        'avatars/64/index.html',
        '_astro/index.html',
        'bad name/index.html',
        '..evil/index.html',
        'docs/%2F%2Fevil/index.html',
        'docs/ok/index.html',
      ])
    ).toEqual(['docs/ok/']);
  });

  it('refuses a gallery route that would collide with the /gallery/ mount', () => {
    expect(() => galleryRedirectPaths(['gallery/x/index.html'])).toThrow(/collides/);
  });

  it('points every old path at its /gallery/ equivalent, under a sub-path base too', () => {
    expect(showcaseRedirects(['marketplace/', 'docs/quickstart/'], layout)).toEqual([
      { from: '/marketplace/', to: '/gallery/marketplace/' },
      { from: '/docs/quickstart/', to: '/gallery/docs/quickstart/' },
    ]);
    expect(showcaseRedirects(['play/'], showcaseLayout('/protoyard/', true))).toEqual([
      { from: '/protoyard/play/', to: '/protoyard/gallery/play/' },
    ]);
  });

  it('writes well-formed _redirects lines with same-site targets only', () => {
    const rules = showcaseRedirects(galleryRedirectPaths(GALLERY_FILES), layout);
    const splats = ['p', 't', 'player'].map((tree) => showcaseSplatRedirect(tree, layout));
    const file = cloudflareRedirectsFile(rules, splats, '/old-site /  302\n');
    const lines = file.trim().split('\n');
    expect(lines[0]).toBe('/old-site /  302');
    expect(lines[1]?.startsWith('#')).toBe(true);
    const generated = lines.slice(2);
    expect(generated).toHaveLength(rules.length + splats.length);
    for (const line of generated) {
      const parts = line.split(' ');
      expect(parts).toHaveLength(3);
      const [from, to, status] = parts as [string, string, string];
      expect(status).toBe('301');
      expect(isSameSitePath(from)).toBe(true);
      expect(isSameSitePath(to)).toBe(true);
      expect(to.startsWith('/gallery/')).toBe(true);
    }
    expect(generated).toContain('/docs/quickstart/ /gallery/docs/quickstart/ 301');
    expect(generated.at(-3)).toBe('/p/* /gallery/p/:splat 301');
    expect(generated.at(-1)).toBe('/player/* /gallery/player/:splat 301');
  });

  it('never writes an open redirect', () => {
    for (const bad of [
      '//evil.example/',
      'https://evil.example/',
      '/\\evil.example',
      '/ok/../../x',
      'javascript:alert(1)',
      '/a b',
      '/"><script>',
    ]) {
      expect(isSameSitePath(bad)).toBe(false);
      expect(() => redirectPageHtml({ from: '/x/', to: bad })).toThrow(/leaves the site/);
      expect(() => cloudflareRedirectsFile([{ from: '/x/', to: bad }])).toThrow(/leaves the site/);
    }
    expect(() => showcaseRedirects(['x/'], { base: '/', galleryBase: '//evil/' })).toThrow(
      /leaves the site/
    );
    expect(() => showcaseSplatRedirect('../x', layout)).toThrow();
  });

  it('renders a static page with a meta refresh, a canonical link and a visible link', () => {
    const html = redirectPageHtml(
      { from: '/play/', to: '/gallery/play/' },
      'https://protoyard.app'
    );
    expect(html).toContain('<meta http-equiv="refresh" content="0; url=/gallery/play/" />');
    expect(html).toContain('<link rel="canonical" href="https://protoyard.app/gallery/play/" />');
    expect(html).toContain('<a href="/gallery/play/">/gallery/play/</a>');
    expect(html).toContain('<meta name="robots" content="noindex" />');
    // Without a site the canonical link is the same-site path.
    expect(redirectPageHtml({ from: '/play/', to: '/gallery/play/' })).toContain(
      '<link rel="canonical" href="/gallery/play/" />'
    );
  });
});

describe('showcase command', () => {
  let ws: TempWorkspace | undefined;
  beforeEach(() => {
    astroCalls.length = 0;
  });
  afterEach(() => {
    ws?.cleanup();
    ws = undefined;
  });
  const run = (...args: string[]) =>
    cli(['--root', (ws as TempWorkspace).root, '--json', 'showcase', '--no-templates', ...args]);
  const read = (path: string) => readFileSync(join((ws as TempWorkspace).root, path), 'utf8');
  const has = (path: string) => existsSync(join((ws as TempWorkspace).root, path));

  it('without --with-website builds exactly the plain showcase at the base', async () => {
    ws = composedWorkspace();
    const result = await run();
    expect(result.code, result.stdout).toBe(0);
    const envelope = result.json<Envelope>();
    expect(envelope.data.website).toBeUndefined();
    expect(astroCalls).toHaveLength(1);
    const gallery = astroCalls[0] as AstroCall;
    expect(gallery.env.GALLERY_BASE).toBe('/');
    expect(gallery.env.PUBLIC_PROTOYARD_WEBSITE_URL).toBeUndefined();
    expect(gallery.outDir.endsWith('gallery')).toBe(false);
    expect(read('artifacts/showcase/index.html')).toContain('gallery index.html');
    expect(read('artifacts/showcase/marketplace/index.html')).toContain('gallery');
    expect(read('artifacts/showcase/p/crm-demo/app/index.html')).toContain(
      'content="/p/crm-demo/app/"'
    );
    expect(read('artifacts/showcase/_headers')).toContain('/player/*');
    expect(has('artifacts/showcase/player/index.html')).toBe(true);
    expect(has('artifacts/showcase/_redirects')).toBe(false);
    expect(has('artifacts/showcase/gallery')).toBe(false);
  });

  it('with --with-website composes the website, the gallery under gallery/ and redirects', async () => {
    ws = composedWorkspace();
    const result = await run('--with-website', '--site', 'https://protoyard.app');
    expect(result.code, result.stdout).toBe(0);
    const envelope = result.json<Envelope>();

    // Plan: the gallery first (base /gallery/, logo back to /), then the website at /.
    expect(astroCalls.map((call) => (call.env.WEBSITE_BASE ? 'website' : 'gallery'))).toEqual([
      'gallery',
      'website',
    ]);
    const [gallery, website] = astroCalls as [AstroCall, AstroCall];
    expect(gallery.env.GALLERY_BASE).toBe('/gallery/');
    expect(gallery.env.PUBLIC_PROTOYARD_WEBSITE_URL).toBe('/');
    expect(gallery.env.GALLERY_SITE).toBe('https://protoyard.app');
    expect(website.env.WEBSITE_BASE).toBe('/');
    expect(website.env.WEBSITE_SITE).toBe('https://protoyard.app');
    expect(website.env.PROTOYARD_GALLERY_PATH).toBe('/gallery/');

    // Layout: the website owns the root, the gallery and its demos live under gallery/.
    expect(read('artifacts/showcase/index.html')).toContain('website index.html');
    expect(read('artifacts/showcase/robots.txt')).toBe('website');
    expect(read('artifacts/showcase/gallery/index.html')).toContain('gallery index.html');
    expect(read('artifacts/showcase/gallery/robots.txt')).toBe('gallery');
    const app = read('artifacts/showcase/gallery/p/crm-demo/app/index.html');
    expect(app).toContain('content="/gallery/p/crm-demo/app/"');
    expect(app).toContain('content="/gallery/avatars/"');
    expect(has('artifacts/showcase/gallery/player/index.html')).toBe(true);
    expect(has('artifacts/showcase/gallery/avatars')).toBe(true);
    expect(has('artifacts/showcase/avatars')).toBe(false);
    expect(read('artifacts/showcase/_headers')).toContain('/gallery/player/*');
    expect(has('artifacts/showcase/gallery/_headers')).toBe(false);
    expect(envelope.data.targets[0]?.appPath).toBe('p/crm-demo/app/');

    // Redirects: a static page at every old path and one 301 rule each.
    const folders = galleryRedirectPaths(GALLERY_FILES);
    expect(envelope.data.website).toEqual({
      galleryBase: '/gallery/',
      redirects: folders.length,
      splats: ['/p/*', '/t/*', '/player/*'],
      skipped: [],
    });
    for (const folder of folders) {
      const page = read(`artifacts/showcase/${folder}index.html`);
      expect(page).toContain(`url=/gallery/${folder}"`);
      expect(page).toContain(`href="https://protoyard.app/gallery/${folder}"`);
    }
    const rules = read('artifacts/showcase/_redirects');
    for (const folder of ['marketplace/', 'play/', 'docs/', 'docs/quickstart/', 'p/crm-demo/']) {
      expect(rules).toContain(`/${folder} /gallery/${folder} 301\n`);
    }
    expect(rules).not.toMatch(/^\/ /m);
    // The 404 page is not a page anyone links to; the website owns the root.
    expect(has('artifacts/showcase/404.html')).toBe(false);
  });

  it('with --with-website lets the website keep a path it serves itself', async () => {
    ws = composedWorkspace();
    WEBSITE_FILES.push('features/index.html');
    try {
      const result = await run('--with-website');
      expect(result.code, result.stdout).toBe(0);
      expect(result.json<Envelope>().data.website?.skipped).toEqual(['features/']);
      expect(read('artifacts/showcase/features/index.html')).toContain('website');
      expect(read('artifacts/showcase/_redirects')).not.toContain('/features/ ');
    } finally {
      WEBSITE_FILES.pop();
    }
  });

  it('refuses a website file under gallery/ instead of overwriting the gallery', async () => {
    ws = composedWorkspace();
    WEBSITE_FILES.push('gallery/index.html');
    try {
      const result = await run('--with-website');
      expect(result.code).toBe(4);
      expect(result.json<Envelope>().error?.message).toMatch(/collides with the showcase/);
      expect(has('artifacts/showcase')).toBe(false);
    } finally {
      WEBSITE_FILES.pop();
    }
  });

  it('refuses --with-website for an artifact pack and without the website app', async () => {
    ws = composedWorkspace({ website: false });
    const artifact = await run('--with-website', '--target', 'artifact');
    expect(artifact.code).toBe(2);
    expect(artifact.json<Envelope>().error?.message).toMatch(/no artifact target/);

    const missing = await run('--with-website');
    expect(missing.code).toBe(3);
    expect(missing.json<Envelope>().error?.message).toMatch(/apps\/website/);
    // Nothing was built before the refusal.
    expect(astroCalls).toHaveLength(0);
  });

  it('accepts --slugs only for the artifact target or the composed site', async () => {
    ws = composedWorkspace();
    const plain = await run('--slugs', 'crm-demo');
    expect(plain.code).toBe(2);
    expect(plain.json<Envelope>().error?.message).toBe(
      '--slugs is only available with --target artifact.'
    );
    const composed = await run('--with-website', '--slugs', 'crm-demo');
    expect(composed.code, composed.stdout).toBe(0);
    expect(composed.json<Envelope>().data.targets.map((t) => t.slug)).toEqual(['crm-demo']);
  });
});

describe('website deploy workflow', () => {
  const workflow = readFileSync(
    new URL('../../../.github/workflows/website.yml', import.meta.url),
    'utf8'
  );

  it('runs only by hand, reads only contents and pins wrangler-action by commit', () => {
    const triggers = workflow.slice(workflow.indexOf('\non:'), workflow.indexOf('\npermissions:'));
    expect(triggers).toContain('workflow_dispatch:');
    expect(triggers).not.toMatch(/\b(push|pull_request|schedule|workflow_run):/);
    expect(workflow).toMatch(/\npermissions:\n {2}contents: read\n/);
    expect(workflow).toMatch(/uses: cloudflare\/wrangler-action@[0-9a-f]{40} # v/);
    for (const use of workflow.match(/uses: \S+/g) ?? []) {
      expect(use, use).toMatch(/@[0-9a-f]{40}$/);
    }
    expect(workflow).toContain(
      'pnpm protoyard showcase --with-website --base / --site https://protoyard.app'
    );
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a GitHub Actions expression, not a template
    expect(workflow).toContain('${{ secrets.CLOUDFLARE_API_TOKEN }}');
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a GitHub Actions expression, not a template
    expect(workflow).toContain('${{ secrets.CLOUDFLARE_ACCOUNT_ID }}');
    // Inputs reach the command line only after the validation step.
    expect(workflow).not.toMatch(/command:.*\$\{\{\s*inputs\./);
  });

  it('refuses input values that hide a second line or a flag', () => {
    const start = workflow.indexOf('        run: |\n', workflow.indexOf('name: Check the inputs'));
    const end = workflow.indexOf('\n      - ', start);
    const script = workflow
      .slice(start + '        run: |\n'.length, end)
      .split('\n')
      .map((line) => line.replace(/^ {10}/, ''))
      .join('\n');
    const dir = mkdtempSync(join(tmpdir(), 'website-inputs-'));
    const run = (project: string, branch: string) =>
      spawnSync('bash', ['-c', script], {
        env: {
          PATH: process.env.PATH ?? '',
          PROJECT: project,
          BRANCH: branch,
          GITHUB_OUTPUT: join(dir, 'out'),
        },
        encoding: 'utf8',
      }).status;
    try {
      expect(run('protoyard', 'main')).toBe(0);
      expect(run('protoyard', 'main\nproject=other')).toBe(2);
      expect(run('proto\nyard', 'main')).toBe(2);
      expect(run('protoyard', '--branch=x')).toBe(2);
      expect(run('Protoyard', 'main')).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
