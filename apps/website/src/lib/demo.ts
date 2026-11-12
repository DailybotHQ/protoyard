/**
 * Area demos: a static preview built from the blueprint data at build time,
 * and the player link the live demo opens. Server-only (it reads files);
 * the island gets plain strings.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import {
  blueprintShareFragment,
  detectBlueprintKind,
  encodeBlueprintShare,
  loadUntrustedDocument,
} from '@protoyard/blueprint';
import type { AreaDemo } from '../data/areas/schema.ts';

export type DemoKind = AreaDemo['kind'];

export interface DemoPreviewItem {
  readonly label: string;
  /** Screen type, slide layout or the section's block types. */
  readonly meta: string;
}

/** What the static preview shows. Every string is plain text. */
export interface DemoPreview {
  readonly kind: DemoKind;
  readonly title: string;
  readonly summary: string;
  /** The first thing the player shows: hero, cover slide or title block. */
  readonly lead: { readonly eyebrow: string; readonly heading: string; readonly sub: string };
  /** At most PREVIEW_ITEMS entries, in blueprint order. */
  readonly items: readonly DemoPreviewItem[];
  /** How many screens, slides or sections the blueprint has in total. */
  readonly total: number;
  readonly unit: 'screens' | 'slides' | 'sections';
}

export const PREVIEW_ITEMS = 6;
const MAX_TEXT = 72;

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** A short, single-line plain-text version of a blueprint string (Markdown marks dropped). */
export function plain(value: unknown, max = MAX_TEXT): string {
  if (typeof value !== 'string') return '';
  const text = value
    .replace(/[*_`#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function firstText(source: unknown, keys: readonly string[]): string {
  if (!isRec(source)) return '';
  for (const key of keys) {
    const text = plain(source[key]);
    if (text) return text;
  }
  return '';
}

function titleCase(id: string): string {
  const words = id.replace(/[-_]+/g, ' ').trim();
  return words ? words[0]?.toUpperCase() + words.slice(1) : '';
}

function uniqueItems(items: DemoPreviewItem[]): DemoPreviewItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!item.label || seen.has(item.label)) return false;
    seen.add(item.label);
    return true;
  });
}

const HIDDEN_SCREENS = new Set(['form', 'detail']);

function appPreview(bp: Rec): Omit<DemoPreview, 'kind' | 'title' | 'summary'> {
  const plural = new Map<string, string>();
  for (const entity of arr(bp.entities)) {
    if (isRec(entity) && typeof entity.name === 'string') {
      plural.set(entity.name, plain(entity.plural) || entity.name);
    }
  }
  const items = uniqueItems(
    arr(bp.screens)
      .filter(isRec)
      .filter((s) => !HIDDEN_SCREENS.has(String(s.type)))
      .map((s) => {
        const nav = isRec(s.nav) ? plain(s.nav.label) : '';
        const entity = typeof s.entity === 'string' ? (plural.get(s.entity) ?? s.entity) : '';
        return {
          label: nav || titleCase(entity) || plain(s.title) || titleCase(String(s.type ?? '')),
          meta: plain(s.type),
        };
      })
  );
  const home = arr(bp.screens).find(isRec);
  return {
    lead: {
      eyebrow: plain(isRec(bp.brand) ? bp.brand.name : '') || plain(bp.name),
      heading: firstText(home, ['title']) || plain(bp.name),
      sub: plain(bp.description, 120),
    },
    items: items.slice(0, PREVIEW_ITEMS),
    total: items.length,
    unit: 'screens',
  };
}

const SLIDE_TEXT = ['title', 'heading', 'quote', 'number', 'statement', 'eyebrow'];

function deckPreview(bp: Rec): Omit<DemoPreview, 'kind' | 'title' | 'summary'> {
  const slides = arr(isRec(bp.deck) ? bp.deck.slides : []).filter(isRec);
  const items = slides.map((slide) => ({
    label:
      plain(slide.title) || firstText(slide.props, SLIDE_TEXT) || titleCase(String(slide.id ?? '')),
    meta: plain(slide.layout) || 'custom',
  }));
  const cover = slides[0];
  const props = isRec(cover?.props) ? cover.props : {};
  return {
    lead: {
      eyebrow: firstText(props, ['eyebrow', 'meta']),
      heading: firstText(props, SLIDE_TEXT) || plain(cover?.title) || plain(bp.name),
      sub: firstText(props, ['subtitle', 'label', 'context']) || plain(bp.description, 120),
    },
    items: items.slice(0, PREVIEW_ITEMS),
    total: items.length,
    unit: 'slides',
  };
}

function headingOf(blocks: unknown[], level?: number): Rec | undefined {
  return blocks
    .filter(isRec)
    .find((b) => b.type === 'heading' && (level === undefined || b.level === level));
}

function blockTypes(blocks: unknown[]): string {
  const types = blocks.filter(isRec).map((b) => plain(b.type));
  return [...new Set(types.filter(Boolean))].join(' · ');
}

function pagePreview(bp: Rec): Omit<DemoPreview, 'kind' | 'title' | 'summary'> {
  const sections = arr(isRec(bp.page) ? bp.page.sections : []).filter(isRec);
  const items = sections.map((section) => {
    const blocks = arr(section.blocks);
    const heading = headingOf(blocks);
    const callout = blocks.filter(isRec).find((b) => b.type === 'callout');
    return {
      label: plain(heading?.text) || plain(callout?.title) || titleCase(String(section.id ?? '')),
      meta: blockTypes(blocks),
    };
  });
  const hero = headingOf(arr(sections[0]?.blocks));
  return {
    lead: {
      eyebrow: plain(hero?.eyebrow),
      heading: plain(hero?.text) || plain(bp.name),
      sub: plain(hero?.subtitle, 120) || plain(bp.description, 120),
    },
    items: items.slice(0, PREVIEW_ITEMS),
    total: items.length,
    unit: 'sections',
  };
}

function docPreview(bp: Rec): Omit<DemoPreview, 'kind' | 'title' | 'summary'> {
  const blocks = arr(isRec(bp.doc) ? bp.doc.blocks : []);
  const items: DemoPreviewItem[] = [];
  let current: { label: string; types: unknown[] } | null = null;
  const flush = () => {
    if (current) items.push({ label: current.label, meta: blockTypes(current.types) });
  };
  for (const block of blocks) {
    if (isRec(block) && block.type === 'heading' && block.level === 2) {
      flush();
      current = { label: plain(block.text), types: [] };
    } else if (current) {
      current.types.push(block);
    }
  }
  flush();
  const title = headingOf(blocks, 1);
  return {
    lead: {
      eyebrow: plain(title?.eyebrow),
      heading: plain(title?.text) || plain(isRec(bp.doc) ? bp.doc.title : '') || plain(bp.name),
      sub: plain(title?.subtitle, 120) || plain(bp.description, 120),
    },
    items: items.filter((i) => i.label).slice(0, PREVIEW_ITEMS),
    total: items.length,
    unit: 'sections',
  };
}

/**
 * The static preview of a validated blueprint. Pure and deterministic: the
 * same blueprint always gives the same preview.
 */
export function demoPreview(blueprint: unknown, kind: DemoKind): DemoPreview {
  const bp = isRec(blueprint) ? blueprint : {};
  const body =
    kind === 'deck'
      ? deckPreview(bp)
      : kind === 'page'
        ? pagePreview(bp)
        : kind === 'doc'
          ? docPreview(bp)
          : appPreview(bp);
  return { kind, title: plain(bp.name), summary: plain(bp.description, 160), ...body };
}

/** The player page for a kind: `index.html` for apps, `<kind>.html` otherwise. */
export function playerEntry(kind: DemoKind): string {
  return kind === 'app' ? 'index.html' : `${kind}.html`;
}

/**
 * The full-screen player URL for a share payload: the kind's entry under
 * `playerDir` with the blueprint in the `#bp=` fragment, which never reaches
 * the server.
 */
export function demoPlayerUrl(
  playerDir: string,
  kind: DemoKind,
  encoded: string,
  options: { devtools?: boolean } = {}
): string {
  const dir = playerDir.endsWith('/') ? playerDir : `${playerDir}/`;
  const query = options.devtools === false ? '?devtools=0' : '';
  return `${dir}${playerEntry(kind)}${query}${blueprintShareFragment(encoded)}`;
}

export interface LoadedDemo {
  readonly preview: DemoPreview;
  /** The player inside the frame (DevTools hidden for decks, pages and docs). */
  readonly frameSrc: string;
  /** The same blueprint in the full player, for "Open in player". */
  readonly openHref: string;
}

/** The workspace root: the nearest folder up from `start` with pnpm-workspace.yaml. */
export function workspaceRoot(start = process.cwd()): string {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) throw new Error(`No pnpm-workspace.yaml above ${start}`);
    dir = parent;
  }
}

/**
 * Reads, validates and encodes an area's demo blueprint at build time. Throws
 * (and so fails the build) when the file is missing, invalid, of another kind
 * or too large for a share link, so a broken demo never ships.
 */
export async function loadAreaDemo(
  demo: AreaDemo,
  playerDir: string,
  root = workspaceRoot()
): Promise<LoadedDemo> {
  const file = resolve(root, demo.blueprint);
  const inside = relative(root, file);
  if (isAbsolute(demo.blueprint) || inside.startsWith(`..${sep}`) || inside === '..') {
    throw new Error(`Demo blueprint must live in the workspace: ${demo.blueprint}`);
  }
  const loaded = await loadUntrustedDocument(readFileSync(file, 'utf8'));
  if (!loaded.success) {
    const issues = loaded.issues.map((i) => i.message).join('; ');
    throw new Error(`Demo blueprint ${demo.blueprint} is invalid: ${issues}`);
  }
  const detected = detectBlueprintKind(loaded.blueprint);
  const kind = detected.ok ? detected.kind : 'app';
  if (kind !== demo.kind) {
    throw new Error(`Demo blueprint ${demo.blueprint} is a ${kind}, not a ${demo.kind}`);
  }
  const encoded = await encodeBlueprintShare(loaded.blueprint);
  return {
    preview: demoPreview(loaded.blueprint, demo.kind),
    frameSrc: demoPlayerUrl(playerDir, demo.kind, encoded, { devtools: demo.kind === 'app' }),
    openHref: demoPlayerUrl(playerDir, demo.kind, encoded),
  };
}
