// @vitest-environment node
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { HOME_BANDS, OFFERS } from '../src/components/sections/home/home-content.ts';
import { slotIds } from '../src/lib/illustrations.ts';
import { resolveLink } from '../src/lib/links.ts';
import { computeProof } from '../src/lib/proof.ts';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const words = (t: string) => t.trim().split(/\s+/).length;

describe('home bands', () => {
  it('keep the narrative order', () => {
    expect(HOME_BANDS.map((b) => b.id)).toEqual([
      'hero',
      'pitch',
      'behavior',
      'areas',
      'agents',
      'design-systems',
      'ship',
      'open-cloud',
      'close',
    ]);
  });

  it('follow the copy rules and use one distinct art slot each', () => {
    const slots = slotIds();
    const used = new Set<string>();
    for (const band of HOME_BANDS) {
      expect(words(band.title), band.title).toBeLessThanOrEqual(6);
      expect(words(band.body), band.id).toBeLessThanOrEqual(45);
      expect(band.body).not.toMatch(/`|\$ /);
      expect(slots).toContain(band.art);
      expect(used.has(band.art)).toBe(false);
      used.add(band.art);
    }
  });

  it('resolve every link', () => {
    for (const band of HOME_BANDS)
      for (const l of band.links ?? []) expect(resolveLink(l.to)).toMatch(/^\//);
    expect(resolveLink('area:apps#quickstart')).toBe('/areas/apps/#quickstart');
    expect(resolveLink('gallery:play/')).toBe('/gallery/play/');
    expect(() => resolveLink('javascript:alert(1)')).toThrow();
  });
});

describe('offers', () => {
  it('lists open source first as Available and Cloud as Planned', () => {
    expect(OFFERS.map((o) => [o.name, o.status])).toEqual([
      ['Protoyard', 'available'],
      ['Protoyard Cloud', 'planned'],
    ]);
  });
});

describe('proof numbers', () => {
  it('are computed from the repository', () => {
    const proof = computeProof(REPO);
    expect(proof.packages).toBeGreaterThan(10);
    expect(proof.templates).toBeGreaterThan(5);
    expect(proof.appBlueprints).toBeGreaterThan(5);
    expect(proof.contentBlueprints).toBeGreaterThan(0);
    expect(computeProof('/nonexistent')).toEqual({
      packages: 0,
      templates: 0,
      appBlueprints: 0,
      contentBlueprints: 0,
      kinds: 0,
    });
    expect(proof.kinds).toBe(4);
  });
});
