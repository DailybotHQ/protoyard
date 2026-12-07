import manifest from '../data/illustrations.json';

export type SlotSize = keyof typeof manifest.sizes;
export type SlotId = keyof typeof manifest.slots;

export interface Slot {
  readonly id: SlotId;
  readonly size: SlotSize;
  readonly width: number;
  readonly height: number;
  readonly file: string;
  readonly prompt: string;
}

export function slotIds(): SlotId[] {
  return Object.keys(manifest.slots) as SlotId[];
}

export function getSlot(id: SlotId): Slot {
  const raw = manifest.slots[id];
  const size = raw.size as SlotSize;
  const { width, height } = manifest.sizes[size];
  return { id, size, width, height, file: raw.file, prompt: raw.prompt };
}

/** Deterministic 32-bit hash of a string (FNV-1a). */
export function hashSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small seeded generator, so the fallback is stable per slot. */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MosaicCell {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** 0 = accent, 1–3 = neutral steps, 4 = the single highlight. */
  readonly tone: 0 | 1 | 2 | 3 | 4;
}

/**
 * The fallback art: a seeded mosaic of square cells at the slot's aspect.
 * Same slot, same picture; no randomness at runtime.
 */
export function mosaic(id: string, width: number, height: number, cell = 50): MosaicCell[] {
  const next = rng(hashSeed(id));
  const cols = Math.floor(width / cell);
  const rows = Math.floor(height / cell);
  const cells: MosaicCell[] = [];
  let highlight = false;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const v = next();
      // Denser toward the center so the slot reads as one shape.
      const dx = (c + 0.5) / cols - 0.5;
      const dy = (r + 0.5) / rows - 0.5;
      const center = 1 - Math.min(1, Math.sqrt(dx * dx + dy * dy) * 1.6);
      if (v > center * 0.9) continue;
      let tone: MosaicCell['tone'] = v < 0.08 ? 0 : v < 0.3 ? 1 : v < 0.55 ? 2 : 3;
      if (!highlight && center > 0.75 && v < 0.2) {
        tone = 4;
        highlight = true;
      }
      const inset = cell * 0.08;
      cells.push({ x: c * cell + inset, y: r * cell + inset, size: cell - inset * 2, tone });
    }
  }
  return cells;
}
