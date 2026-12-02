// Zeronom's Snow Dash — entrypoint (Node 22).
// Copies the game, the screenshots and POST.json into the output directory
// and writes a deterministic dossier.json. No network, no environment
// secrets, no timestamps: two runs write the same bytes.
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR
  ? resolve(process.env.MAKEFUN_BOT_DIR)
  : resolve(dirname(fileURLToPath(import.meta.url)));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : resolve('/output');

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    const entries = readdirSync(d).sort();
    for (const name of entries) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) walk(full);
      else out.push(full);
    }
  };
  walk(dir);
  return out.sort();
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  // Drop a stale dossier from an earlier run into the same directory: the
  // dossier lists the output files, so it must never list itself, or two
  // runs would write different bytes.
  const dossierPath = join(OUT_DIR, 'dossier.json');
  if (existsSync(dossierPath)) rmSync(dossierPath);

  // The post file the gate reads: copy it when the post has been made.
  const postJson = join(BOT_DIR, 'POST.json');
  if (existsSync(postJson)) {
    copyFileSync(postJson, join(OUT_DIR, 'POST.json'));
  }

  // The game itself and its screenshots, for the video evidence.
  const gameDir = join(BOT_DIR, 'game');
  if (existsSync(gameDir)) {
    cpSync(gameDir, join(OUT_DIR, 'game'), { recursive: true });
  }
  const shotsDir = join(BOT_DIR, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(OUT_DIR, 'screenshots'), { recursive: true });
  }

  // Deterministic dossier: sorted file list with sha256, no timestamps.
  const files = listFiles(OUT_DIR).map((full) => ({
    path: relative(OUT_DIR, full).split(sep).join('/'),
    sha256: sha256(full),
    bytes: statSync(full).size,
  }));
  const dossier = {
    name: "Zeronom's Snow Dash",
    competition: 'post-x-the-agent-builds-a-game-from-20261202-0800',
    postFile: existsSync(join(OUT_DIR, 'POST.json')),
    fileCount: files.length,
    files,
  };
  writeFileSync(join(OUT_DIR, 'dossier.json'), JSON.stringify(dossier, null, 2) + '\n');
}

main();
