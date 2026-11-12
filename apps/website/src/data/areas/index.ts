import { agents } from './entries/agents.ts';
import { apps } from './entries/apps.ts';
import { decks } from './entries/decks.ts';
import { designSystems } from './entries/design-systems.ts';
import { pages } from './entries/pages.ts';
import { player } from './entries/player.ts';
import type { Area, AreaId } from './schema.ts';

/** The area registry, in nav order. */
export const AREAS: readonly Area[] = [apps, decks, pages, designSystems, agents, player];

export function getArea(id: AreaId): Area {
  const area = AREAS.find((a) => a.id === id);
  if (!area) throw new Error(`Unknown area: ${id}`);
  return area;
}

export type { Area, AreaId } from './schema.ts';
