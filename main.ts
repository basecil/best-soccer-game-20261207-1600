// Tidewater Derby hand-in (Node 22, standard library only): a complete 5v5
// soccer game in game/ — marked pitch, two netted goals, two numbered teams,
// travelling passes, through balls, rising charged shots, pressing AI,
// diving goalkeepers, stamina sprint, a 90-minute clock and a full-time
// result. Plain static files a desktop browser plays offline; this program
// copies game/ and screenshots/ to /output and writes /output/dossier.json
// with the vendored make.fun library. Locally: node serve.ts (port 8080),
// or mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (error) {
  if (error instanceof DossierError) { console.error(error.message); process.exit(1); }
  throw error;
}
console.log(`dossier written (caps: ${DOSSIER_MAX_BYTES} bytes, ${DOSSIER_MAX_IMAGES} images, index ${INDEX_HTML_MAX_BYTES}, path ${GAME_PATH_MAX_BYTES})`);
