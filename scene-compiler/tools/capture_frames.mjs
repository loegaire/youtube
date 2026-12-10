#!/usr/bin/env node
// Capture frames at given seconds from the built project (preview server on
// 9031 must be running). Waits for the player's duration recalculation, then
// seeks by seconds*fps.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'out', 'frames');
mkdirSync(outDir, { recursive: true });
const shots = process.argv.slice(2).map((s) => {
  const [t, name] = s.split('=');
  return { t: Number(t), name: name || `t${t}` };
});

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => console.error('pageerror:', e.message.slice(0, 400)));
  await page.goto('http://localhost:9031/', { waitUntil: 'load', timeout: 120000 });
  // the player recalculates all 23 scenes asynchronously; wait it out, never
  // call playback.recalculate() again (that double-counts scene frames).
  let info = null;
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    info = await page.evaluate(() => {
      const p = document.querySelector('motion-canvas-player')?.player;
      return p ? { dur: p.duration.current, fps: p.playback.fps } : null;
    });
    if (info && info.dur > 0) break;
  }
  if (!info || !info.dur) throw new Error('player duration never resolved');
  console.log(`duration ${info.dur} frames @ ${info.fps}fps = ${(info.dur / info.fps).toFixed(1)}s`);

  for (const { t, name } of shots) {
    const frame = Math.round(t * info.fps);
    const r = await page.evaluate(async (f) => {
      const el = document.querySelector('motion-canvas-player');
      const p = el.player;
      p.requestSeek(f);
      await new Promise((res) => setTimeout(res, 900));
      const c = [...el.shadowRoot.querySelectorAll('canvas')].find((x) => x.width === 1920);
      return { frame: p.frame.current, data: c.toDataURL('image/png') };
    }, frame);
    const file = path.join(outDir, `${name}.png`);
    writeFileSync(file, Buffer.from(r.data.replace(/^data:image\/png;base64,/, ''), 'base64'));
    console.log(name, 'want', frame, 'got', r.frame, file);
  }
} finally {
  await browser.close();
}
