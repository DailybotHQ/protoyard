import type { Area } from '../schema.ts';

export const pages: Area = {
  id: 'pages',
  slug: 'pages',
  name: 'Pages and docs',
  status: 'available',
  headline: 'Pages and documents, alive.',
  summary:
    'Landing pages with working forms and long documents with a table of contents and print styles, written as data and rendered with the same blocks as decks.',
  card: 'Landing pages with forms, and long-form documents.',
  art: 'area-pages',
  demo: {
    blueprint: 'blueprints/pages/tidewater-roasters-landing.json',
    kind: 'page',
    label: 'A fictional coffee roaster landing page',
    limits: 'Form responses stay in your browser. Nothing is sent anywhere.',
  },
  stories: [
    {
      title: 'Forms that answer.',
      body: 'A form on a page validates, saves responses to the browser database and shows them back, so a review feels like the launch.',
    },
    {
      title: 'Documents that read well.',
      body: 'Docs get a reading layout, a table of contents and print CSS. Reports, specs and guides look finished.',
    },
    {
      title: 'One set of blocks.',
      body: 'Hero bands, feature grids, charts and tables are shared with decks, so a story can move between formats.',
    },
  ],
  how: {
    steps: [
      { title: 'Write', body: 'Describe the page or document as sections and blocks.' },
      { title: 'Open', body: 'Play it in the browser or generate a prototype.' },
      { title: 'Share', body: 'Export a static build or a share link.' },
    ],
    architecture:
      '@protoyard/pages holds the page and doc schemas and form services; @protoyard/pages-ui renders the hosts, forms and print styles.',
  },
  quickstart: {
    commands: [
      'protoyard quick "A landing page for a fictional bike repair shop" --kind page --slug bike-shop',
    ],
    note: 'Use --kind doc for a long-form document.',
  },
  recipes: [
    { title: 'Pages', body: 'Hosts, sections, forms and responses.', guide: 'pages' },
    { title: 'Blocks', body: 'The shared content blocks.', guide: 'blocks' },
  ],
  agents: {
    body: 'Pages and docs validate like any blueprint, so an agent gets a list of issues instead of a broken render.',
    commands: ['protoyard list --kind blueprint --json'],
  },
  related: ['decks', 'player', 'apps'],
};
