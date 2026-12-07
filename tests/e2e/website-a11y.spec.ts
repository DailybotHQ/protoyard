import { expect, test } from '@playwright/test';
import { AREAS } from '../../apps/website/src/data/areas/index.ts';
import { expectAccessible } from './support/a11y.ts';

/**
 * axe (WCAG 2.1 A/AA, serious and critical fail) on every website route, in
 * light and dark, on the desktop (1280 px) and phone (Pixel 7) projects.
 */
const WEBSITE_URL = `http://127.0.0.1:${process.env.PROTOYARD_E2E_WEBSITE_PORT || '4871'}`;
const ROUTES = [
  '/',
  '/areas/',
  ...AREAS.map((a) => `/areas/${a.slug}/`),
  '/cloud/',
  '/perf/',
  '/404.html',
];

test.skip(
  process.env.PROTOYARD_E2E_WEBSITE !== '1',
  'Website server not started (PROTOYARD_E2E_WEBSITE=1)'
);

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme, reducedMotion: 'reduce' });
    for (const route of ROUTES) {
      test(`${route} has no serious axe violations`, async ({ page }, testInfo) => {
        await page.goto(`${WEBSITE_URL}${route}`);
        await expect(page.locator('html')).toHaveAttribute('data-tx-mode', colorScheme);
        await expectAccessible(page, testInfo, { label: `${colorScheme}${route}` });
      });
    }
  });
}
