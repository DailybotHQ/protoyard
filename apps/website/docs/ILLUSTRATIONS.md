# Website illustrations

The art direction for protoyard.app follows Texuli's illustration template with a
Protoyard motif.

## Motif

A **yard of plots**. Each plot holds one small interface block, such as an app screen, a
slide, a page or a document, built from smaller cubes. Prototypes are many small, real
things on one shared ground. This is Protoyard's own image. Texuli's texel cubes are its
own; Protoyard reuses the craft, not the motif.

## Style

- Isometric 3D at about 30 degrees, soft studio light, gentle shadows.
- Palette: pearl and indigo (the site's accent), with **one amber accent** per image on
  the element that matters.
- One idea per image. No text, no logos, no people, no real products.
- Transparent background, so the art sits on the light and dark grounds.

## Files

| Size | Pixels | Use |
| --- | --- | --- |
| `plate` | 1600×1000 | home hero |
| `plate-square` | 1200×1000 | area landing heroes |
| `band` | 1600×700 | home bands |
| `banner` | 1920×640 | closing band, `/cloud/` hero |

- Format: WebP, quality 82, lossless alpha, at exactly the slot size.
- Path: `apps/website/public/<file>`, as named by the slot in `src/data/illustrations.json`.
- Every slot keeps its prompt in that manifest. Change the prompt there when the art
  changes, so the next image can be regenerated.
- A missing file paints a seeded mosaic at the same aspect (`SiteIllustration.astro`).
  Adding a file needs no code change.

## Loading

- Only the home hero loads eagerly (`eager`). Everything else is lazy.
- Pass `sizes` when the art renders small, for example in card grids.
