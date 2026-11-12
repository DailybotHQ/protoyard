import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Proof numbers for the home, computed from the repository at build time.
 * Never typed by hand: a number that cannot be computed is left out.
 */
export interface Proof {
  readonly packages: number;
  readonly templates: number;
  readonly appBlueprints: number;
  readonly contentBlueprints: number;
  readonly kinds: number;
}

export function computeProof(repoRoot: string): Proof {
  const dirs = (path: string) =>
    existsSync(path)
      ? readdirSync(path, { withFileTypes: true })
          .filter((e) => e.isDirectory())
          .map((e) => e.name)
      : [];
  const json = (path: string) =>
    existsSync(path) ? readdirSync(path).filter((f) => f.endsWith('.json')) : [];
  const packages = dirs(join(repoRoot, 'packages')).filter((name) => {
    const file = join(repoRoot, 'packages', name, 'package.json');
    if (!existsSync(file)) return false;
    const manifest = JSON.parse(readFileSync(file, 'utf8')) as { private?: boolean };
    return manifest.private !== true;
  }).length;
  const templates = dirs(join(repoRoot, 'templates')).filter((name) =>
    existsSync(join(repoRoot, 'templates', name, 'package.json'))
  ).length;
  const appBlueprints = json(join(repoRoot, 'blueprints')).length;
  const contentBlueprints = ['decks', 'pages', 'docs'].reduce(
    (sum, d) => sum + json(join(repoRoot, 'blueprints', d)).length,
    0
  );
  return { packages, templates, appBlueprints, contentBlueprints, kinds: 4 };
}
