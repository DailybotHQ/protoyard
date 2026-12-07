// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeDocumentShare, readBlueprintShareFragment } from '@protoyard/blueprint';
import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/data/areas/index.ts';
import {
  demoPlayerUrl,
  demoPreview,
  loadAreaDemo,
  PREVIEW_ITEMS,
  plain,
  playerEntry,
  workspaceRoot,
} from '../src/lib/demo.ts';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (path: string): unknown => JSON.parse(readFileSync(resolve(REPO, path), 'utf8'));

describe('demo preview', () => {
  it('finds the workspace root from the website folder', () => {
    expect(workspaceRoot(resolve(REPO, 'apps/website'))).toBe(REPO);
  });

  it.each(AREAS.map((a) => [a.id, a.demo] as const))(
    '%s: builds a non-empty, deterministic preview',
    (_id, demo) => {
      const blueprint = read(demo.blueprint);
      const preview = demoPreview(blueprint, demo.kind);
      expect(preview.kind).toBe(demo.kind);
      expect(preview.title).not.toBe('');
      expect(preview.lead.heading).not.toBe('');
      expect(preview.items.length).toBeGreaterThan(0);
      expect(preview.items.length).toBeLessThanOrEqual(PREVIEW_ITEMS);
      expect(preview.total).toBeGreaterThanOrEqual(preview.items.length);
      for (const item of preview.items) expect(item.label).not.toBe('');
      expect(demoPreview(structuredClone(blueprint), demo.kind)).toEqual(preview);
    }
  );

  it('lists an app by its navigable screens, never forms or details', () => {
    const preview = demoPreview(read('blueprints/crm.json'), 'app');
    const labels = preview.items.map((i) => i.label);
    expect(labels[0]).toBe('Overview');
    expect(labels).toContain('Accounts');
    expect(preview.items.map((i) => i.meta)).not.toContain('form');
    expect(preview.unit).toBe('screens');
  });

  it('reads the deck cover, page hero and doc headings', () => {
    const deck = demoPreview(read('blueprints/decks/protoyard-create-anything.json'), 'deck');
    expect(deck.lead.heading).toBe('Protoyard: create anything');
    expect(deck.unit).toBe('slides');
    expect(deck.total).toBe(25);
    const page = demoPreview(read('blueprints/pages/tidewater-roasters-landing.json'), 'page');
    expect(page.lead.heading).toBe('Fresh beans at your door every two weeks');
    expect(page.items.map((i) => i.label)).toContain('Pick a plan');
    const doc = demoPreview(read('blueprints/docs/northwind-quarterly-report.json'), 'doc');
    expect(doc.lead.heading).toBe('Northwind support quarterly report');
    expect(doc.items[0]).toEqual({ label: 'Headline numbers', meta: 'stat' });
  });

  it('keeps text plain and short', () => {
    expect(plain('fell from **4 h** to `2 h`')).toBe('fell from 4 h to 2 h');
    expect(plain('a'.repeat(100), 10)).toHaveLength(10);
    expect(plain(42)).toBe('');
    expect(demoPreview(null, 'deck').items).toEqual([]);
  });
});

describe('demo player link', () => {
  it('opens the kind entry with the share fragment', () => {
    expect(playerEntry('app')).toBe('index.html');
    expect(playerEntry('doc')).toBe('doc.html');
    expect(demoPlayerUrl('/gallery/player', 'deck', '1.abc')).toBe(
      '/gallery/player/deck.html#bp=1.abc'
    );
    expect(demoPlayerUrl('/gallery/player/', 'page', '1.abc', { devtools: false })).toBe(
      '/gallery/player/page.html?devtools=0#bp=1.abc'
    );
  });

  it.each(AREAS.map((a) => [a.id, a.demo] as const))(
    '%s: round-trips through the player decoder',
    async (_id, demo) => {
      const loaded = await loadAreaDemo(demo, '/gallery/player/', REPO);
      for (const href of [loaded.frameSrc, loaded.openHref]) {
        expect(href.startsWith(`/gallery/player/${playerEntry(demo.kind)}`)).toBe(true);
        const share = readBlueprintShareFragment(new URL(href, 'https://site.example').hash);
        expect(share).toBeTruthy();
        const decoded = await decodeDocumentShare(share ?? '');
        expect(decoded.success).toBe(true);
        if (!decoded.success) continue;
        const { $schema: _s, ...original } = read(demo.blueprint) as Record<string, unknown>;
        expect(decoded.blueprint).toMatchObject(original);
      }
      expect(loaded.frameSrc.includes('devtools=0')).toBe(demo.kind !== 'app');
      expect(loaded.openHref).not.toContain('devtools=0');
    }
  );

  it('refuses a demo of the wrong kind or outside the workspace', async () => {
    await expect(
      loadAreaDemo(
        { blueprint: 'blueprints/crm.json', kind: 'deck', label: 'x', limits: 'y' },
        '/p/',
        REPO
      )
    ).rejects.toThrow(/is a app, not a deck/);
    await expect(
      loadAreaDemo(
        { blueprint: '../outside.json', kind: 'app', label: 'x', limits: 'y' },
        '/p/',
        REPO
      )
    ).rejects.toThrow(/must live in the workspace/);
  });
});
