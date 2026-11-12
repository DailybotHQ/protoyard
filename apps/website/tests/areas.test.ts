// @vitest-environment node
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Command } from 'commander';
import { describe, expect, it } from 'vitest';
import { createProgram } from '../../../packages/cli/src/program.ts';
import { PUBLIC_GUIDES } from '../../gallery/src/lib/docs/index.ts';
import { AREAS } from '../src/data/areas/index.ts';
import { slotIds } from '../src/lib/illustrations.ts';
import { areaMarkdown, llmsTxt } from '../src/lib/twins.ts';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const words = (text: string) => text.trim().split(/\s+/).length;

/** Split a shell line into arguments, honoring single and double quotes. */
export function shellWords(line: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  for (const m of line.matchAll(re)) out.push(m[1] ?? m[2] ?? m[3] ?? '');
  return out;
}

function catalogIds(): Set<string> {
  const ids = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else if (entry.name.endsWith('.json')) ids.add(entry.name.replace(/\.json$/, ''));
    }
  };
  walk(join(REPO, 'blueprints'));
  return ids;
}

/**
 * Check a `protoyard …` line against the real CLI: the command path exists
 * and every long option is declared on the command or the program.
 */
function checkCli(line: string, program: Command, ids: Set<string>): string[] {
  const problems: string[] = [];
  const args = shellWords(line).slice(1);
  let cmd = program;
  let i = 0;
  while (i < args.length) {
    const sub = cmd.commands.find(
      (c) => c.name() === args[i] || c.aliases().includes(args[i] ?? '')
    );
    if (!sub) break;
    cmd = sub;
    i += 1;
  }
  const known = new Set(
    [...cmd.options, ...program.options]
      .flatMap((o) => [o.long, o.negate ? o.long : undefined])
      .filter(Boolean)
  );
  const isRoot = cmd === program;
  for (let j = i; j < args.length; j += 1) {
    const a = args[j] ?? '';
    if (!a.startsWith('--')) continue;
    if (!known.has(a.split('=')[0]))
      problems.push(`${line}: unknown option ${a} for "${cmd.name()}"`);
    if (a === '--blueprint') {
      const value = args[j + 1] ?? '';
      if (!value.includes('/') && !value.endsWith('.json') && !ids.has(value)) {
        problems.push(`${line}: no catalog blueprint "${value}"`);
      }
    }
  }
  if (isRoot && !args.every((a) => a.startsWith('--'))) problems.push(`${line}: unknown command`);
  return problems;
}

describe('area registry', () => {
  it('has unique ids and slugs and valid related links', () => {
    const ids = AREAS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(AREAS.map((a) => a.slug)).size).toBe(AREAS.length);
    for (const area of AREAS) {
      for (const r of area.related) expect(ids).toContain(r);
      expect(area.related).not.toContain(area.id);
    }
  });

  it('follows the copy rules', () => {
    for (const area of AREAS) {
      expect(words(area.headline), area.headline).toBeLessThanOrEqual(6);
      expect(words(area.summary), area.id).toBeLessThanOrEqual(45);
      expect(area.stories.length).toBeGreaterThanOrEqual(3);
      expect(area.stories.length).toBeLessThanOrEqual(5);
      for (const s of area.stories) {
        expect(words(s.title), s.title).toBeLessThanOrEqual(6);
        expect(words(s.body), s.title).toBeLessThanOrEqual(45);
      }
      expect(area.demo.limits.length).toBeGreaterThan(10);
    }
  });

  it('points at real blueprints, art slots and public guides', () => {
    const slots = slotIds();
    const guides = new Set(PUBLIC_GUIDES.map((g) => g.toLowerCase()));
    for (const area of AREAS) {
      expect(existsSync(join(REPO, area.demo.blueprint)), area.demo.blueprint).toBe(true);
      expect(slots).toContain(area.art);
      for (const r of area.recipes) expect(guides.has(r.guide), r.guide).toBe(true);
    }
  });
});

describe('quickstarts', () => {
  it('splits quoted shell words', () => {
    expect(shellWords(`protoyard quick "A b c" --kind deck`)).toEqual([
      'protoyard',
      'quick',
      'A b c',
      '--kind',
      'deck',
    ]);
    expect(shellWords(`ds new h --brand '#0f766e'`)).toEqual([
      'ds',
      'new',
      'h',
      '--brand',
      '#0f766e',
    ]);
  });

  it('only uses commands and options the CLI has', () => {
    const program = createProgram({ setExitCode: () => {} });
    const ids = catalogIds();
    const problems: string[] = [];
    for (const area of AREAS) {
      for (const line of [...area.quickstart.commands, ...area.agents.commands]) {
        if (line.startsWith('protoyard')) problems.push(...checkCli(line, program, ids));
      }
    }
    expect(problems).toEqual([]);
  });

  it('catches a wrong command or option', () => {
    const program = createProgram({ setExitCode: () => {} });
    const ids = catalogIds();
    expect(checkCli('protoyard deck lint x --nope', program, ids)).toHaveLength(1);
    expect(checkCli('protoyard generate x --blueprint not-a-blueprint', program, ids)).toHaveLength(
      1
    );
    expect(checkCli('protoyard nosuchcommand', program, ids)).toHaveLength(1);
  });
});

describe('machine-readable twins', () => {
  it('renders every band of an area as Markdown', () => {
    for (const area of AREAS) {
      const md = areaMarkdown(area, (g) => `/gallery/docs/${g}/`);
      expect(md.startsWith(`# ${area.name}: ${area.headline}`)).toBe(true);
      for (const heading of [
        '## Demo',
        '## Why',
        '## How it works',
        '## Quickstart',
        '## Recipes',
        '## For agents',
      ]) {
        expect(md).toContain(heading);
      }
      for (const c of area.quickstart.commands) expect(md).toContain(c);
      expect(md).toContain(area.demo.limits);
    }
  });

  it('lists every area and labels Cloud planned in llms.txt', () => {
    const txt = llmsTxt(AREAS, (p) => p);
    for (const area of AREAS) expect(txt).toContain(`/areas/${area.slug}.md`);
    expect(txt).toMatch(/Cloud\]\([^)]*\): planned, not available/);
  });
});
