# @protoyard/website

protoyard.app: the narrative landing, one landing per area, `/cloud/`, `/perf/`, `llms.txt`
and Markdown twins. Private and never published. The public site composes this build with
the gallery, which lives under `/gallery/`
([ADR-048](../../docs/DECISIONS.md#adr-048--a-narrative-website-separate-from-the-gallery)).

```bash
pnpm --filter @protoyard/website dev      # http://127.0.0.1:4331
pnpm --filter @protoyard/website build
pnpm vitest run apps/website
```

| Variable | Effect |
| --- | --- |
| `WEBSITE_BASE` | Base path (default `/`) |
| `WEBSITE_SITE` | Absolute site URL, for canonical links |
| `PROTOYARD_GALLERY_PATH` | Where the gallery lives in the composed site (default `/gallery/`) |
| `PROTOYARD_CLOUD_URL` | Shows the header's Sign in button. Only an https URL counts; unset by default |

Area demos: each landing's `demo` blueprint is read, validated and encoded at build time
(`src/lib/demo.ts`). The page ships a static preview built from the blueprint data and one
`client:visible` island; **Start demo** frames the real player at `<gallery path>player/` with
the blueprint in a `#bp=` share link, and **Open in player** opens the same link full screen.
The live demo needs the composed site (the player under the gallery);
`tests/e2e/website-demos.spec.ts` builds the player beside the website to test it.

Art direction and slots: [docs/ILLUSTRATIONS.md](docs/ILLUSTRATIONS.md).
