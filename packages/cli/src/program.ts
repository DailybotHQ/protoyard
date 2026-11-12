import { Command, CommanderError, Option } from 'commander';
import { affectedCommand } from './commands/affected.ts';
import { artifactListCommand, artifactRecordCommand } from './commands/artifact.ts';
import { blueprintNewCommand, blueprintValidateCommand } from './commands/blueprint.ts';
import { budgetCommand } from './commands/budget.ts';
import { buildCommand } from './commands/build.ts';
import { checkDsCommand, checkTexuliCommand } from './commands/check.ts';
import { ciCheckCommand, ciInitCommand } from './commands/ci.ts';
import {
  commentsExportCommand,
  commentsImportCommand,
  commentsPullCommand,
} from './commands/comments.ts';
import {
  deckBlocksCommand,
  deckCapabilitiesCommand,
  deckFromMarkdownCommand,
  deckInspectCommand,
  deckLayoutsCommand,
  deckLintCommand,
  deckSchemaCommand,
} from './commands/deck.ts';
import { devCommand } from './commands/dev.ts';
import { doctorCommand } from './commands/doctor.ts';
import {
  dsAllowInitCommand,
  dsApproveCommand,
  dsExportCommand,
  dsMigrateCommand,
  dsNewCommand,
  dsUseCommand,
  dsValidateCommand,
} from './commands/ds.ts';
import { dsImportCommand } from './commands/ds-bundle.ts';
import {
  dsComponentApproveCommand,
  dsComponentApproveRequestCommand,
  dsComponentNewCommand,
  dsComponentRequestCommand,
} from './commands/ds-component.ts';
import { dsExtensionsCommand } from './commands/ds-extensions.ts';
import { registerDsKitCommand } from './commands/ds-kit.ts';
import { dsListCommand } from './commands/ds-list.ts';
import { registerDsReleaseCommands } from './commands/ds-releases.ts';
import { exportCommand } from './commands/export.ts';
import { galleryBuildCommand, galleryPreviewCommand } from './commands/gallery-build.ts';
import { generateCommand } from './commands/generate.ts';
import { indexCommand } from './commands/index-cmd.ts';
import { kitSyncCommand } from './commands/kit.ts';
import { listCommand } from './commands/list.ts';
import { mcpCommand } from './commands/mcp.ts';
import { newCommand } from './commands/new.ts';
import { previewCommand } from './commands/preview.ts';
import { publishCommand } from './commands/publish.ts';
import { registerQuick } from './commands/quick/register.ts';
import { reviewIndexCommand } from './commands/review-index.ts';
import {
  scenarioBenchCommand,
  scenarioListCommand,
  scenarioValidateCommand,
} from './commands/scenario.ts';
import { controlServerCommand, galleryCommand } from './commands/serve.ts';
import { showcaseCommand } from './commands/showcase.ts';
import { snapshotListCommand } from './commands/snapshot.ts';
import { specCommand } from './commands/spec.ts';
import { sweepCommand } from './commands/sweep.ts';
import {
  themeCreateCommand,
  themeExportCommand,
  themeImportCommand,
  themeListCommand,
  themeShowCommand,
  themeUseCommand,
} from './commands/theme.ts';
import { validateCommand } from './commands/validate.ts';
import { action, type RunnerEnv } from './lib/command.ts';
import { CliError, ExitCode, errorEnvelope, processStreams } from './lib/output.ts';
import { CLI_VERSION, INTERFACE_MAJOR } from './lib/workspace.ts';
import { PROVIDER_IDS } from './publish/index.ts';

const EXAMPLES = `
Examples:
  $ pnpm protoyard list --kind template
  $ pnpm protoyard new my-crm --template blank --name "My CRM"
  $ pnpm protoyard generate my-helpdesk --blueprint ./helpdesk.blueprint.json --dry-run
  $ echo "A salon that books appointments" | pnpm protoyard blueprint new salon.json --from-brief -
  $ pnpm protoyard dev my-crm --host
  $ pnpm protoyard validate my-crm --build
  $ pnpm protoyard export my-crm --base ./
  $ pnpm protoyard publish my-crm --provider cloudflare --dry-run
  $ pnpm protoyard publish --all --provider cloudflare --dry-run
  $ pnpm protoyard affected --since HEAD~1 --format csv
  $ pnpm protoyard ci init --with check,build --dry-run
  $ pnpm protoyard list --json | jq '.data.entries[].slug'

Every command accepts --json and returns { ok, command, data?, error? }.
Exit codes: 0 ok · 1 failure · 2 usage · 3 not found · 4 validation · 5 provider/auth.`;

export function createProgram(env: RunnerEnv): Command {
  const streams = env.streams ?? processStreams;
  const program = new Command('protoyard')
    .description('Build prototypes that feel real. Real behavior. Fake infrastructure.')
    .version(CLI_VERSION, '-v, --version')
    .option('--json', 'machine-readable output: one JSON envelope on stdout')
    .option('-y, --yes', 'never prompt; accept documented defaults (implied by CI=1)')
    .option('--cwd <dir>', 'run as if started in <dir>')
    .option(
      '--root <dir>',
      'workspace root (default: nearest pnpm-workspace.yaml; env PROTOYARD_ROOT)'
    )
    .option('-q, --quiet', 'only print essential output')
    .option('--no-color', 'disable colors (also NO_COLOR=1)')
    .showHelpAfterError('(run with --help for usage)')
    .configureOutput({
      writeOut: (s) => streams.stdout(s),
      writeErr: (s) => streams.stderr(s),
    })
    .addHelpText('after', EXAMPLES);

  const def = (name: string, handler: Parameters<typeof action>[1], allowNoWorkspace = false) =>
    action(name, handler, env, { allowNoWorkspace });

  program
    .command('doctor')
    .description(
      'check Node, pnpm, dependencies, layout, templates, git, Playwright and provider CLIs'
    )
    .option('--offline', 'skip provider authentication checks (no network)')
    .action(def('doctor', doctorCommand));

  const check = program
    .command('check')
    .description(
      'workspace checks that consumers can run (Texuli adoption, locked design systems)'
    );
  check
    .command('texuli')
    .description(
      'check that prototypes, templates and packages build their UI from Texuli (adoption rules)'
    )
    .option('--scope <path...>', 'only these paths (repeatable)')
    .option('--strict', 'fail on every violation, ignoring pending lists')
    .action(def('check texuli', checkTexuliCommand));
  check
    .command('ds')
    .description(
      'check that locked prototypes (designSystem.locked) draw their UI only with design-system components'
    )
    .argument('[slugs...]', 'prototype slugs (default: every locked prototype)')
    .option('--report', 'also check unlocked prototypes and list violations without failing')
    .option(
      '--render',
      'also build, serve and check each locked prototype in Chromium (every route, light and dark, phone and desktop)'
    )
    .option('--route <path...>', 'with --render: check only these hash routes (e.g. /settings)')
    .option('--baseline <file>', 'with --render: findings this baseline lists do not fail')
    .option(
      '--write-baseline <file>',
      'with --render: save the current findings as a baseline (a .json file under design-systems/, artifacts/ or tmp/)'
    )
    .option('--force', 'with --write-baseline: replace a file that is not a baseline')
    .option('--rebuild', 'with --render: build even when a fresh build exists')
    .action(def('check ds', checkDsCommand));

  program
    .command('sweep')
    .description(
      'visual sweep of a built prototype: light and dark, desktop and phone PNGs (needs Playwright)'
    )
    .argument('<slugs...>', 'one or more prototype slugs')
    .option(
      '--out <dir>',
      'output folder (default tmp/sweep/<slug>; with several slugs, <dir>/<slug>)'
    )
    .action(def('sweep', sweepCommand));

  program
    .command('list')
    .description('list prototypes and templates from the registry')
    .addOption(
      new Option('--kind <kind>', 'prototype, template, blueprint or all')
        .choices(['prototype', 'template', 'blueprint', 'all'])
        .default('all')
    )
    .option('--tag <tag>', 'only entries with this tag')
    .option('--category <category>', 'only this category')
    .option('--platform <platform>', 'desktop, mobile or responsive')
    .option('--search <text>', 'match name, slug, description, tags…')
    .addOption(
      new Option('--sort <field>', 'name or modified').choices(['name', 'modified']).default('name')
    )
    .option('--all', 'ignore the protoyard.workspace.json listing filter')
    .action(def('list', listCommand));

  program
    .command('index')
    .description('scan protoyard.json manifests (no code runs) and write .protoyard/registry.json')
    .option('--force', 'ignore the incremental cache')
    .action(def('index', indexCommand));

  program
    .command('affected')
    .description(
      'list prototype slugs affected by changes since a git ref (for selective CI builds)'
    )
    .requiredOption(
      '--since <ref>',
      'git ref to diff against (left side of <ref>...HEAD), e.g. HEAD~1 or origin/main'
    )
    .addOption(
      new Option('--format <fmt>', 'text summary or bare csv of slugs for shell use')
        .choices(['text', 'csv'])
        .default('text')
    )
    .action(def('affected', affectedCommand));

  program
    .command('new')
    .description('create prototypes/<slug> from a template or by remixing an existing prototype')
    .argument('<slug>', 'lowercase kebab-case folder name')
    .option('-t, --template <name>', 'template to copy (see `list --kind template`)')
    .option(
      '--from <slug>',
      'template or existing prototype to copy (prototypes win); gets a fresh id, name and storage namespace'
    )
    .option('--name <name>', 'display name (default: from the slug)')
    .option('--description <text>', 'one-line description')
    .option(
      '--ds <id>',
      'create it from a design system, locked to its approved version (template defaults to blank; refuses a template that is not lock-clean)'
    )
    .option(
      '--unlocked',
      'with --ds: bind without locking (allows a draft design system and any template)'
    )
    .option('--force', 'reuse an EXISTING EMPTY folder (never overwrites files)')
    .option('--no-install', 'skip `pnpm install` (link the package later)')
    .option(
      '--dry-run',
      'run every check (slug, source, destination, --ds) and print what would be created; writes nothing'
    )
    .action(def('new', newCommand));

  program
    .command('generate')
    .description(
      'create prototypes/<slug> from a data-only blueprint, or regenerate it after the blueprint changes'
    )
    .argument('<slug>', 'lowercase kebab-case folder name')
    .requiredOption('-b, --blueprint <file>', 'blueprint JSON file (see packages/blueprint)')
    .option('-t, --template <name>', 'base template (defaults from blueprint kind)')
    .option('--name <name>', 'display name (default: the blueprint name)')
    .option('--description <text>', 'one-line description (default: the blueprint description)')
    .option('--dry-run', 'validate and list (or plan) the files without writing anything')
    .option(
      '--force',
      'reuse an EXISTING EMPTY folder; when regenerating, overwrite hand-edited generated files'
    )
    .option(
      '--allow-drop',
      'when regenerating, allow dropping tables or fields (deletes their data)'
    )
    .option(
      '--ds <id>',
      'bind to a design system, locked to its approved version; regeneration keeps the binding and ignores the blueprint brand'
    )
    .option('--unlocked', 'with --ds: bind without locking (allows a draft design system)')
    .option('--no-install', 'skip `pnpm install` (link the package later)')
    .action(def('generate', generateCommand));

  registerQuick(program, def);

  const blueprintCmd = program
    .command('blueprint')
    .description('work with data-only blueprints (see packages/blueprint)');

  const commentsCmd = program
    .command('comments')
    .description('pull, export and import prototype review comments');
  commentsCmd
    .command('pull')
    .description('pull review comments from an endpoint or local adapter export')
    .argument('<slug>', 'prototype slug')
    .option('--from <url>', 'remote comments collection endpoint (GET only)')
    .option('--file <json>', 'local review adapter export file')
    .addOption(
      new Option('--format <format>', 'custom report format')
        .choices(['md', 'json'])
        .makeOptionMandatory()
    )
    .option('--out <file>', 'also write the selected format to this workspace file')
    .action(def('comments pull', commentsPullCommand));
  commentsCmd
    .command('export')
    .description('write the local adapter JSON format from the last pulled comments')
    .argument('<slug>', 'prototype slug')
    .option(
      '--out <file>',
      'output JSON file (default artifacts/review-comments/exports/<slug>.json)'
    )
    .action(def('comments export', commentsExportCommand));
  commentsCmd
    .command('import')
    .description('import a local adapter JSON export into the workspace comments cache')
    .argument('<slug>', 'prototype slug')
    .argument('<file>', 'local review adapter JSON export')
    .action(def('comments import', commentsImportCommand));

  blueprintCmd
    .command('validate')
    .description('validate a blueprint JSON file (exit 4 with path-specific issues)')
    .argument('<file>', 'blueprint JSON file')
    .action(def('blueprint validate', blueprintValidateCommand));
  blueprintCmd
    .command('new')
    .description(
      'write a validated blueprint from a product brief (offline, deterministic) and optionally generate it'
    )
    .argument('<file>', 'blueprint JSON file to write (inside the workspace)')
    .option('--from-brief <file>', 'brief text file, or - to read stdin')
    .option('-i, --interactive', 'answer a few questions on a terminal instead')
    .option(
      '--archetype <id>',
      'force an archetype (helpdesk, crm, booking, logistics, …, tracker)'
    )
    .option('--name <name>', 'product name (default: a fictional name)')
    .option('--force', 'replace an existing file')
    .option('--generate <slug>', 'then run `generate <slug>` with the new blueprint')
    .option('--dry-run', 'write nothing; with --generate, plan the prototype only')
    .option('--no-install', 'with --generate: skip `pnpm install`')
    .action(def('blueprint new', blueprintNewCommand));

  program
    .command('dev')
    .description("start ONLY that prototype's Vite dev server")
    .argument('<slug>')
    .option('-p, --port <port>', 'preferred port (the next free one is used if busy)', '5173')
    .option('--host', 'listen on the LAN and print a URL for phones')
    .action(def('dev', devCommand));

  program
    .command('mcp')
    .description('serve the Model Context Protocol over newline-delimited stdio JSON-RPC')
    .action(mcpCommand);

  program
    .command('validate')
    .description('check manifest, folder contract, package, scenarios, schema version and types')
    .argument('[slug]')
    .option('--all', 'validate every prototype sequentially')
    .option('--skip-typecheck', 'skip svelte-check')
    .option('--build', 'also run a production build')
    .option('--strict-spec', 'fail (not warn) when spec files are missing')
    .option('--check', 'never write: fail on a stale src/brand-theme.ts (implied in CI)')
    .action(def('validate', validateCommand));

  const buildOptions = (cmd: Command) =>
    cmd
      .option('--base <path>', 'public base: ./ (relocatable, default) or /sub/path/')
      .option('--include-devtools', 'ship the DevTools panel in the build')
      .option('--offline', 'add the opt-in offline service worker (sets PROTOYARD_OFFLINE=1)');

  buildOptions(
    program
      .command('build')
      .description('production build of one prototype (or --all) into artifacts/<slug>/dist')
      .argument('[slug]')
      .option('--all', 'build every prototype sequentially')
      .option(
        '--out <dir>',
        'custom output folder: under artifacts/ or tmp/, or a new/empty folder'
      )
      .option(
        '--allow-external-out',
        'permit an --out outside the workspace (must be new or empty)'
      )
  ).action(def('build', buildCommand));

  program
    .command('budget')
    .description('check initial JavaScript and CSS bundle sizes against configured budgets')
    .argument('[slug]', 'prototype slug (or use --all)')
    .option('--all', 'check every prototype sequentially')
    .option('--skip-build', 'read the existing build-manifest.json')
    .action(def('budget', budgetCommand));

  const ci = program.command('ci').description('scaffold and manage CI workflow templates');
  ci.command('init')
    .description(
      'render versioned workflow templates into .github/workflows/ (never changes repository settings)'
    )
    .addOption(new Option('--provider <id>', 'CI host').choices(['github']).default('github'))
    .option(
      '--with <list>',
      'comma-separated workflows: check,build,e2e,preview (default check,build)',
      'check,build'
    )
    .option('--deploy <target>', 'preview deploy target (sets {{PROVIDER}}; cloudflare)')
    .option(
      '--prototypes <csv>',
      'comma-separated prototype slugs for {{PROTOTYPES}} (default: all indexed prototypes)'
    )
    .option('--dry-run', 'print paths and unified diffs; write nothing')
    .option('--force', 'overwrite existing workflow files')
    .action(def('ci init', ciInitCommand));
  ci.command('check')
    .description(
      'report scaffolded workflows that are outdated or edited since `ci init` (reads only)'
    )
    .addOption(new Option('--provider <id>', 'CI host').choices(['github']).default('github'))
    .option('--strict', 'exit 4 when any workflow drifted')
    .action(def('ci check', ciCheckCommand));

  buildOptions(
    program
      .command('export')
      .description(
        'build and zip a prototype into artifacts/<slug>/<slug>.zip (or every prototype with --all)'
      )
      .argument('[slug]', 'prototype slug (or use --all)')
      .option('--all', 'export every prototype sequentially (continue past failures)')
      .option('--skip-build', 'zip the existing build (verified against build-manifest.json)')
      .addOption(
        new Option(
          '--target <target>',
          'zip (default) or artifact: a folder ready to publish as a Claude artifact'
        ).choices(['zip', 'artifact'])
      )
      .option(
        '--no-devtools',
        'artifact target: leave the DevTools panel out (included by default)'
      )
      .option('--comments', 'artifact target: declare the shared review-comment capabilities')
      .option('--dry-run', 'artifact target: check every artifact rule without writing the pack')
  ).action(def('export', exportCommand));

  const artifact = program
    .command('artifact')
    .description('record and inspect Claude artifact shares');
  artifact
    .command('record')
    .description('record the URL returned by the Claude Artifact tool')
    .argument('<slug>', 'prototype slug with a current artifact pack')
    .requiredOption('--url <url>', 'exact URL returned by the Claude Artifact tool')
    .action(def('artifact record', artifactRecordCommand));
  artifact
    .command('list')
    .description('list the latest recorded Artifact share for each prototype')
    .action(def('artifact list', artifactListCommand));

  program
    .command('preview')
    .description('serve artifacts/<slug>/dist like a static host (SPA fallback)')
    .argument('<slug>')
    .option('-p, --port <port>', 'preferred port', '4173')
    .option('--strict-port', 'fail instead of picking another port')
    .option('--host', 'listen on the LAN')
    .action(def('preview', previewCommand));

  buildOptions(
    program
      .command('publish')
      .description(
        'build, verify and deploy one or many prototypes to a static host. Without --dry-run it uploads a preview immediately, with no prompt (also with --all/--tag); only --production asks for --yes'
      )
      .argument('[slugs...]', 'one or more prototypes (or use --all / --tag)')
      .option('--all', 'every prototype, one after another')
      .option('--tag <tag>', 'every prototype with this tag')
      .addOption(
        new Option('--provider <id>', 'hosting provider (required unless --history)').choices([
          ...PROVIDER_IDS,
        ])
      )
      .option('--history', 'print the last recorded publishes (artifacts/publish/ledger.jsonl)')
      .option('--limit <n>', 'with --history: how many entries (default 20)')
      .option('--project <name>', 'provider project/site name (default protoyard-<slug>)')
      .option('--branch <name>', 'Cloudflare preview branch (lowercase letters, digits and dashes)')
      .option('--preview', 'preview deployment (default)')
      .option('--production', 'production deployment (requires --yes)')
      .option(
        '--dry-run',
        'build and verify, print the exact command, contact no provider (without it, publish deploys)'
      )
      .option(
        '--ensure-project',
        'Cloudflare: create the Pages project when missing (shown on dry-run; run on real publish)'
      )
      .option(
        '--comments [store]',
        'Cloudflare: shared review comments, d1 (default) or kv; adds dist/_worker.js and prints the one-time Wrangler setup (never run)'
      )
  ).action(def('publish', publishCommand));

  const scenario = program.command('scenario').description("inspect a prototype's scenarios");
  scenario
    .command('list')
    .argument('<slug>')
    .option('--details', 'load names/groups/seeds from src/prototype.ts (runs local code)')
    .action(def('scenario list', scenarioListCommand));
  scenario
    .command('validate')
    .description(
      'run the generator for every scenario and check referential integrity (runs local code)'
    )
    .argument('<slug>')
    .option('-s, --scenario <id>', 'only this scenario')
    .action(def('scenario validate', scenarioValidateCommand));
  scenario
    .command('bench')
    .description('benchmark generation and integrity validation for one or all scenarios')
    .argument('<slug>')
    .option('-s, --scenario <id>', 'only this scenario')
    .option('--runs <count>', 'runs per scenario', '3')
    .option('--check', 'fail when median generation plus validation exceeds the budget')
    .option('--ci-factor <n>', 'multiply the generateMs budget on slower CI runners (default 1)')
    .action(def('scenario bench', scenarioBenchCommand));

  const deck = program
    .command('deck')
    .description('learn, check and fix slide decks: schema, catalogs, lint, inspect');
  deck
    .command('schema')
    .description('print the deck JSON Schema (draft 2020-12)')
    .action(def('deck schema', deckSchemaCommand, true));
  deck
    .command('layouts')
    .description('list the deck layouts with when to use them, limits and a valid sample')
    .argument('[id]', 'one layout, with its props schema')
    .action(def('deck layouts', deckLayoutsCommand, true));
  deck
    .command('blocks')
    .description('list the content blocks for free slides with limits and examples')
    .argument('[type]', 'one block type, with a rich example')
    .action(def('deck blocks', deckBlocksCommand, true));
  deck
    .command('lint')
    .description('check a deck file or deck prototype; findings carry JSON pointers and fixes')
    .argument('<file|slug>', 'deck blueprint file, bare deck file or prototype slug')
    .action(def('deck lint', deckLintCommand, true));
  deck
    .command('inspect')
    .description('resolve a pasted slide reference or slide id to the file, JSON pointer and slide')
    .argument('[file|slug]', 'deck file or prototype slug (default: the reference source)')
    .option('--ref <reference>', 'a [slide-ref] line copied from the deck debug panel')
    .option('--slide <id>', 'a slide id')
    .action(def('deck inspect', deckInspectCommand, true));
  deck
    .command('from-markdown')
    .description('turn a Markdown deck (@texuli/deck dialect) into a deck blueprint')
    .argument('<file.md>', 'Markdown deck file')
    .option('--out <file>', 'write the blueprint here (default: print it)')
    .option('--force', 'replace an existing --out file')
    .action(def('deck from-markdown', deckFromMarkdownCommand, true));
  deck
    .command('capabilities')
    .description('list what decks support at level 1 (player) and level 2 (generate)')
    .action(def('deck capabilities', deckCapabilitiesCommand, true));

  const theme = program
    .command('theme')
    .description('search, inspect, apply, create, export and import themes');
  theme
    .command('list')
    .description(
      'list built-in and library themes, optionally filtered by collection, mood or search'
    )
    .option('--collection <collection>', 'filter by library collection')
    .option('--mood <mood>', 'filter by library mood (calm, bold, playful, …)')
    .option('--search <query>', 'search library theme names, ids, tags, moods and descriptions')
    .action(def('theme list', themeListCommand));
  theme
    .command('show')
    .description('show a theme’s light and dark swatches and contrast checks')
    .argument('<theme-id>', 'built-in or library theme id')
    .action(def('theme show', themeShowCommand));
  theme
    .command('use')
    .description('set a prototype manifest’s default theme to a built-in or library theme')
    .argument('<slug>', 'prototype slug')
    .argument('<theme-id>', 'built-in or library theme id')
    .option('--dry-run', 'show the manifest change without writing')
    .action(def('theme use', themeUseCommand));
  theme
    .command('create')
    .description('write a typed theme into a prototype from a seed or JSON file')
    .argument('<slug>', 'prototype slug')
    .option('--id <id>', 'theme id (lowercase kebab-case; required with --seed)')
    .option('--name <name>', 'theme display name')
    .option('--seed <hex>', 'brand color seed (#rgb or #rrggbb)')
    .option('--secondary <hex>', 'optional secondary brand color')
    .option('--from <file>', 'theme JSON file to import')
    .option('--force', 'overwrite src/theme.ts')
    .option('--dry-run', 'show the generated file without writing')
    .action(def('theme create', themeCreateCommand));
  theme
    .command('export')
    .description('export a theme as CSS variables, Tailwind tokens or W3C design tokens')
    .argument('[id]', 'built-in or library theme id; use --from for custom JSON themes')
    .option('--from <file>', 'custom theme JSON file')
    .addOption(
      new Option('--format <format>', 'css, tailwind or tokens')
        .choices(['css', 'tailwind', 'tokens'])
        .default('css')
    )
    .action(def('theme export', themeExportCommand));
  theme
    .command('import')
    .description('import design tokens, or write a validated JSON theme into a prototype')
    .argument('[slug-or-file]', 'prototype slug, or design token JSON file')
    .argument('[file]', 'path to a Protoyard theme JSON file')
    .option('--name <id>', 'theme id when importing design tokens')
    .option('--force', 'overwrite src/theme.ts')
    .option('--dry-run', 'show the generated file without writing')
    .action(def('theme import', themeImportCommand));

  const ds = program
    .command('ds')
    .description('create, validate, export and apply Texuli design systems');
  ds.command('new')
    .description(
      'create a design system from a brief, a few inputs, a tokens file, a stylesheet, an SVG logo or a theme; writes the folder design-systems/<id>/ (document with an allow section and a draft approval, component library)'
    )
    .argument('<id>', 'design system id (lowercase kebab-case; also its theme id)')
    .option('--name <name>', 'display name')
    .option(
      '--brief <text|file|->',
      'a brief (prose or a one-liner like "brand #4f46e5, font Inter, rounded, compact"), a .txt/.md file, or - for stdin; generated by Texuli with a loss and AA repair report'
    )
    .option(
      '--from-tokens <file>',
      'generate from a W3C DTCG or Tokens Studio JSON file (a draft, with a loss and AA repair report)'
    )
    .option(
      '--from-css <file>',
      "generate from a site stylesheet's tokens (read as text, never loaded; a draft with reports)"
    )
    .option(
      '--from-logo <file>',
      'generate the palette from an SVG logo (fill/stroke colors read as text; raster logos: use --brand)'
    )
    .option('--brand <hex>', 'brand seed color')
    .option('--secondary <hex>', 'secondary brand color')
    .option('--accent <hex>', 'accent color')
    .option('--font <name>', 'body font family')
    .option('--heading-font <name>', 'heading font family')
    .option('--mono-font <name>', 'monospace font family')
    .addOption(new Option('--shape <shape>', 'corner shape').choices(['sharp', 'rounded', 'pill']))
    .option('--radius <px>', 'corner radius in pixels (0-64)')
    .addOption(
      new Option('--density <density>', 'spacing density').choices([
        'dense',
        'compact',
        'comfortable',
        'spacious',
      ])
    )
    .addOption(
      new Option('--motion <motion>', 'motion personality').choices([
        'none',
        'subtle',
        'standard',
        'expressive',
      ])
    )
    .addOption(new Option('--contrast <target>', 'contrast target').choices(['AA', 'AAA']))
    .option('--from-theme <theme-id>', 'import a built-in or library theme instead')
    .option(
      '--from-theme-file <path>',
      "import a workspace module's own Theme export (runs that file under tsx; trusted code only)"
    )
    .option('--export <name>', 'with --from-theme-file: the export to import (default: the theme)')
    .option(
      '--allow <preset|file>',
      'the allow section (Texuli catalog components and values a locked prototype may use): all (default), minimal, a JSON file, or none (cannot be locked)'
    )
    .option(
      '--out <file>',
      'write a flat document to this file instead of the design-systems/<id>/ folder'
    )
    .option('--force', 'replace an existing file')
    .option('--dry-run', 'validate and compile without writing')
    .action(def('ds new', dsNewCommand));
  ds.command('validate')
    .description(
      'validate an untrusted design-system document (and its allow section against the Texuli catalog) and compile it; a folder also reports its approval and component library'
    )
    .argument('<id|file>', 'design-system id (design-systems/<id>/ or <id>.json) or JSON file')
    .option('--strict', "also fail when Texuli's full check (printed as `full`) reports an error")
    .action(def('ds validate', dsValidateCommand));
  ds.command('extensions')
    .description(
      "Protoyard's catalog extensions as Texuli extension files, for `texuli ds check --extensions` (printed, or written with --out)"
    )
    .option(
      '--out <dir>',
      'write one <namespace>.catalog-extension.json per namespace into this folder (under design-systems/, artifacts/ or tmp/)'
    )
    .option('--force', 'with --out: replace a file of that name that is not an extension file')
    .action(def('ds extensions', dsExtensionsCommand));
  ds.command('list')
    .description(
      "list the workspace's design systems: version, approval status, whether it can be locked, component count and the prototypes bound to each"
    )
    .action(def('ds list', dsListCommand));
  ds.command('approve')
    .description(
      "approve a design system (run by a human): stamps the document's approval with who, when, the version and its content hash; a record, not a proof"
    )
    .argument('<id>', 'design system id (a folder under design-systems/ with an allow section)')
    .option('--by <name>', 'who approves it')
    .option(
      '--release <semver>',
      "approve this version (it also becomes the document's version; --version is the CLI's own flag) and record it as releases/<semver>.json"
    )
    .option(
      '--changelog <text>',
      'with --release: the release changelog entry (default: a summary of the changes since the previous release)'
    )
    .action(def('ds approve', dsApproveCommand));
  const dsAllow = ds
    .command('allow')
    .description(
      'the allow section: which Texuli catalog components and values a locked prototype may use'
    );
  dsAllow
    .command('init')
    .description('add an allow section to a design system without one (status back to draft)')
    .argument('<id|file>', 'design-system id or JSON file')
    .option('--preset <preset|file>', 'all (default), minimal or a JSON file with an allow section')
    .option('--force', 'replace an existing allow section')
    .option('--dry-run', 'show what would change without writing')
    .action(def('ds allow init', dsAllowInitCommand));
  ds.command('migrate')
    .description(
      'move a flat design-systems/<id>.json into the folder layout, fold a legacy approval.json into the document, and add components.json components to its library'
    )
    .argument('<id>', 'design system id')
    .option('--dry-run', 'show what would change without writing')
    .action(def('ds migrate', dsMigrateCommand));
  ds.command('export')
    .description(
      'export a design system as CSS variables, a Tailwind preset or compiled JSON; --bundle packs a design-system folder into one portable JSON bundle'
    )
    .argument('<id|file>', 'design-system id or JSON file (--bundle: a design-system id)')
    .addOption(
      new Option('--format <format>', 'css, tailwind or json')
        .choices(['css', 'tailwind', 'json'])
        .default('css')
    )
    .option(
      '--bundle',
      'pack the folder design-systems/<id>/ (document, components with their hashes, requests, stories, releases) into a protoyard/ds-bundle JSON file'
    )
    .option(
      '--out <file>',
      'with --bundle: write the bundle to this workspace file (default: print it)'
    )
    .option('--force', 'with --bundle --out: replace an existing file')
    .action(def('ds export', dsExportCommand));
  ds.command('import')
    .description(
      'import a design-system bundle (untrusted input): checks its schema, Texuli bundle, paths, sizes and every hash before writing design-systems/<id>/; an imported approval is a record, not a proof'
    )
    .argument('<file>', 'a protoyard/ds-bundle JSON file (absolute, or relative to the workspace)')
    .option(
      '--id <id>',
      'import under another id (resets an approval to draft: the hash covers the id)'
    )
    .option('--force', 'replace an existing design-systems/<id>/ folder (staged, then renamed)')
    .option('--draft', "reset the document's approval to draft so it is approved again here")
    .option('--dry-run', 'run every check and print what would be written; writes nothing')
    .action(def('ds import', dsImportCommand));
  ds.command('use')
    .description(
      'apply a design system to a prototype: src/design-system.ts, its themes and defaultTheme'
    )
    .argument('<slug>', 'prototype slug')
    .argument('<id|file>', 'design-system id or JSON file')
    .option(
      '--lock',
      'bind the prototype to this approved design system at its exact version and lock it (only this theme, enforced by check ds)'
    )
    .option('--upgrade', 'move an existing binding to the document version and list what changed')
    .option('--force', 'replace another design system in src/design-system.ts')
    .option('--dry-run', 'show what would change without writing')
    .action(def('ds use', dsUseCommand));
  const dsComponent = ds
    .command('component')
    .description(
      "a design system's own components: request one, have a human approve the request, then scaffold it"
    );
  dsComponent
    .command('request')
    .description(
      'record a request for a new component (design-systems/<id>/requests/<Name>.json); writes no code'
    )
    .argument('<id>', 'design system id (a folder under design-systems/)')
    .argument('<Name>', 'component name (PascalCase)')
    .option('--purpose <text>', 'what the component is for (one line, at most 280 characters)')
    .option(
      '--why <text>',
      'why the existing components do not fit (one line, at most 1000 characters)'
    )
    .option('--by <name>', 'who asks for it')
    .action(def('ds component request', dsComponentRequestCommand));
  dsComponent
    .command('approve-request')
    .description(
      'approve a component request (run by a human; a record, not a proof: the reviewed commit is the guarantee)'
    )
    .argument('<id>', 'design system id')
    .argument('<Name>', 'component name (PascalCase)')
    .option('--by <name>', 'who approves it')
    .action(def('ds component approve-request', dsComponentApproveRequestCommand));
  dsComponent
    .command('new')
    .description(
      'scaffold an approved component from Texuli components (components/<Name>.svelte, a draft components.json entry with its sha256, a kit story stub)'
    )
    .argument('<id>', 'design system id')
    .argument('<Name>', 'component name with an approved request')
    .option(
      '--prototype <slug...>',
      'the prototype it is for; refused when that prototype is locked'
    )
    .action(def('ds component new', dsComponentNewCommand));
  dsComponent
    .command('approve')
    .description(
      "approve a reviewed component (run by a human): its components.json entry and the document's library entry; a record, not a proof"
    )
    .argument('<id>', 'design system id')
    .argument('<Name>', 'component name (PascalCase)')
    .option('--by <name>', 'who approves it')
    .action(def('ds component approve', dsComponentApproveCommand));
  registerDsReleaseCommands(ds, def);
  registerDsKitCommand(ds, def);

  const kit = program
    .command('kit')
    .description('sync a design kit into an isolated prototype copy');
  kit
    .command('sync')
    .description('copy a kit component tree into a prototype and record hashes')
    .argument('<kit>', 'kit prototype or template slug')
    .argument('<prototype>', 'destination prototype slug')
    .option('--check', 'fail when the source, copied files or manifest have drifted')
    .option('--force', 'replace local changes in the synced folder')
    .option(
      '--from <dir>',
      "sync a folder inside the kit's src/ or public/ (default src/components) to the same place"
    )
    .action(def('kit sync', kitSyncCommand));

  const snapshot = program
    .command('snapshot')
    .description('snapshot files committed with a prototype');
  snapshot.command('list').argument('<slug>').action(def('snapshot list', snapshotListCommand));

  program
    .command('spec')
    .description(
      "keep a prototype's AGENTS.md and docs/ generated regions in sync with its definition (runs local code)"
    )
    .argument('[slug]')
    .option('--all', 'every prototype')
    .option('--write', 'refresh the generated regions (prose outside the markers is untouched)')
    .option('--check', 'exit 4 when a generated region is stale or a marker is invalid')
    .option(
      '--init',
      'create missing AGENTS.md and docs/* skeletons (never overwrites; refused with --check)'
    )
    .option(
      '--bundle',
      'write artifacts/<slug>/<slug>-rebuild-kit.zip (spec + schema, domain, scenarios + REBUILD.md) from a current spec'
    )
    .action(def('spec', specCommand));

  program
    .command('review-index')
    .description(
      'one static page for reviewers: every published prototype with scenario and persona links'
    )
    .option('--out <dir>', 'output folder (default artifacts/review)')
    .option('--allow-external-out', 'permit an --out outside the workspace (must be new or empty)')
    .option('--from-ledger', 'only prototypes with a recorded real deploy or Claude artifact share')
    .option('--slugs <list>', 'only these prototypes (comma-separated)')
    .option('--base <path>', "public base of the review page ('./' or /sub/path/)")
    .option('--title <text>', 'page title (default "Prototype review")')
    .option('--publish <provider>', 'publish the review site with cloudflare, netlify or vercel')
    .option(
      '--allow-publish-out',
      'with --publish, allow an --out other than artifacts/review (it is uploaded whole)'
    )
    .option('--project <name>', 'provider project name (default protoyard-review)')
    .option('--dry-run', 'print the provider command without contacting or deploying')
    .option('--production', 'deploy to the provider production target (requires --yes)')
    .option(
      '--provider <id>',
      'provider named in the publish command for undeployed prototypes (default cloudflare)'
    )
    .option('--no-personas', 'skip persona links (they run each generator in a child process)')
    .option('--ledger <file>', 'read this deploy ledger instead of artifacts/publish/ledger.jsonl')
    .option('--serve', 'serve the page on 127.0.0.1 after writing it')
    .option('--port <n>', 'with --serve: port (default 4520, or the next free one)')
    .option('--strict-port', 'with --serve: fail instead of picking another port')
    .action(def('review-index', reviewIndexCommand));

  program
    .command('showcase')
    .description(
      'ONE static site: the gallery and marketplace + a live demo of every prototype (<base>p/<slug>/app/) and template (<base>t/<name>/app/)'
    )
    .option('--out <dir>', 'output folder', 'artifacts/showcase')
    .addOption(
      new Option('--target <target>', 'site (default) or artifact pack').choices([
        'site',
        'artifact',
      ])
    )
    .option(
      '--allow-external-out',
      'permit an --out outside the workspace (must be new, empty or a previous showcase)'
    )
    .option('--base <path>', 'absolute site base; artifact target requires ./')
    .option(
      '--with-website',
      'compose the public site: the website (apps/website, this repository only) at <base>, the showcase under <base>gallery/, and redirects from the old gallery paths'
    )
    .option(
      '--site <url>',
      'public origin for canonical links, social images and the sitemap (https://…; env PROTOYARD_SITE_URL)'
    )
    .option(
      '--slugs <list>',
      'artifact target or --with-website: only bundle these comma-separated prototype or template slugs'
    )
    .option('--no-devtools', 'leave the DevTools panel out of the bundled prototypes')
    .option(
      '--templates',
      'bundle the template demos (the default, unless protoyard.workspace.json sets showcase.templates: false)'
    )
    .option('--no-templates', 'leave the template demos out (prototypes only)')
    .option('--include-templates', 'accepted for older scripts: templates are bundled by default')
    .option('--offline', 'build every bundled prototype with the offline service worker')
    .option('--publish <provider>', 'publish the completed showcase (Cloudflare Pages only)')
    .option(
      '--comments [store]',
      'with --publish cloudflare: one shared comments worker at the site root, d1 (default) or kv'
    )
    .option('--project <name>', 'Cloudflare Pages project (default protoyard-showcase)')
    .option('--branch <name>', 'Cloudflare Pages preview branch')
    .option('--dry-run', 'print the Cloudflare command without contacting the provider')
    .option('--serve', 'serve the site after building (multi-page, 404.html fallback)')
    .option('--skip-build', 'with --serve: serve the existing showcase')
    .option('-p, --port <port>', 'port for --serve', '4500')
    .option('--strict-port', 'fail instead of picking another port')
    .option('--host', 'listen on the LAN')
    .action(def('showcase', showcaseCommand));

  const gallery = program
    .command('gallery')
    .description('index, start the control server and run the gallery (what `pnpm dev` runs)')
    .option('-p, --port <port>', 'gallery port', '4321')
    .option('--control-port <port>', 'control server port', '4300')
    .option('--allow-origin <origins>', 'extra comma-separated origins for the control API')
    .option(
      '--allow-create',
      'let the gallery create prototypes (POST /api/new writes prototypes/<slug>/); off by default'
    )
    .action(def('gallery', galleryCommand));
  gallery
    .command('build')
    .description('build the gallery as a static site for this workspace (artifacts/gallery/dist)')
    .option('--out <dir>', 'output folder inside the workspace (default artifacts/gallery/dist)')
    .option('--base <path>', 'public base path, absolute and ending with "/" (default /)')
    .option('--site <url>', 'public site URL for canonical links')
    .option('--verbose', "show Astro's output")
    .action(def('gallery build', galleryBuildCommand));
  gallery
    .command('preview')
    .description('serve the built gallery like a static host')
    .option('--out <dir>', 'the built folder (default artifacts/gallery/dist)')
    .option('--base <path>', 'the base it was built with (default /)')
    .option('-p, --port <port>', 'port (default 4322; the next free one if busy)')
    .option('--host', 'listen on the LAN too')
    .action(def('gallery preview', galleryPreviewCommand));

  program
    .command('control-server')
    .description('only the local control API (127.0.0.1) the gallery uses to start dev servers')
    .option('-p, --port <port>', 'port', '4300')
    .option('--gallery-port <port>', 'gallery port allowed as Origin', '4321')
    .option('--allow-origin <origins>', 'extra comma-separated allowed origins')
    .option(
      '--allow-create',
      'enable POST /api/new (writes prototypes/<slug>/ and runs the copy); off by default'
    )
    .action(def('control-server', controlServerCommand));

  return program;
}

/** What `protoyard --version --json` prints (docs/INTERFACE.md). */
export function versionInfo(): { version: string; interface: number } {
  return { version: CLI_VERSION, interface: INTERFACE_MAJOR };
}

/** Global options that take a value, so their value is not mistaken for a command. */
const GLOBAL_VALUE_OPTIONS = new Set(['--cwd', '--root']);

/**
 * True when `--version`/`-v` and `--json` are both global options, i.e. they
 * come before the first command word (`protoyard --json --version`, in any order).
 */
export function wantsJsonVersion(argv: readonly string[]): boolean {
  let version = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? '';
    if (arg === '--') break;
    if (!arg.startsWith('-')) break; // the first command word ends the global options
    if (arg === '--version' || arg === '-v') version = true;
    else if (arg === '--json') json = true;
    else if (GLOBAL_VALUE_OPTIONS.has(arg)) i += 1;
  }
  return version && json;
}

/**
 * Parses argv and runs. Commander's own usage errors (unknown option, missing
 * argument) become exit code 2 and, with --json, an error envelope.
 *
 * `--version` stays plain semver for people and scripts; `--version --json`
 * prints `{"version","interface"}`, one JSON object a detector can read with
 * `json:interface`, and exits 0 anywhere (no workspace is needed).
 */
export async function runCli(argv: readonly string[], env: RunnerEnv): Promise<void> {
  const streams = env.streams ?? processStreams;
  const program = createProgram(env);
  const wantsJson = argv.includes('--json');
  if (wantsJsonVersion(argv)) {
    streams.stdout(`${JSON.stringify(versionInfo())}\n`);
    env.setExitCode(ExitCode.Ok);
    return;
  }
  program.exitOverride();
  for (const cmd of allCommands(program)) cmd.exitOverride();
  if (wantsJson) {
    program.configureOutput({ writeOut: (s) => streams.stdout(s), writeErr: () => {} });
    for (const cmd of allCommands(program))
      cmd.configureOutput({ writeOut: (s) => streams.stdout(s), writeErr: () => {} });
  }
  try {
    await program.parseAsync([...argv], { from: 'user' });
  } catch (error) {
    if (error instanceof CommanderError) {
      // help / version are "errors" in commander's exitOverride model.
      if (
        error.code === 'commander.helpDisplayed' ||
        error.code === 'commander.version' ||
        error.code === 'commander.help'
      ) {
        env.setExitCode(ExitCode.Ok);
        return;
      }
      if (wantsJson) {
        const command = argv.find((a) => !a.startsWith('-')) ?? 'protoyard';
        const envelope = errorEnvelope(
          command,
          new CliError('usage', error.message.replace(/^error: /, ''))
        );
        streams.stdout(`${JSON.stringify(envelope, null, 2)}\n`);
      }
      env.setExitCode(ExitCode.Usage);
      return;
    }
    throw error;
  }
}

function allCommands(command: Command): Command[] {
  return command.commands.flatMap((c) => [c, ...allCommands(c)]);
}
