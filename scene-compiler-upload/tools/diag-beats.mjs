#!/usr/bin/env node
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
const firsts = []; let acc = 0;
for (const b of manifest.blocks) { firsts.push(acc); acc += b.beats.length; }
const bi = Number(process.argv[2] || 3); const offsets = (process.argv[3] || '0').split(',').map(Number);
for (const off of offsets) {
  const i = firsts[bi - 1] + off;
  writeFileSync(projectPath, 'import { makeProject } from "@motion-canvas/core";\n' + importLines[i] + '\n\nexport default makeProject({\n  scenes: [' + ids[i] + '],\n  audio: "narration-real.wav",\n});\n');
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text().slice(0, 600)}`));
  page.on('pageerror', (e) => logs.push('[pageerror] ' + String(e).slice(0, 800)));
  await page.goto(`${url}?d=${Date.now()}`, { waitUntil: 'load', timeout: 60000 }).catch((e) => logs.push('goto ' + e.message));
  await page.waitForTimeout(5000);
  const st = await page.evaluate(() => {
    const el = document.querySelector('motion-canvas-player');
    const root = el?.shadowRoot;
    return { dur: el?.player?.duration?.current ?? -1, html: (root?.textContent || '').slice(-400) };
  }).catch((e) => ({ err: String(e) }));
  console.log(`B${bi} off=${off} scene=${i} ${JSON.stringify(st)}`);
  if (logs.length) console.log(logs.join('\n'));
  await page.screenshot({ path: path.join(root, `qa-preview/fail-b${bi}-${off}.png`) });
  await browser.close();
}
writeFileSync(projectPath, fullText);
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
