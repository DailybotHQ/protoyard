import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { BUDGETS } from '../../apps/website/src/perf/budgets.ts';

/**
 * Per-route weight budgets for the website (apps/website/src/perf/budgets.ts),
 * measured on first load in Chromium at 1x and 2x density. Text assets are
 * gzipped here, so the numbers do not depend on the test server compressing.
 */
const WEBSITE_URL = `http://127.0.0.1:${process.env.PROTOYARD_E2E_WEBSITE_PORT || '4871'}`;

test.skip(
  process.env.PROTOYARD_E2E_WEBSITE !== '1',
  'Website server not started (PROTOYARD_E2E_WEBSITE=1)'
);

for (const scale of [1, 2] as const) {
  test.describe(`at ${scale}x`, () => {
    test.use({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: scale });

    for (const budget of BUDGETS) {
      test(`${budget.route} stays within its budget @desktop`, async ({ page }) => {
        const totals = { html: 0, js: 0, css: 0, images: 0 };
        const unread: string[] = [];
        const pending: Promise<void>[] = [];
        page.on('response', (response) => {
          const type = response.request().resourceType();
          pending.push(
            response
              .body()
              .then((body) => {
                if (type === 'document') totals.html += gzipSync(body).length;
                else if (type === 'script') totals.js += gzipSync(body).length;
                else if (type === 'stylesheet') totals.css += gzipSync(body).length;
                else if (type === 'image') totals.images += body.length;
              })
              .catch(() => {
                unread.push(response.url());
              })
          );
        });
        await page.goto(`${WEBSITE_URL}${budget.route}`, { waitUntil: 'networkidle' });
        await Promise.all(pending);
        const islands = await page.locator('astro-island').count();
        const eager = await page.locator('img[loading="eager"]').count();
        test.info().annotations.push({
          type: 'weight',
          description: JSON.stringify({ scale, ...totals, islands }),
        });
        expect(unread, 'responses the test could not measure').toEqual([]);
        expect(totals.html, 'HTML gzip bytes').toBeLessThanOrEqual(budget.html);
        expect(totals.js, 'JS gzip bytes').toBeLessThanOrEqual(budget.js);
        expect(totals.css, 'CSS gzip bytes').toBeLessThanOrEqual(budget.css);
        expect(totals.images, 'image bytes').toBeLessThanOrEqual(budget.images);
        expect(islands, 'hydrated islands').toBeLessThanOrEqual(budget.islands);
        expect(eager, 'eager images').toBeLessThanOrEqual(1);
      });
    }
  });
}
