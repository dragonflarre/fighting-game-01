// Ember Duel — entrypoint: hand the game in by copying game/ and screenshots/
// into the output directory and writing dossier.json with the kit library.
// It never removes the output directory itself: it only empties what is inside
// it, so it also works when the output directory's parent is read-only.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = resolve(import.meta.dirname);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

function emptyDirContents(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    const target = join(dir, entry);
    rmSync(target, { recursive: true, force: true });
  }
}

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src)) {
    const from = join(src, entry);
    const to = join(dest, entry);
    if (statSync(from).isDirectory()) copyTree(from, to);
    else cpSync(from, to);
  }
}

emptyDirContents(outputDir);
copyTree(join(repoRoot, "game"), join(outputDir, "game"));
copyTree(join(repoRoot, "screenshots"), join(outputDir, "screenshots"));
writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
}));
