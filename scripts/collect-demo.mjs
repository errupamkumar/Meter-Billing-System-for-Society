/**
 * Copies the walkthrough recording produced by `playwright test --project=demo` into demo/.
 * Screenshots are written to demo/screenshots by the gallery test itself.
 */
import fs from 'node:fs';
import path from 'node:path';

const results = path.join(process.cwd(), 'qa', 'test-results');
const dir = fs.existsSync(results) ? fs.readdirSync(results).find((d) => d.includes('DEMO-01')) : undefined;
const video = dir && path.join(results, dir, 'video.webm');
if (!video || !fs.existsSync(video)) {
  console.error('No walkthrough video found. Run: npx playwright test --project=demo');
  process.exit(1);
}
fs.mkdirSync('demo', { recursive: true });
const target = path.join('demo', 'MeterMaestro-walkthrough.webm');
fs.copyFileSync(video, target);
console.log(`Walkthrough video: ${target}`);
console.log(`Screenshots:       ${path.join('demo', 'screenshots')}`);
