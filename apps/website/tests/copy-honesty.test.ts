// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { HOME_BANDS, OFFERS } from '../src/components/sections/home/home-content.ts';
import { AREAS } from '../src/data/areas/index.ts';
import { PLANNED } from '../src/data/cloud.ts';

/**
 * Copy is tested like code: no placeholder text, no "coming soon", no stale
 * versions, every Cloud claim labeled Planned, every demo with a limits line.
 */
const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
const BANNED: readonly [RegExp, string][] = [
  [/lorem|ipsum/i, 'placeholder text'],
  [/coming soon/i, '"coming soon": say Planned'],
  [/\bTODO\b|\bTBD\b/, 'unfinished copy'],
  [/\bv?1\.[0-8]\.\d+\b/, 'a stale Protoyard version'],
  [/\b(best|fastest|#1|revolutionary|world-class)\b/i, 'an unprovable superlative'],
  [/\bsecure (sign[- ]in|login|auth)/i, 'simulated sign-in described as security'],
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? sourceFiles(join(dir, e.name))
      : /\.(astro|ts|svelte)$/.test(e.name)
        ? [join(dir, e.name)]
        : []
  );
}

describe('copy honesty', () => {
  it('has no banned phrases in the site source', () => {
    const problems: string[] = [];
    for (const file of sourceFiles(SRC)) {
      const text = readFileSync(file, 'utf8');
      for (const [re, why] of BANNED)
        if (re.test(text)) problems.push(`${file.slice(SRC.length)}: ${why}`);
    }
    expect(problems).toEqual([]);
  });

  it('labels every Cloud mention in home and area copy as planned', () => {
    const texts = [
      ...HOME_BANDS.map((b) => `${b.title} ${b.body}`),
      ...AREAS.flatMap((a) => [a.summary, ...a.stories.map((s) => s.body)]),
    ];
    for (const t of texts) if (/\bCloud\b/.test(t)) expect(t, t).toMatch(/planned/i);
    expect(OFFERS.find((o) => o.name.includes('Cloud'))?.status).toBe('planned');
    for (const item of PLANNED) expect(item.status).toBe('planned');
  });

  it('gives every demo a limits line and keeps headlines short', () => {
    for (const a of AREAS) {
      expect(a.demo.limits.trim().length).toBeGreaterThan(10);
      expect(a.headline.split(/\s+/).length).toBeLessThanOrEqual(6);
    }
    for (const b of HOME_BANDS) expect(b.title.split(/\s+/).length).toBeLessThanOrEqual(6);
  });
});
