#!/usr/bin/env node
// Binary-search the first scene range that kills the duration pass.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'http://127.0.0.1:9066/';
const fullText = readFileSync(path.join(root, 'src/project.ts'), 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);
const n = Number(process.argv[2] || importLines.length);

async function ok(lo, hi) {
  writeFileSync(path.join(root, 'src/project.ts'),
    'import { makeProject } from "@motion-canvas/core";\n' + importLines.slice(lo, hi).join('\n') +
    '\n\nexport default makeProject({\n  scenes: [' + ids.slice(lo, hi).join(', ') + '],\n  audio: "../narration-real.wav",\n});\n');
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  await new Promise((r) => setTimeout(r, 3500));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  let dur = -1;
  for (let a = 0; a < 2; a++) {
    await page.goto(`${url}?b=${Date.now()}&a=${a}`, { waitUntil: 'load', timeout: 60000 }).catch(() => {});
    try {
      await page.waitForFunction(() => (document.querySelector('motion-canvas-player')?.player?.duration?.current || 0) > 0, null, { timeout: 20000 });
      dur = await page.evaluate(() => document.querySelector('motion-canvas-player').player.duration.current);
      break;
    } catch (e) { await page.waitForTimeout(1500); }
  }
  await browser.close();
  return dur;
}
let lo = 0, hi = n;
console.log('whole', lo, hi, await ok(lo, hi));
while (hi - lo > 1) {
  const mid = Math.floor((lo + hi) / 2);
  const d = await ok(lo, mid);
  console.log(`range ${lo}-${mid} dur=${d}`);
  if (d > 0) lo = mid; else hi = mid;
}
console.log('CULPRIT scene index', lo, ids[lo]);
writeFileSync(path.join(root, 'src/project.ts'), fullText);
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
