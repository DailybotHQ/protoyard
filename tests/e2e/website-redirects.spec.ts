import { expect, test } from '@playwright/test';

/**
 * The composed public site (`protoyard showcase --with-website`): the website
 * owns `/`, the gallery lives under `/gallery/`, and every old gallery path
 * is a static redirect page that lands on its `/gallery/` equivalent. The
 * local static server does not read `_redirects` (Cloudflare Pages does), so
 * this checks the fallback pages every host serves.
 *
 * Its server starts with PROTOYARD_E2E_WEBSITE=1 or when this spec is named on
 * the command line (see playwright.config.ts); otherwise the spec skips.
 */
const PORT = Number(process.env.PROTOYARD_E2E_WEBSITE_PORT ?? 4503);
const SITE = `http://127.0.0.1:${PORT}`;

test.skip(process.env.PROTOYARD_E2E_WEBSITE !== '1', 'composed-site server not started');

test('the site root is the website @desktop', async ({ page }) => {
  await page.goto(`${SITE}/`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Build prototypes that feel real.' })
  ).toBeVisible();
  await expect(page).toHaveURL(`${SITE}/`);
});

test('/gallery/ is the gallery, and its logo leads back to the website', async ({ page }) => {
  await page.goto(`${SITE}/gallery/`);
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Prototypes' })).toHaveAttribute('href', '/gallery/');
  await expect(nav.getByRole('link', { name: 'Marketplace' })).toHaveAttribute(
    'href',
    '/gallery/marketplace/'
  );
  await expect(page.getByRole('link', { name: 'Protoyard home' })).toHaveAttribute('href', '/');
});

for (const old of ['marketplace/', 'play/', 'docs/', 'docs/quickstart/']) {
  test(`/${old} redirects to /gallery/${old} @desktop`, async ({ page }) => {
    await page.goto(`${SITE}/${old}`);
    await expect(page).toHaveURL(`${SITE}/gallery/${old}`);
  });
}

test('a /play/ share link keeps its fragment through the redirect @desktop', async ({ page }) => {
  await page.goto(`${SITE}/play/#bp=example`);
  await expect(page).toHaveURL(`${SITE}/gallery/play/#bp=example`);
});

test('the redirect page works without JavaScript (meta refresh) @desktop', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  try {
    await page.goto(`${SITE}/marketplace/`);
    await expect(page).toHaveURL(`${SITE}/gallery/marketplace/`);
  } finally {
    await context.close();
  }
});
