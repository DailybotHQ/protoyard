import { expect, test } from '@playwright/test';
import { HOME_BANDS } from '../../apps/website/src/components/sections/home/home-content.ts';

/**
 * The narrative home on the built website (served by playwright.config.ts
 * with PROTOYARD_E2E_WEBSITE=1): bands in HOME_BANDS order, computed proof,
 * Cloud labeled Planned, and no islands besides the appearance switcher.
 */
const WEBSITE_URL = `http://127.0.0.1:${process.env.PROTOYARD_E2E_WEBSITE_PORT || '4871'}`;

test.skip(
  process.env.PROTOYARD_E2E_WEBSITE !== '1',
  'Website server not started (PROTOYARD_E2E_WEBSITE=1)'
);

test('the home tells the story in HOME_BANDS order', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${WEBSITE_URL}/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Build prototypes that feel real.'
  );
  const order = await page
    .locator('main [data-band]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-band')));
  expect(order).toEqual(HOME_BANDS.map((b) => b.id));
  expect(await page.locator('astro-island').count()).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('the proof row shows computed numbers', async ({ page }) => {
  await page.goto(`${WEBSITE_URL}/`);
  const values = await page.locator('[data-proof] li span:first-child').allTextContents();
  expect(values.length).toBeGreaterThanOrEqual(3);
  for (const v of values) expect(Number(v)).toBeGreaterThan(0);
});

test('Cloud is labeled Planned and open source Available', async ({ page }) => {
  await page.goto(`${WEBSITE_URL}/`);
  const offers = page.locator('[data-offers]');
  await expect(offers.locator('[data-offer="available"]')).toContainText('Available');
  await expect(offers.locator('[data-offer="planned"]')).toContainText('Planned');
  await expect(offers.locator('[data-offer="planned"]')).toContainText('Protoyard Cloud');
  // No Sign in button unless the build sets PROTOYARD_CLOUD_URL.
  await expect(page.locator('[data-cloud-cta]')).toHaveCount(0);
});

test('area cards lead to every area landing', async ({ page }) => {
  await page.goto(`${WEBSITE_URL}/`);
  const hrefs = await page
    .locator('[data-band="areas"] a')
    .evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(hrefs.length).toBe(6);
  for (const href of hrefs) {
    const res = await page.request.get(`${WEBSITE_URL}${href}`);
    expect(res.status(), String(href)).toBe(200);
  }
});
