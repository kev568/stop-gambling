#!/usr/bin/env node
// Krakenfaust build: assembles src/ + vendor/ + assets/ into one self-contained HTML page.
//
//   node build.mjs            -> dist/krakenfaust.page.html  (page content, what the Artifact tool publishes)
//                                dist/krakenfaust.html       (same page wrapped in a full document, playable from disk)
//   node build.mjs --check F  -> also asserts the wrapped build is byte-identical to file F
//
// No dependencies. Game modules are concatenated in the order listed in src/game/ORDER
// inside one IIFE, so they share a single scope (same as the original artifact).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const rd = (p) => readFileSync(join(ROOT, p), 'utf8');

const order = rd('src/game/ORDER').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
const game = order.map((f) => {
  const s = rd('src/game/' + f);
  return s.endsWith('\n') ? s : s + '\n';
}).join('');

let page = rd('src/page.html');
page = page.replace(/url\(@font:([\w.-]+)\)/g, (_, name) =>
  'url(data:font/woff2;base64,' + readFileSync(join(ROOT, 'assets/fonts', name)).toString('base64') + ')');
page = page.replace('@@THREE@@', () => rd('vendor/three.r128.min.js'));
page = page.replace('@@GAME@@\n', () => game);
if (page.includes('@@')) {
  const i = page.indexOf('@@');
  throw new Error('unresolved build marker near: ' + page.slice(i, i + 40));
}
page = page.replace(/\n$/, ''); // the page ends right before the skeleton's closing tags

const skeletonHead = rd('src/skeleton-head.txt');
const full = skeletonHead + '\n' + page + '\n</body></html>';

mkdirSync(join(ROOT, 'dist'), { recursive: true });
writeFileSync(join(ROOT, 'dist/krakenfaust.page.html'), page + '\n');
writeFileSync(join(ROOT, 'dist/krakenfaust.html'), full);
console.log(`built dist/krakenfaust.html (${(full.length / 1024).toFixed(0)} KB, ${order.length} modules)`);

const ci = process.argv.indexOf('--check');
if (ci > 0) {
  const ref = readFileSync(process.argv[ci + 1], 'utf8');
  if (ref !== full) {
    let k = 0; while (k < ref.length && ref[k] === full[k]) k++;
    console.error('MISMATCH at char', k, JSON.stringify(ref.slice(k - 40, k + 40)), 'vs', JSON.stringify(full.slice(k - 40, k + 40)));
    process.exit(1);
  }
  console.log('check: byte-identical to', process.argv[ci + 1]);
}
