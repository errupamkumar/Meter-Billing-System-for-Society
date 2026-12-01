#!/usr/bin/env node
/**
 * Builds the production bundle only when something changed since the last build, so starting the
 * fast production server (`npm run serve`) takes seconds when nothing changed instead of a full
 * rebuild every time. A build counts as stale when any file under src/ or public/, a config file,
 * the package lock or a NEXT_PUBLIC_* value in .env is newer than the build (or the .env values
 * the build was made with differ).
 *
 * Usage: node scripts/build-if-stale.mjs [--force]
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = process.env.NEXT_DIST_DIR || '.next';
const buildId = join(root, distDir, 'BUILD_ID');
const stamp = join(root, distDir, 'build-env.json');

/** Newest modification time (ms) under `dir`, skipping nothing because src/ and public/ hold only sources. */
export function newestMtime(dir) {
  let newest = 0;
  if (!existsSync(dir)) return newest;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    const t = entry.isDirectory() ? newestMtime(p) : statSync(p).mtimeMs;
    if (t > newest) newest = t;
  }
  return newest;
}

/** The public env values baked into the bundle (a different API URL needs a rebuild). */
function publicEnv() {
  const fromFile = {};
  const envFile = join(root, '.env');
  if (existsSync(envFile)) {
    for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*(NEXT_PUBLIC_[A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) fromFile[m[1]] = m[2];
    }
  }
  const fromProcess = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('NEXT_PUBLIC_')));
  return { ...fromFile, ...fromProcess };
}

function isStale() {
  if (!existsSync(buildId)) return 'no production build yet';
  const built = statSync(buildId).mtimeMs;
  const sources = Math.max(
    newestMtime(join(root, 'src')),
    newestMtime(join(root, 'public')),
    ...['next.config.ts', 'package.json', 'package-lock.json', 'postcss.config.mjs', 'tsconfig.json']
      .map((f) => join(root, f))
      .filter(existsSync)
      .map((f) => statSync(f).mtimeMs),
  );
  if (sources > built) return 'source files changed since the last build';
  const previous = existsSync(stamp) ? readFileSync(stamp, 'utf8') : '';
  if (previous !== JSON.stringify(publicEnv())) return 'public settings (NEXT_PUBLIC_*) changed';
  return null;
}

const force = process.argv.includes('--force');
const reason = force ? 'forced' : isStale();
if (!reason) {
  console.log(`Production build is up to date (${distDir}). Skipping the build.`);
  process.exit(0);
}
console.log(`Building the production bundle: ${reason}.`);
const result = spawnSync('npx', ['next', 'build'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
if (result.status !== 0) process.exit(result.status ?? 1);
writeFileSync(stamp, JSON.stringify(publicEnv()));
