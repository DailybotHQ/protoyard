# Website

`protoyard.app` is two static builds composed into one site
([ADR-048](DECISIONS.md#adr-048--a-narrative-website-separate-from-the-gallery)):

- the **website** (`apps/website`, private, never published) at `/`;
- the **gallery** and marketplace, with every live demo and the player, under `/gallery/`.

Protoyard Cloud appears only as Planned. The open-core boundary is
[ADR-049](DECISIONS.md#adr-049--open-core-what-stays-here-and-what-cloud-adds).

## Routes

| Route | Source | What it is |
| --- | --- | --- |
| `/` | `src/pages/index.astro` from `HOME_BANDS` | The narrative home, in nine bands |
| `/areas/` | `src/pages/areas/index.astro` | The area catalog |
| `/areas/<slug>/` | `AreaLayout.astro` from the area registry | One landing per area, with a live demo |
| `/areas/<slug>.md`, `/areas/index.json`, `/llms.txt` | `src/lib/twins.ts` | The same content for agents |
| `/cloud/` | `src/pages/cloud.astro` from `src/data/cloud.ts` | What works today, and what Cloud plans |
| `/perf/` | `src/perf/budgets.ts` | The published weight budgets |
| `/404.html`, `/robots.txt`, `/sitemap.xml` | `src/pages/` | Site plumbing; the sitemap needs `WEBSITE_SITE` |

## How content is organized

**The home**
- One ordered list, `HOME_BANDS` in `src/components/sections/home/home-content.ts`.
- Reordering the home means reordering the array.
- The proof numbers (kinds, templates, blueprints, npm packages) are computed from the
  workspace at build time (`src/lib/proof.ts`), never typed by hand.
- `OFFERS` holds the Open source / Cloud band. Open source comes first.

**Area landings**
- One typed record per area in `src/data/areas/entries/`.
- `AreaLayout` renders the fixed band order behind a sticky subnav: hero → demo → stories →
  how it works → quickstart → recipes → for agents → next steps.
- The same record feeds the area card, the Markdown twin, `index.json` and `llms.txt`.

**Demos**
- Each area has one `client:visible` island. It starts as a static preview built from the
  blueprint and runs the real player in a frame after **Start**.
- The live demo needs the player under `/gallery/player/`, so it works in the composed
  site or the e2e server, not in `website dev` alone.
- The demo frame is a trusted first-party frame: its share link is built at build time from
  a repository blueprint (validated as untrusted input), and with `allow-scripts
  allow-same-origin` the sandbox does not isolate it from the page. Never take a demo
  blueprint or frame URL from the page URL or user input.

## Copy rules

Enforced by `apps/website/tests/copy-honesty.test.ts` and the registry tests:

- A headline has six words or fewer. A body has about 40 words.
- The home carries no code; commands live in quickstarts.
- Every quickstart command and option is checked against the real CLI
  (`apps/website/tests/areas.test.ts`).
- Every status is explicit: Available, In development or Planned. Every Cloud mention is
  Planned, with no dates and no prices.
- Every demo has a limits line.
- Banned: placeholder text, "coming soon", stale versions, unprovable superlatives, and
  simulated sign-in described as security.

## Art

- Each illustration slot keeps its prompt in `src/data/illustrations.json`.
- A missing file paints a seeded mosaic at the same aspect, so pages never break while the
  art is pending.
- Only the hero image loads eagerly.
- Art direction: [apps/website/docs/ILLUSTRATIONS.md](../apps/website/docs/ILLUSTRATIONS.md).

## Header and Cloud button

The header's Sign in button renders only when the build sets `PROTOYARD_CLOUD_URL` to an
https URL. Forks and self-hosted builds therefore never point at Protoyard Cloud. The
official deploy leaves it unset until Cloud exists.

## Quality gates

| Check | Command |
| --- | --- |
| Unit: registry, quickstarts, home, Cloud, copy, demos, art | `pnpm vitest run apps/website` |
| Build and `astro check` | `pnpm --filter @protoyard/website build` |
| Home order, proof and offers | `pnpm exec playwright test tests/e2e/website-home.spec.ts` |
| Live demos | `pnpm exec playwright test tests/e2e/website-demos.spec.ts` |
| Weight budgets at 1x and 2x | `pnpm exec playwright test tests/e2e/website-perf.spec.ts` |
| axe in light and dark, desktop and phone | `pnpm exec playwright test tests/e2e/website-a11y.spec.ts` |
| Composed site and redirects | `pnpm exec playwright test tests/e2e/website-redirects.spec.ts` |

**Servers behind the e2e specs**
- Naming a website spec starts its server: the website plus the player on port 4871
  (`PROTOYARD_E2E_WEBSITE_PORT`).
- The redirects spec builds the composed site on port 4503 (`PROTOYARD_E2E_SITE_PORT`).
- `PROTOYARD_E2E_GALLERY=0` skips the gallery server when only website specs run.

## Build and deploy

```bash
pnpm --filter @protoyard/website dev        # the website alone at http://127.0.0.1:4331
pnpm protoyard showcase --with-website --site https://protoyard.app   # the composed site in artifacts/showcase/
```

- Deploys run only through the manual `.github/workflows/website.yml` (Cloudflare Pages).
- That workflow needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets and
  the owner's go-ahead.
- Nothing deploys on merge. See [PUBLISHING](PUBLISHING.md#the-composed-public-site---with-website).
