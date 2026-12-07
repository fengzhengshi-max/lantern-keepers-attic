// Entry point for "Mira and the Lantern of Gull Rock" (Node 22, standard
// library only). The grader runs this file as `node /bot/main.ts` with an
// empty writable output directory; outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// What it does: copy the playable static game (game/) and the real rendered
// screenshots (screenshots/) into the output directory, then write
// /output/dossier.json with the vendored make.fun library, which summarises
// the entry for the judge. The program is deterministic: it reads no clock,
// no randomness and no network, so two runs write identical bytes.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: at most 4 screenshots of 256 KiB
// each, at most 993 files / 48 MiB under game/, paths under game/ at most
// 1000 bytes, and the dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(listRefusals(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting: what buildDossier would refuse, in plain words ----

/** One line per problem found in the output directory, for the log. */
function listRefusals(dir: string, caps: DossierCaps, firstError: Error): string {
  const lines: string[] = ['main.ts: no dossier.json written: buildDossier refuses this entry:'];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  const countTree = (root: string): { files: number; bytes: number; missingIndex: boolean; longPaths: string[] } => {
    let files = 0;
    let bytes = 0;
    let missingIndex = true;
    const longPaths: string[] = [];
    const pathCap = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
    const walk = (path: string, rel: string): void => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        const childRel = rel ? `${rel}/${entry.name}` : entry.name;
        if (Buffer.byteLength(childRel) > pathCap) longPaths.push(childRel);
        if (entry.isDirectory()) {
          walk(join(path, entry.name), childRel);
        } else if (entry.isFile()) {
          files += 1;
          bytes += lstatSync(join(path, entry.name)).size;
          if (childRel === 'index.html') missingIndex = false;
        }
      }
    };
    walk(root, '');
    return { files, bytes, missingIndex, longPaths };
  };

  if (!existsSync(gameDir)) {
    lines.push('  dossier: game/ is missing (it is a directory of static files, its index.html at its root)');
  } else {
    const tree = countTree(gameDir);
    if (tree.files > (caps.game_max_files ?? Infinity)) {
      lines.push(`  dossier cap: game/ has ${tree.files} files (max ${caps.game_max_files})`);
    }
    if (tree.bytes > (caps.game_max_bytes ?? Infinity)) {
      lines.push(`  dossier cap: game/'s files come to ${tree.bytes} bytes (max ${caps.game_max_bytes})`);
    }
    if (tree.missingIndex) lines.push('  dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (lstatSync(join(gameDir, 'index.html')).size > INDEX_HTML_MAX_BYTES) {
      lines.push(`  dossier cap: game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
    }
    for (const longPath of tree.longPaths.slice(0, 5)) {
      lines.push(`  dossier cap: game/${longPath} is a path over ${caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES} bytes`);
    }
  }

  if (!existsSync(shotsDir)) {
    lines.push('  dossier: screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length === 0) lines.push('  dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) lines.push(`  dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    for (const name of shots) {
      const shotPath = join(shotsDir, name);
      const head = readFileSync(shotPath).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`  dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      if (lstatSync(shotPath).size > maxShotBytes) {
        lines.push(`  dossier cap: screenshots/${name} is over ${maxShotBytes} bytes`);
      }
    }
  }

  lines.push(`(buildDossier stopped at the first it met: ${firstError.message})`);
  return lines.join('\n');
}
