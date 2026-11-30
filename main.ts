// Emberfall — hand-in packager.
//
// Running `node main.ts` (plain node, no build step, no install) stages the
// playable game and its screenshots into the hand-in folder and writes the
// dossier the make.fun scorer reads. It only ever creates, copies, and
// writes: the grading sandbox mounts the repository read-only and the
// output folder as the one writable mount, so deleting anything inside the
// output folder would fail outright — nothing here removes a file or a
// directory, ever.
//
// Where things live (resolved beside this file, not beside the working
// directory, because the grader may launch the script from anywhere):
//   game/         the game itself, static files, game/index.html at its root
//   screenshots/  the four renders; the first by name is the cover image
//   vendor/       the kit's dossier helper — plumbing, left exactly as issued
//
// What a run leaves in MAKEFUN_OUTPUT_DIR (or `out` when that is unset):
//   game/  screenshots/  dossier.json
//
// The dossier bytes are produced by the kit's buildDossier, so running the
// script twice over the same tree writes byte-identical files.

import { writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Caps the dossier is built under: the competition gate's own numbers.
// buildDossier only refuses past a cap, so these make this script fail
// exactly where the scorer would, and nowhere else.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

// The folder this file sits in: the repository root, whatever the cwd is.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The hand-in folder: the environment's choice, else `out` beside the cwd.
const handInDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? 'out');

// Copy one of the repo's top-level folders into the hand-in folder, whole.
function stageFolder(folder: string): void {
  cpSync(join(repoRoot, folder), join(handInDir, folder), { recursive: true });
}

// Stage everything, then write the dossier the scorer will read.
function packageGame(): void {
  mkdirSync(handInDir, { recursive: true });
  stageFolder('game');
  stageFolder('screenshots');
  const dossier = buildDossier(handInDir, DOSSIER_CAPS);
  writeFileSync(join(handInDir, 'dossier.json'), dossier);
  console.log(
    `Emberfall packaged into ${handInDir}: dossier.json is ${dossier.length} bytes.`,
  );
}

try {
  packageGame();
} catch (err) {
  console.error(`Emberfall packaging failed: ${(err as Error).message}`);
  process.exit(1);
}
