import type { Area } from '../schema.ts';

export const apps: Area = {
  id: 'apps',
  slug: 'apps',
  name: 'Apps',
  status: 'available',
  headline: 'Apps that behave like products.',
  summary:
    'Each prototype is an independent Vite and Svelte app with its own browser database, services, roles and scenarios. Click through real flows, reload, and the data is still there.',
  card: 'Working apps with persistent data, roles and scenarios.',
  art: 'area-apps',
  demo: {
    blueprint: 'blueprints/crm.json',
    kind: 'app',
    label: 'A CRM generated from one blueprint',
    limits: 'Runs in your browser on fictional data. Nothing is sent to a server.',
  },
  stories: [
    {
      title: 'Data that stays.',
      body: 'Every prototype keeps its own IndexedDB database. Create a record, reload, and it is still there. Mutations go through services that check permissions and validate input, like a real backend would.',
    },
    {
      title: 'Worlds on demand.',
      body: 'Scenarios rebuild the whole world from a seed: an empty account, a mature company, a broken integration. The same seed always gives the same data, so a review is reproducible.',
    },
    {
      title: 'Personas and time.',
      body: 'Switch persona and the app respects their role. Move the simulated clock forward and timelines, due dates and notifications follow.',
    },
    {
      title: 'Built from kits.',
      body: 'Tables, boards, calendars, charts, analytics, SaaS flows and assistants come ready. A blueprint picks them; you edit the data, not the screens.',
    },
  ],
  how: {
    steps: [
      { title: 'Describe it', body: 'Write a brief or pick a blueprint from the catalog.' },
      {
        title: 'Generate',
        body: 'The generator writes a typed app: schema, services, scenarios and screens.',
      },
      {
        title: 'Explore',
        body: 'Run it, switch personas and scenarios in DevTools, and iterate on the blueprint.',
      },
      { title: 'Ship', body: 'Validate, export a portable ZIP, or publish a static build.' },
    ],
    architecture:
      'A blueprint is data. @protoyard/blueprint validates it, the CLI generates the app, @protoyard/runtime composes the database, scenarios, policy and simulated time, and the UI comes from Texuli components.',
  },
  quickstart: {
    commands: [
      'npm create protoyard my-yard',
      'cd my-yard',
      'protoyard generate pipeline --blueprint crm',
      'protoyard dev pipeline',
    ],
    note: 'Needs Node.js 24. Inside the Protoyard repository, prefix commands with pnpm.',
  },
  recipes: [
    {
      title: 'From a brief',
      body: 'Turn a paragraph into a reviewed blueprint and an app.',
      guide: 'brief_to_prototype',
    },
    {
      title: 'Scenarios',
      body: 'Design deterministic worlds, personas and time.',
      guide: 'scenarios',
    },
    { title: 'Rich views', body: 'Boards, calendars, timelines, grids and maps.', guide: 'views' },
    {
      title: 'Analytics',
      body: 'KPI tiles, funnels and cohorts on generated events.',
      guide: 'analytics',
    },
  ],
  agents: {
    body: 'Every command takes --json, so an agent can generate, validate and inspect an app without parsing prose. The agent guide covers the full build loop.',
    commands: [
      'protoyard generate pipeline --blueprint crm --json',
      'protoyard validate pipeline --json',
    ],
  },
  related: ['player', 'design-systems', 'agents'],
};
