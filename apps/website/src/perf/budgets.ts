/**
 * Per-route weight budgets, in gzip bytes as transferred on first load.
 * tests/e2e/website-perf.spec.ts enforces them in Chromium at 1x and 2x, and
 * /perf/ publishes them. Raise a budget only with a reason and the measured
 * numbers; never silently.
 */
export interface RouteBudget {
  readonly route: string;
  readonly label: string;
  /** The HTML document. */
  readonly html: number;
  /** All JavaScript on first load (islands, appearance switcher). */
  readonly js: number;
  readonly css: number;
  /** Images on first load, at 2x density (the heavier case). */
  readonly images: number;
  /** Hydrated islands, appearance switcher included. */
  readonly islands: number;
  readonly reason: string;
}

const KB = 1024;

export const BUDGETS: readonly RouteBudget[] = [
  {
    route: '/',
    label: 'Home',
    html: 40 * KB,
    js: 30 * KB,
    css: 16 * KB,
    images: 450 * KB,
    islands: 2,
    reason: 'No islands besides appearance; nine bands of art, only the hero eager.',
  },
  {
    route: '/areas/',
    label: 'Area catalog',
    html: 25 * KB,
    js: 30 * KB,
    css: 16 * KB,
    images: 350 * KB,
    islands: 1,
    reason: 'Six cards with small art, no demo.',
  },
  {
    route: '/areas/apps/',
    label: 'Area landing (apps)',
    html: 30 * KB,
    js: 35 * KB,
    css: 16 * KB,
    images: 300 * KB,
    islands: 2,
    reason: 'One lazy demo island; the player loads only after Start.',
  },
  {
    route: '/areas/design-systems/',
    label: 'Area landing (largest share link)',
    html: 40 * KB,
    js: 35 * KB,
    css: 16 * KB,
    images: 300 * KB,
    islands: 2,
    reason:
      'The demo deck share link is carried in the page twice (about 13 KB each, before gzip).',
  },
  {
    route: '/cloud/',
    label: 'Cloud',
    html: 20 * KB,
    js: 30 * KB,
    css: 16 * KB,
    images: 300 * KB,
    islands: 1,
    reason: 'Text page with one banner.',
  },
];
