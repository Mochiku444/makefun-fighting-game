// VEIL//BOUND — make.fun entry program.
//
// Builds the submission dossier for the two-player fighting game bounty:
// copies the playable game and its QA screenshots into the output
// directory, then writes dossier.json from the vendored kit builder
// (vendor/makefun-game.ts, unchanged). The output directory comes from
// MAKEFUN_OUTPUT_DIR and defaults to /output, the path the grader uses.
//
// Run with Node.js 22.18 or later (the entrypoint is erasable TypeScript):
//   node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Caps from the bounty kit: text and screenshot payloads stay small,
// the game tree stays far below the file and byte ceilings.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier describes the files inside the output directory, so the
// game and the screenshots are staged there first, byte for byte.
function stage(name: string): void {
  const from = join(root, name);
  if (existsSync(from)) {
    cpSync(from, join(out, name), { recursive: true });
  }
}

mkdirSync(out, { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
stage('game');
stage('screenshots');

writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
