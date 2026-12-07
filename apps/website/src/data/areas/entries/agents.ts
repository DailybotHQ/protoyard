import type { Area } from '../schema.ts';

export const agents: Area = {
  id: 'agents',
  slug: 'agents',
  name: 'For agents',
  status: 'available',
  headline: 'Built for humans and agents.',
  summary:
    'Coding agents drive Protoyard through a CLI with JSON output, a local MCP server and an installable skill. People review the result in the browser.',
  card: 'A JSON CLI, a local MCP server and an agent skill.',
  art: 'area-agents',
  demo: {
    blueprint: 'blueprints/crm.json',
    kind: 'app',
    label: 'What an agent generates from one blueprint',
    limits: 'The demo runs the result. Agents run the CLI in your workspace.',
  },
  stories: [
    {
      title: 'Answers, not prose.',
      body: 'Every command takes --json and returns a stable envelope with errors an agent can act on.',
    },
    {
      title: 'Tools over MCP.',
      body: 'protoyard mcp starts a local stdio server, so an agent can list, validate, generate and inspect without a shell.',
    },
    {
      title: 'A skill that knows the rules.',
      body: 'The protoyard skill teaches the build loop, the stop-and-ask rules and the checks, pinned and verified by checksums.',
    },
  ],
  how: {
    steps: [
      { title: 'Connect', body: 'Install the skill or point your agent at protoyard mcp.' },
      {
        title: 'Build',
        body: 'The agent generates, validates and fixes with structured feedback.',
      },
      { title: 'Review', body: 'You open the prototype, comment and approve.' },
    ],
    architecture:
      'The CLI, the MCP server and the skill share one command layer, so they never drift. The interface version and capability ids are reported by --version --json.',
  },
  quickstart: {
    commands: ['protoyard mcp', 'protoyard doctor --json'],
    note: 'Add protoyard mcp as a stdio server in your agent’s MCP settings.',
  },
  recipes: [
    { title: 'Agent guide', body: 'The build loop and prompts.', guide: 'agent_guide' },
    { title: 'MCP', body: 'Tools, envelopes and the trust boundary.', guide: 'mcp' },
    { title: 'Skill', body: 'Install, pin and upgrade the skill.', guide: 'skill' },
  ],
  agents: {
    body: 'This whole page is for agents too: read /llms.txt or this page’s Markdown twin.',
    commands: ['protoyard --version --json'],
  },
  related: ['apps', 'design-systems', 'player'],
};
