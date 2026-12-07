import type { Status } from '../../../data/status.ts';
import type { SlotId } from '../../../lib/illustrations.ts';

/**
 * The home, in order. Every band has one illustration slot, a headline of six
 * words or fewer and a body of about 40 words. The page renders this list as
 * is, so reordering the home means reordering this array.
 */
export interface HomeBand {
  readonly id: HomeBandId;
  readonly eyebrow?: string;
  readonly title: string;
  readonly body: string;
  readonly art: SlotId;
  readonly links?: readonly HomeLink[];
}

export type HomeBandId =
  | 'hero'
  | 'pitch'
  | 'behavior'
  | 'areas'
  | 'agents'
  | 'design-systems'
  | 'ship'
  | 'open-cloud'
  | 'close';

export interface HomeLink {
  readonly label: string;
  /** `area:<slug>`, `gallery:<path>`, `site:<path>` or an https URL. */
  readonly to: string;
  readonly primary?: boolean;
}

export interface Offer {
  readonly name: string;
  readonly status: Status;
  readonly body: string;
  readonly points: readonly string[];
  readonly link: HomeLink;
}

export const HOME_BANDS: readonly HomeBand[] = [
  {
    id: 'hero',
    eyebrow: 'Open source · MIT',
    title: 'Build prototypes that feel real.',
    body: 'Real behavior. Fake infrastructure. Every prototype is an independent app with its own browser database, scenarios, personas and simulated time, so people react to the product, not to a picture of it.',
    art: 'home-hero',
    links: [
      { label: 'Try it in your browser', to: 'gallery:play/', primary: true },
      { label: 'Explore the gallery', to: 'gallery:' },
      { label: 'Get started', to: 'area:apps#quickstart' },
    ],
  },
  {
    id: 'pitch',
    title: 'One brief. Four kinds.',
    body: 'Describe what you want and Protoyard makes an app, a slide deck, a landing page or a document. Each one is data you can review, version and regenerate.',
    art: 'home-pitch',
    links: [{ label: 'What you can build', to: 'site:/areas/' }],
  },
  {
    id: 'behavior',
    title: 'It behaves like the product.',
    body: 'Records persist across reloads. Roles limit what each persona can do. Scenarios rebuild a whole world from a seed. A clock you control moves deadlines and timelines forward.',
    art: 'home-behavior',
    links: [{ label: 'See an app', to: 'area:apps' }],
  },
  {
    id: 'areas',
    title: 'Everything a product shows.',
    body: 'Apps with real flows, decks you can present, pages with working forms and documents that read well, all from the same blocks and themes.',
    art: 'home-areas',
  },
  {
    id: 'agents',
    title: 'Built for humans and agents.',
    body: 'Agents drive Protoyard through a JSON CLI, a local MCP server and an installable skill. People review the result in the browser, comment, and approve.',
    art: 'home-agents',
    links: [{ label: 'For agents', to: 'area:agents' }],
  },
  {
    id: 'design-systems',
    title: 'Your brand, locked in.',
    body: 'Turn your brand into a design system on Texuli, review it in a generated kit, approve it, and lock prototypes to it. A locked prototype cannot invent UI.',
    art: 'home-design-systems',
    links: [{ label: 'Design systems', to: 'area:design-systems' }],
  },
  {
    id: 'ship',
    title: 'Share it in minutes.',
    body: 'Export a portable ZIP, publish a static build, send a player share link or hand a reviewer a build with comments turned on. No backend to run.',
    art: 'home-ship',
    links: [{ label: 'Publishing guide', to: 'gallery:docs/publishing/' }],
  },
  {
    id: 'open-cloud',
    title: 'Open source. Cloud next.',
    body: 'Protoyard is open source and runs on your machine today. Protoyard Cloud is planned: the same workspace, hosted, with accounts and real-time collaboration.',
    art: 'home-open-cloud',
  },
  {
    id: 'close',
    title: 'Build your next prototype.',
    body: 'Start locally in a minute, or open a blueprint in the browser and decide later.',
    art: 'home-close',
    links: [
      { label: 'Get started', to: 'area:apps#quickstart', primary: true },
      { label: 'Explore the gallery', to: 'gallery:' },
    ],
  },
];

/** The two offers, open source first. Cloud stays Planned until it exists. */
export const OFFERS: readonly Offer[] = [
  {
    name: 'Protoyard',
    status: 'available',
    body: 'The open-source workspace. Runs locally, MIT licensed.',
    points: [
      'Apps, decks, pages and documents',
      'Browser database, scenarios, personas and time',
      'CLI, MCP server and agent skill',
      'Static export and publishing',
    ],
    link: { label: 'Get started', to: 'area:apps#quickstart' },
  },
  {
    name: 'Protoyard Cloud',
    status: 'planned',
    body: 'A hosted workspace on top of the open-source core.',
    points: [
      'Accounts and shared workspaces',
      'Real-time collaboration for people and agents',
      'Hosted previews and links',
    ],
    link: { label: 'About Cloud', to: 'site:/cloud/' },
  },
];
