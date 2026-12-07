import { describe, expect, it } from 'vitest';
import { PLANNED, TODAY } from '../src/data/cloud.ts';
import { resolveLink } from '../src/lib/links.ts';

describe('/cloud/ content', () => {
  it('labels every Cloud item Planned and every open-source item Available', () => {
    expect(PLANNED.length).toBeGreaterThan(0);
    for (const item of PLANNED) expect(item.status).toBe('planned');
    for (const item of TODAY) expect(item.status).toBe('available');
  });

  it('gives no dates or prices for Cloud', () => {
    const text = PLANNED.map((i) => `${i.title} ${i.body}`).join(' ');
    expect(text).not.toMatch(/\$|€|\bper (month|seat|user)\b|\b20\d\d\b|\bQ[1-4]\b|coming soon/i);
  });

  it('links every open-source item to its proof', () => {
    for (const item of TODAY) {
      expect(item.proof).toBeTruthy();
      expect(resolveLink(item.proof ?? '')).toMatch(/^\//);
    }
  });
});
