#!/usr/bin/env node
// Per-block visual probe: rebuild the project with ONE scene per block (the
// middle beat), then capture a still near the end of each — geometry of every
// staged element is visible without loading all 262 scenes (the player OOMs).
// Restores src/project.ts afterwards.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'http://127.0.0.1:9066/';
const outDir = path.join(root, 'qa-preview');
mkdirSync(outDir, { recursive: true });
const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);
const manifest = JSON.parse(readFileSync(path.join(root, 'out/beat-manifest.json'), 'utf8'));

const firsts = [];
let acc = 0;
for (const b of manifest.blocks) {
  firsts.push(acc + Math.floor(b.beats.length * 0.66));
  acc += b.beats.length;
}
console.log(`blocks=${manifest.blocks.length} scenes=${importLines.length}`);

writeFileSync(
  projectPath,
  '// TEMP probe project written by tools/probe-upload.mjs\n' +
    'import { makeProject } from "@motion-canvas/core";\n' +
    firsts.map((i) => importLines[i]).join('\n') +
    '\n\nexport default makeProject({\n  scenes: [' + firsts.map((i) => ids[i]).join(', ') +
    '],\n  audio: "narration-real.wav",\n});\n',
);
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 5000));
console.log('probe build done');

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));
await page.goto(`${url}?probe=${Date.now()}`, { waitUntil: 'load', timeout: 120000 });
for (let attempt = 0; attempt < 3; attempt++) {
  try {
    await page.waitForFunction(() => {
      const el = document.querySelector('motion-canvas-player');
      return el?.player?.duration?.current > 0 && el?.player?.playback?.fps > 0;
    }, null, { timeout: 30000 });
    break;
  } catch (e) {
    console.log('duration not ready, reloading', attempt);
    await page.goto(`${url}?probe=${Date.now()}&r=${attempt}`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(3000);
  }
}
const info = await page.evaluate(() => ({
  durationFrames: document.querySelector('motion-canvas-player').player.duration.current,
  fps: document.querySelector('motion-canvas-player').player.playback.fps,
}));
console.log('player', JSON.stringify(info));

const spans = firsts.map((sceneIdx) => {
  let k = sceneIdx;
  for (const b of manifest.blocks) {
    if (k < b.beats.length) {
      const x = b.beats[k];
      return Math.max(24, Math.round((x.t1 - x.t0) * 60));
    }
    k -= b.beats.length;
  }
  return 130;
});
let local = 0;
for (let i = 0; i < firsts.length; i++) {
  const target = Math.min(info.durationFrames - 2, local + Math.round(spans[i] * 0.86));
  const dataUrl = await page.evaluate(async (frame) => {
    const el = document.querySelector('motion-canvas-player');
    el.player.requestSeek(frame);
    for (let a = 0; a < 1200; a++) {
      if (Math.abs(el.player.frame.current - frame) <= 1) break;
      await new Promise((r) => requestAnimationFrame(r));
    }
    const canvas = [...el.shadowRoot.querySelectorAll('canvas')]
      .find((c) => c.width === 1920 && c.height === 1080);
    return canvas.toDataURL('image/png');
  }, target);
  const f = path.join(outDir, `b${String(i + 1).padStart(2, '0')}.png`);
  writeFileSync(f, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
  console.log('saved', f);
  local += spans[i];
}
writeFileSync(projectPath, fullText);
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
console.log('project.ts restored + rebuilt');
await browser.close();
