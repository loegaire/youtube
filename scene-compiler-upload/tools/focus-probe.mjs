#!/usr/bin/env node
// Dump every staged element's named focus regions (and the camera pose of the
// first beat of each block) by building a 16-scene probe project: one scene per
// block. The full 264-scene project OOMs the tab, so the probe keeps it small.
// Writes out/focus-elems.json + out/focus-rects.json; restores src/project.ts.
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

// first scene index of each block (0-based) = cumulative beat counts
const firsts = [];
let acc = 0;
for (const b of manifest.blocks) { firsts.push(acc); acc += b.beats.length; }
console.log(`blocks=${manifest.blocks.length} scenes=${importLines.length} probe scenes=${firsts.length}`);

writeFileSync(
  projectPath,
  '// TEMP probe project written by tools/focus-probe.mjs\n' +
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
await page.addInitScript(() => { window.__FOCUS_PROBE__ = true; });
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));
await page.goto(`${url}?probe=${Date.now()}`, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => {
  const el = document.querySelector('motion-canvas-player');
  return el?.player?.duration?.current > 1500 && el?.player?.playback?.fps > 0;
}, null, { timeout: 120000 });
const info = await page.evaluate(() => ({
  durationFrames: document.querySelector('motion-canvas-player').player.duration.current,
  fps: document.querySelector('motion-canvas-player').player.playback.fps,
}));
console.log('player', JSON.stringify(info));

// local scene starts inside the probe project, in player frames
const fps = info.fps;
const spans = manifest.blocks.map((b) => b.beats.map((x) => Math.max(24, Math.round((x.t1 - x.t0) * 60))));
let local = 0;
const starts = [];
for (let bi = 0; bi < spans.length; bi++) {
  starts.push(local);
  local += spans[bi].reduce((a, x) => a + x, 0);
}
for (let i = 0; i < starts.length; i++) {
  const target = Math.min(info.durationFrames - 2, Math.round(starts[i] * fps / 60) + 6);
  await page.evaluate(async (frame) => {
    const el = document.querySelector('motion-canvas-player');
    el.player.requestSeek(frame);
    for (let a = 0; a < 600; a++) {
      if (Math.abs(el.player.frame.current - frame) <= 1) break;
      await new Promise((r) => requestAnimationFrame(r));
    }
  }, target);
  await page.waitForTimeout(120);
}
const dump = await page.evaluate(() => ({
  elems: window.__FOCUS_ELEMS__ ?? null,
  rects: window.__FOCUS_RECTS__ ?? null,
}));
console.log(`elems=${Object.keys(dump.elems ?? {}).length} rects=${Object.keys(dump.rects ?? {}).length}`);
writeFileSync(path.join(root, 'out/focus-elems.json'), JSON.stringify(dump.elems ?? {}, null, 1));
writeFileSync(path.join(root, 'out/focus-rects.json'), JSON.stringify(dump.rects ?? {}, null, 1));
writeFileSync(projectPath, fullText);
await browser.close();
console.log('wrote out/focus-elems.json + out/focus-rects.json; project.ts restored');
