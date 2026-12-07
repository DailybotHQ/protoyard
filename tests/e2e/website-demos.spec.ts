import { expect, test } from '@playwright/test';
import { AREAS } from '../../apps/website/src/data/areas/index.ts';
import { waitForPrototypeReady } from './support/ready.ts';

/**
 * Area landing demos on the built website (playwright.config.ts serves it
 * with the real player at /gallery/player/): a static preview first, the
 * live player after Start, one island besides the appearance switcher.
 */
/**
 * On 127.0.0.1 the player asks whether `protoyard quick serve` serves it
 * (packages/player/src/live-reload.ts); a static server answers 404, which is
 * the expected "no" and never happens on a real host.
 */
const QUICK_SERVE_PROBE = '/__protoyard/serve.json';
const WEBSITE_URL = `http://127.0.0.1:${process.env.PROTOYARD_E2E_WEBSITE_PORT || '4871'}`;

test.skip(
  process.env.PROTOYARD_E2E_WEBSITE !== '1',
  'Website server not started (PROTOYARD_E2E_WEBSITE=1)'
);

for (const area of AREAS) {
  test(`${area.slug}: preview first, then the live player on Start`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      // A failed request is recorded with its URL below; its console line has none.
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
        errors.push(`console: ${message.text()}`);
      }
    });
    page.on('response', (response) => {
      const url = new URL(response.url());
      if (response.status() >= 400 && url.pathname !== QUICK_SERVE_PROBE) {
        errors.push(`${response.status()}: ${response.url()}`);
      }
    });

    await page.goto(`${WEBSITE_URL}/areas/${area.slug}/`);
    const band = page.locator('#demo');
    const preview = band.locator('[data-demo-preview]');
    const live = band.locator('iframe[data-demo-live]');

    // Before Start: the static preview, no player frame.
    await expect(preview).toBeVisible();
    await expect(preview.locator('.demo-preview')).toBeVisible();
    await expect(live).toHaveCount(0);
    await expect(band.locator('[data-demo-limits]')).toHaveText(area.demo.limits);
    const open = band.locator('a[data-demo-open]');
    await expect(open).toHaveAttribute(
      'href',
      new RegExp(
        `^/gallery/player/${area.demo.kind === 'app' ? 'index' : area.demo.kind}\\.html#bp=1\\.`
      )
    );

    // One island besides the header's appearance switcher.
    const islands = page.locator('astro-island');
    expect(await islands.count()).toBeLessThanOrEqual(2);
    await expect(page.locator('astro-island[component-url*="DemoPlayer"]')).toHaveCount(1);

    // Start (enabled once the island hydrated on visibility).
    const start = band.getByRole('button', { name: 'Start demo' });
    await start.scrollIntoViewIfNeeded();
    await expect(start).toBeEnabled({ timeout: 15_000 });
    await start.click();

    await expect(live).toBeVisible({ timeout: 30_000 });
    await expect(preview).toBeHidden();
    await expect(live).toHaveAttribute('title', /^Live demo: /);
    await expect(live).toBeFocused();
    await waitForPrototypeReady(page, {
      slug: `website ${area.slug}`,
      root: page.frameLocator('#demo iframe[data-demo-live]'),
      timeoutMs: 45_000,
    });
    await expect(band.locator('[data-demo-limits]')).toBeVisible();

    expect(errors).toEqual([]);
  });
}
