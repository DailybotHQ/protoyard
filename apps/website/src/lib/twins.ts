import type { Area } from '../data/areas/schema.ts';
import { STATUS_LABEL } from '../data/status.ts';

/**
 * The Markdown twin of an area landing: the same registry record as plain
 * text, for agents and readers that skip the HTML.
 */
export function areaMarkdown(area: Area, galleryDocs: (guide: string) => string): string {
  const lines: string[] = [
    `# ${area.name}: ${area.headline}`,
    '',
    `Status: ${STATUS_LABEL[area.status]}`,
    '',
    area.summary,
    '',
    '## Demo',
    '',
    `${area.demo.label} (\`${area.demo.blueprint}\`). Limits: ${area.demo.limits}`,
    '',
    '## Why',
    '',
    ...area.stories.flatMap((s) => [`### ${s.title}`, '', s.body, '']),
    '## How it works',
    '',
    ...area.how.steps.map((s, i) => `${i + 1}. **${s.title}.** ${s.body}`),
    '',
    area.how.architecture,
    '',
    '## Quickstart',
    '',
    '```bash',
    ...area.quickstart.commands,
    '```',
    '',
    area.quickstart.note,
    '',
    '## Recipes',
    '',
    ...area.recipes.map((r) => `- [${r.title}](${galleryDocs(r.guide)}): ${r.body}`),
    '',
    '## For agents',
    '',
    area.agents.body,
    '',
    '```bash',
    ...area.agents.commands,
    '```',
    '',
  ];
  return lines.join('\n');
}

/** llms.txt: what Protoyard is and where each area's Markdown twin lives. */
export function llmsTxt(areas: readonly Area[], link: (path: string) => string): string {
  return [
    '# Protoyard',
    '',
    '> Build prototypes that feel real. Real behavior. Fake infrastructure. Open source (MIT): independent, functional prototypes with a persistent browser database, deterministic scenarios, personas and simulated time, and no backend.',
    '',
    '## Areas',
    '',
    ...areas.map(
      (a) => `- [${a.name}](${link(`/areas/${a.slug}.md`)}): ${a.card} (${STATUS_LABEL[a.status]})`
    ),
    '',
    '## More',
    '',
    `- [Area index (JSON)](${link('/areas/index.json')})`,
    `- [Protoyard Cloud](${link('/cloud/')}): planned, not available`,
    '- [Source](https://github.com/DailybotHQ/protoyard)',
    '',
  ].join('\n');
}
