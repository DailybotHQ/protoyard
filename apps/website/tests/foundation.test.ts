import { describe, expect, it } from 'vitest';
import manifest from '../src/data/illustrations.json';
import { STATUS_LABEL, STATUS_VARIANT } from '../src/data/status.ts';
import { getSlot, hashSeed, mosaic, slotIds } from '../src/lib/illustrations.ts';
import { cloudCta, galleryPath, withBase } from '../src/lib/site.ts';

describe('cloud CTA', () => {
  it('is hidden unless the build sets an https URL', () => {
    expect(cloudCta(undefined)).toBeNull();
    expect(cloudCta('')).toBeNull();
    expect(cloudCta('not a url')).toBeNull();
    expect(cloudCta('http://app.example.com')).toBeNull();
    expect(cloudCta('javascript:alert(1)')).toBeNull();
    expect(cloudCta('https://user:pw@app.example.com')).toBeNull();
  });

  it('renders Sign in for an https URL', () => {
    expect(cloudCta('https://app.example.com/')).toEqual({
      href: 'https://app.example.com/',
      label: 'Sign in',
    });
  });
});

describe('paths', () => {
  it('prefixes the base and keeps absolute URLs and anchors', () => {
    expect(withBase('/cloud/', '/')).toBe('/cloud/');
    expect(withBase('cloud/', '/sub')).toBe('/sub/cloud/');
    expect(withBase('https://example.com', '/sub/')).toBe('https://example.com');
    expect(withBase('#top', '/sub/')).toBe('#top');
  });

  it('puts the gallery under /gallery/ by default and honors an override', () => {
    expect(galleryPath('', undefined)).toBe('/gallery/');
    expect(galleryPath('docs/', undefined)).toBe('/gallery/docs/');
    expect(galleryPath('', '/showcase')).toBe('/showcase/');
    expect(galleryPath('play/', '/')).toBe('/play/');
  });
});

describe('art slots', () => {
  it('gives every slot a known size, a file and a prompt', () => {
    for (const id of slotIds()) {
      const slot = getSlot(id);
      expect(slot.width).toBeGreaterThan(0);
      expect(slot.height).toBeGreaterThan(0);
      expect(slot.file).toMatch(/^art\/[a-z0-9-]+\.webp$/);
      expect(slot.prompt.length).toBeGreaterThan(40);
      expect(slot.prompt).toMatch(/no text, no people/);
    }
    expect(Object.keys(manifest.slots)).toContain('home-hero');
  });

  it('paints a deterministic fallback mosaic per slot', () => {
    const a = mosaic('home-hero', 1600, 1000);
    expect(a.length).toBeGreaterThan(10);
    expect(mosaic('home-hero', 1600, 1000)).toEqual(a);
    expect(mosaic('home-pitch', 1600, 1000)).not.toEqual(a);
    expect(a.filter((c) => c.tone === 4).length).toBeLessThanOrEqual(1);
    for (const c of a) {
      expect(c.x + c.size).toBeLessThanOrEqual(1600);
      expect(c.y + c.size).toBeLessThanOrEqual(1000);
    }
    expect(hashSeed('x')).toBe(hashSeed('x'));
  });
});

describe('status', () => {
  it('labels every status explicitly', () => {
    expect(STATUS_LABEL).toEqual({
      available: 'Available',
      'in-development': 'In development',
      planned: 'Planned',
    });
    expect(Object.keys(STATUS_VARIANT).sort()).toEqual(Object.keys(STATUS_LABEL).sort());
  });
});
