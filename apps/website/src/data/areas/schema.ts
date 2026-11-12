import type { SlotId } from '../../lib/illustrations.ts';
import type { Status } from '../status.ts';

/**
 * One area landing. Everything on an area page, its card, the nav, the
 * index.json, llms.txt and the Markdown twin comes from this record, so the
 * page and its machine-readable twins never disagree.
 */
export interface Area {
  readonly id: AreaId;
  /** Route: /areas/<slug>/ */
  readonly slug: string;
  readonly name: string;
  readonly status: Status;
  /** The hero promise: six words or fewer. */
  readonly headline: string;
  /** The job to be done, about 40 words. */
  readonly summary: string;
  /** One line for cards. */
  readonly card: string;
  readonly art: SlotId;
  readonly demo: AreaDemo;
  /** Three to five stories, each a headline and about 40 words. */
  readonly stories: readonly Story[];
  readonly how: How;
  readonly quickstart: Quickstart;
  readonly recipes: readonly Recipe[];
  readonly agents: AgentsBand;
  /** Related areas for the next-steps band. */
  readonly related: readonly AreaId[];
}

export type AreaId = 'apps' | 'decks' | 'pages' | 'design-systems' | 'agents' | 'player';

export interface AreaDemo {
  /** Blueprint under blueprints/ that the live demo opens in the player. */
  readonly blueprint: string;
  readonly kind: 'app' | 'deck' | 'page' | 'doc';
  readonly label: string;
  /** What the demo does not do. Required: every demo states its limits. */
  readonly limits: string;
}

export interface Story {
  readonly title: string;
  readonly body: string;
}

export interface How {
  readonly steps: readonly { readonly title: string; readonly body: string }[];
  /** One paragraph naming the packages involved. */
  readonly architecture: string;
}

export interface Quickstart {
  /** Shell lines. Lines starting with `protoyard` are checked against the CLI. */
  readonly commands: readonly string[];
  readonly note: string;
}

export interface Recipe {
  readonly title: string;
  readonly body: string;
  /** A public guide slug under the gallery docs (`decks`, `quick`…). */
  readonly guide: string;
}

export interface AgentsBand {
  readonly body: string;
  readonly commands: readonly string[];
}
