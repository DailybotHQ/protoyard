import type { Status } from './status.ts';

/**
 * /cloud/ content. Cloud does not exist yet: every Cloud item is Planned, with
 * no dates and no prices. Open-source items link to the page that proves them.
 */
export interface CloudItem {
  readonly title: string;
  readonly body: string;
  readonly status: Status;
  /** `area:<slug>` or `gallery:<path>` for items that exist today. */
  readonly proof?: string;
}

export const TODAY: readonly CloudItem[] = [
  {
    title: 'Prototypes that behave',
    body: 'Apps, decks, pages and documents with a browser database, scenarios, personas and time.',
    status: 'available',
    proof: 'area:apps',
  },
  {
    title: 'Agents in the loop',
    body: 'A JSON CLI, a local MCP server and an agent skill.',
    status: 'available',
    proof: 'area:agents',
  },
  {
    title: 'Share without a server',
    body: 'Player share links, static exports and opt-in review comments.',
    status: 'available',
    proof: 'area:player',
  },
  {
    title: 'Locked design systems',
    body: 'Create, review, approve and lock a brand system.',
    status: 'available',
    proof: 'area:design-systems',
  },
];

export const PLANNED: readonly CloudItem[] = [
  {
    title: 'Accounts and workspaces',
    body: 'Sign in, keep prototypes in a shared workspace and pick up on any device.',
    status: 'planned',
  },
  {
    title: 'Real-time multiplayer',
    body: 'People and agents edit the same prototype at once, with cursors and presence.',
    status: 'planned',
  },
  {
    title: 'Hosted previews',
    body: 'A link for every version, on an isolated preview domain.',
    status: 'planned',
  },
  {
    title: 'Versions and approvals',
    body: 'Immutable versions, comments and approval tied to an exact version.',
    status: 'planned',
  },
];
