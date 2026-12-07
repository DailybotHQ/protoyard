import type { Area } from '../schema.ts';

export const designSystems: Area = {
  id: 'design-systems',
  slug: 'design-systems',
  name: 'Design systems',
  status: 'available',
  headline: 'Your brand, locked in.',
  summary:
    'Create a design system from a few inputs or your brand, review it in a generated kit, approve it, and lock prototypes to it. A locked prototype cannot invent UI.',
  card: 'Brand design systems with kits, approval and locking.',
  art: 'area-design-systems',
  demo: {
    blueprint: 'blueprints/decks/everything.json',
    kind: 'deck',
    label: 'Every layout, ready to theme',
    limits: 'Shows the default theme. Your own design system applies in your workspace.',
  },
  stories: [
    {
      title: 'From brand to system.',
      body: 'Start from colors, a font and a shape, or import tokens, a stylesheet or a logo. Texuli compiles the result into light and dark themes that pass contrast checks.',
    },
    {
      title: 'Review in a kit.',
      body: 'ds kit generates a prototype that shows every allowed component and state, so a designer reviews the system, not a screenshot.',
    },
    {
      title: 'Locked means strict.',
      body: 'A locked prototype may only use the components and variants the system allows. Checks fail the build otherwise and tell the agent how to ask for a new component.',
    },
  ],
  how: {
    steps: [
      { title: 'Create', body: 'ds new from inputs, a theme or your brand files.' },
      { title: 'Review', body: 'ds kit builds a kit prototype to review.' },
      { title: 'Approve', body: 'ds approve records who approved which version.' },
      { title: 'Lock', body: 'ds use --lock binds a prototype to that exact version.' },
    ],
    architecture:
      'Texuli owns the design-system document and its compiler; Protoyard owns the workspace folder, the approval record, the component library and the lock checks.',
  },
  quickstart: {
    commands: [
      "protoyard ds new harbor --name Harbor --brand '#0f766e' --font Inter --shape rounded",
      'protoyard ds kit harbor',
    ],
    note: 'Approval is a record, not a proof: the guarantee is a reviewed commit.',
  },
  recipes: [
    { title: 'Design systems', body: 'Create, review, approve, lock.', guide: 'design_systems' },
    { title: 'Themes', body: 'The theme library and Theme Studio.', guide: 'themes' },
  ],
  agents: {
    body: 'When nothing in a locked system fits, the agent stops and asks. The skill, the MCP server and each prototype’s AGENTS.md carry that rule.',
    commands: ['protoyard ds list --json', 'protoyard check ds harbor-kit --json'],
  },
  related: ['apps', 'agents', 'decks'],
};
