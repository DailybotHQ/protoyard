import type { Area } from '../schema.ts';

export const player: Area = {
  id: 'player',
  slug: 'player',
  name: 'Player',
  status: 'available',
  headline: 'Open it. Nothing to install.',
  summary:
    'The player opens app, deck, page and doc blueprints straight in the browser. No build, no install: paste a blueprint or follow a share link.',
  card: 'Run any blueprint in the browser, no install.',
  art: 'area-player',
  demo: {
    blueprint: 'blueprints/docs/northwind-quarterly-report.json',
    kind: 'doc',
    label: 'A fictional quarterly report',
    limits: 'The player runs prebuilt screens only. Custom code needs a generated prototype.',
  },
  stories: [
    {
      title: 'Share a link.',
      body: 'A share link carries the blueprint itself, so the person who opens it sees exactly what you saw.',
    },
    {
      title: 'Same data model.',
      body: 'Worlds, scenarios and personas work in the player too, stored in the viewer’s browser.',
    },
    {
      title: 'Grow when needed.',
      body: 'When a blueprint outgrows the player, generate a prototype from the same file and keep going.',
    },
  ],
  how: {
    steps: [
      { title: 'Pick', body: 'Choose a catalog blueprint or paste your own.' },
      { title: 'Play', body: 'The player validates it and renders the right host.' },
      { title: 'Share', body: 'Copy a share link or generate a prototype.' },
    ],
    architecture:
      '@protoyard/player is a prebuilt static app with one entry per kind; it validates blueprints with @protoyard/blueprint before rendering.',
  },
  quickstart: {
    commands: [
      'protoyard list --kind blueprint',
      'protoyard generate q3-report --blueprint northwind-quarterly-report',
    ],
    note: 'Or open the hosted player in the gallery and paste a blueprint; generate keeps a prototype you can change.',
  },
  recipes: [
    { title: 'Player', body: 'Entries, share links and limits.', guide: 'player' },
    { title: 'Quick', body: 'Disposable explorations and variants.', guide: 'quick' },
  ],
  agents: {
    body: 'An agent can hand a person a share link instead of a build, and the person can play it at once.',
    commands: ['protoyard blueprint validate my-idea.blueprint.json --json'],
  },
  related: ['apps', 'decks', 'pages'],
};
