// Emberfall entrypoint: assembles the submission bundle in one directory.
//
// Run from anywhere with plain node: `node main.ts`. The output directory
// comes from MAKEFUN_OUTPUT_DIR and defaults to `out` beside this file.
// The run only ever creates directories and copies files in; nothing is
// ever removed, so it also works on a read-only checkout where only the
// output directory is writable (the grader's setup).
//
// Layout produced:
//   <out>/game/         a verbatim copy of the repo's game/
//   <out>/screenshots/  a verbatim copy of the repo's screenshots/
//   <out>/dossier.json  the makefun dossier of those two trees
//
// The dossier is a pure function of game/ and screenshots/, so two runs
// over the same inputs write byte-identical outputs.

import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

const OUTPUT_DIR = resolve(
  REPO_ROOT,
  process.env.MAKEFUN_OUTPUT_DIR ?? 'out',
);

/** The competition gate's caps, as its gate.json states them. */
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/**
 * Copy a directory tree verbatim: subdirectories recurse, plain files are
 * copied byte for byte. Entries are visited in name order so the result is
 * independent of directory listing order.
 */
function mirrorTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      mirrorTree(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
    }
  }
}

/** Build the whole submission bundle inside OUTPUT_DIR. */
function assemble(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  mirrorTree(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
  mirrorTree(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
}

assemble();
