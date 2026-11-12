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

Art direction and slots: [docs/ILLUSTRATIONS.md](docs/ILLUSTRATIONS.md).
