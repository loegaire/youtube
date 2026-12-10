#!/usr/bin/env node
// Add staged elements one at a time to block NN until the scene stops loading.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'http://127.0.0.1:9066/';
const bi = Number(process.argv[2] || 5);
const bfile = path.join(root, `src/stage/blocks/block${String(bi).padStart(2, '0')}.ts`);
const blockSrc = readFileSync(bfile, 'utf8');
const m = blockSrc.match(/elements: (\[[\s\S]*?\]),\n  beats:/);
if (!m) throw new Error('cannot parse elements');
const elements = JSON.parse(m[1]);
const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);
const manifest = JSON.parse(readFileSync(path.join(root, 'out/beat-manifest.json'), 'utf8'));
const firsts = []; let acc = 0;
for (const b of manifest.blocks) { firsts.push(acc); acc += b.beats.length; }
const sceneIdx = firsts[bi - 1];
for (let n = 1; n <= elements.length; n++) {
  const patched = blockSrc.replace(m[1], JSON.stringify(elements.slice(0, n)));
  writeFileSync(bfile, patched);
  writeFileSync(projectPath, 'import { makeProject } from "@motion-canvas/core";\n' + importLines[sceneIdx] + '\n\nexport default makeProject({\n  scenes: [' + ids[sceneIdx] + '],\n  audio: "narration-real.wav",\n});\n');
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`${url}?d=${Date.now()}`, { waitUntil: 'load', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(3000);
  const dur = await page.evaluate(() => { const el = document.querySelector('motion-canvas-player'); return el?.player?.duration?.current ?? -1; }).catch(() => -1);
  console.log(`n=${n} last=${elements[n - 1].id}:${elements[n - 1].type} dur=${dur}`);
  await browser.close();
  if (dur === 0) { console.log('CULPRIT', elements[n - 1].type, elements[n - 1].id); break; }
}
writeFileSync(bfile, blockSrc);
writeFileSync(projectPath, fullText);
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
console.log('restored');
