#!/usr/bin/env node
// Bisect which block's scene kills the duration pass. Builds one scene per run.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'http://127.0.0.1:9066/';
const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);
const manifest = JSON.parse(readFileSync(path.join(root, 'out/beat-manifest.json'), 'utf8'));
const firsts = [];
let acc = 0;
for (const b of manifest.blocks) { firsts.push(acc + Math.floor(b.beats.length * 0.66)); acc += b.beats.length; }

const which = process.argv[2] ? process.argv.slice(2).map(Number) : firsts.map((_, i) => i + 1);
for (const bi of which) {
  const i = firsts[bi - 1];
  writeFileSync(projectPath,
    'import { makeProject } from "@motion-canvas/core";\n' + importLines[i] +
    '\n\nexport default makeProject({\n  scenes: [' + ids[i] + '],\n  audio: "narration-real.wav",\n});\n');
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text().slice(0, 400)}`));
  page.on('pageerror', (e) => logs.push('[pageerror] ' + String(e).slice(0, 500)));
  await page.addInitScript(() => {
    window.__errs = [];
    window.addEventListener('unhandledrejection', (e) => window.__errs.push(String(e.reason?.stack || e.reason)));
    window.addEventListener('error', (e) => window.__errs.push(String(e.message)));
  });
  await page.goto(`${url}?d=${Date.now()}`, { waitUntil: 'load', timeout: 60000 }).catch((e) => logs.push('goto ' + e.message));
  await page.waitForTimeout(12000);
  const st = await page.evaluate(() => {
    const el = document.querySelector('motion-canvas-player');
    return { dur: el?.player?.duration?.current ?? -1, fps: el?.player?.playback?.fps ?? -1, errs: window.__errs };
  }).catch((e) => ({ err: String(e) }));
  console.log(`B${String(bi).padStart(2, '0')} scene=${i} state=${JSON.stringify(st)}`);
  if (logs.length) console.log('   ' + logs.slice(-40).join('\n   '));
  await browser.close();
}
writeFileSync(projectPath, fullText);
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
console.log('restored');
