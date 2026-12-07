import type { Area } from '../schema.ts';

export const decks: Area = {
  id: 'decks',
  slug: 'decks',
  name: 'Decks',
  status: 'available',
  headline: 'Slides from data.',
  summary:
    'A deck is a JSON document: slides, layouts, steps and speaker notes. Present it, rehearse it, print it, or embed a working app inside a slide.',
  card: 'Slide decks with layouts, steps, presenter view and print.',
  art: 'area-decks',
  demo: {
    blueprint: 'blueprints/decks/protoyard-create-anything.json',
    kind: 'deck',
    label: 'The Create anything deck',
    limits: 'Runs in your browser. Fonts and images come from the deck itself.',
  },
  stories: [
    {
      title: 'Layouts, not pixels.',
      body: 'Pick a layout per slide and fill its slots. The deck stays consistent and readable on any screen, in light and dark.',
    },
    {
      title: 'Present for real.',
      body: 'Presenter view, overview, step reveals, keyboard controls and print to PDF are built in.',
    },
    {
      title: 'Lint before you talk.',
      body: 'deck lint flags overflowing text, missing alt text and weak contrast, with a reference to the exact slide.',
    },
  ],
  how: {
    steps: [
      { title: 'Write', body: 'Start from a brief, Markdown or an example deck.' },
      { title: 'Check', body: 'Lint the deck and inspect any slide by reference.' },
      { title: 'Present', body: 'Open it in the player or generate a prototype to customize.' },
    ],
    architecture:
      '@protoyard/decks holds the schema, layouts and checks with no Svelte; @protoyard/decks-ui renders the deck, presenter and print views on lazy chunks.',
  },
  quickstart: {
    commands: [
      'protoyard quick "A ten-slide talk introducing a fictional climbing gym" --kind deck --slug gym-talk',
      'protoyard deck lint gym-talk',
    ],
    note: 'quick makes a disposable exploration; generate turns a deck file into a prototype you keep.',
  },
  recipes: [
    { title: 'Deck JSON', body: 'Slides, layouts, steps and notes.', guide: 'decks' },
    {
      title: 'Blocks',
      body: 'Charts, tables, code and embedded apps inside slides.',
      guide: 'blocks',
    },
    { title: 'Kinds', body: 'How decks, pages and docs share one model.', guide: 'kinds' },
  ],
  agents: {
    body: 'deck capabilities lists every layout and block an agent may use; deck inspect resolves a slide reference so fixes land on the right slide.',
    commands: ['protoyard deck capabilities --json', 'protoyard deck lint gym-talk --json'],
  },
  related: ['pages', 'player', 'agents'],
};
