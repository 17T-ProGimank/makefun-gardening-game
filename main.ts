// Sunrise Terraces — hand-in program (Node 22, standard library only).
//
// It stages the entry into the output directory the grader provides:
//   1. copies this repo's game/ and screenshots/ beside this file,
//   2. writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program must write identical bytes on every run, so it copies files
// as-is and never stamps a time, a random value, or an absolute path into
// anything it writes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the scorer enforces: the dossier text cap, at most 4 screenshots of at
// most 256 KiB each, and game/ within its file count, byte total and path cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function main(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }

  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(describeRefusal(outDir, err));
    process.exitCode = 1;
    return;
  }
  console.log(`wrote ${join(outDir, 'dossier.json')}`);
}

main();

// ---- refusal reporting ----
// buildDossier stops at the first problem it meets. This walks the staged
// output the same way and lists every problem it can find, so a local run
// shows all of them at once instead of one at a time.

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path: string, shown: string, problems: string[]): { name: string; isFile: boolean; isDirectory: boolean }[] {
  try {
    return readdirSync(path, { withFileTypes: true }).map((e) => ({
      name: e.name,
      isFile: e.isFile(),
      isDirectory: e.isDirectory(),
    }));
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

function findRefusals(dir: string): string[] {
  const problems: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');

  // game/: plain files and directories only, within the caps.
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0;
    let totalBytes = 0;
    let indexBytes: number | undefined;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const here = rel === '' ? gameDir : join(gameDir, rel);
      for (const e of readDir(here, `game/${rel}`, problems)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > caps.game_path_max_bytes!) {
          problems.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes!)})`);
        }
        entries++;
        const st = lstatSync(join(gameDir, path));
        if (e.isDirectory) stack.push(path);
        else if (e.isFile()) {
          totalBytes += st.size;
          if (path === 'index.html') indexBytes = st.size;
        } else {
          problems.push(`dossier: game/${path} is a symbolic link or special file`);
        }
      }
    }
    if (entries > caps.game_max_files!) problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files!)})`);
    if (totalBytes > caps.game_max_bytes!) problems.push(`dossier cap: game/ files total ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes!)})`);
    if (indexBytes === undefined) problems.push('dossier: game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: 1 to 4 PNG or JPEG files, each within the byte cap.
  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readDir(shotsDir, 'screenshots/', problems)
      .filter((e) => e.isFile && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > Math.min(caps.screenshots!.max, DOSSIER_MAX_IMAGES)) {
      problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${Math.min(caps.screenshots!.max, DOSSIER_MAX_IMAGES)})`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name} has a bad name (letters, digits and . _ -, not starting with . or -)`);
      }
      const bytes = lstatSync(path).size;
      if (bytes > Math.min(caps.screenshots!.max_bytes, DOSSIER_MAX_BYTES)) {
        problems.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(Math.min(caps.screenshots!.max_bytes, DOSSIER_MAX_BYTES))})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return problems;
}

function describeRefusal(dir: string, err: Error): string {
  let found: string[] = [];
  try {
    found = findRefusals(dir);
  } catch {
    // A file vanishing mid-walk: fall through to buildDossier's own words.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
