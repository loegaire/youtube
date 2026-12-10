#!/usr/bin/env node
// Capture QA stills at given frames from the Motion Canvas editor player.
// Usage: node scripts/capture-frames.mjs --frames 30,900,2700 --out qa
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name, fallback) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const url = arg('--url', 'http://localhost:5173/');
const frames = arg('--frames', '0').split(',').map((s) => parseInt(s, 10));
const outDir = path.resolve(root, arg('--out', 'qa'));
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => {
  const element = document.querySelector('motion-canvas-player');
  const player = element?.player;
  const canvas = [...(element?.shadowRoot?.querySelectorAll('canvas') ?? [])]
    .find((item) => item.width === 1920 && item.height === 1080);
  return player?.duration?.current > 0 && player?.playback?.fps > 0 && canvas;
}, null, { timeout: 120000 });

const info = await page.evaluate(() => {
  const element = document.querySelector('motion-canvas-player');
  return {
    durationFrames: element.player.duration.current,
    playerFps: element.player.playback.fps,
  };
});
console.log(`player: ${info.durationFrames} frames @ ${info.playerFps} fps`);

for (const f of frames) {
  const frame = Math.min(info.durationFrames - 1, f);
  const dataUrl = await page.evaluate(async (target) => {
    const element = document.querySelector('motion-canvas-player');
    element.player.requestSeek(target);
    for (let attempt = 0; attempt < 1200; attempt++) {
      if (Math.abs(element.player.frame.current - target) <= 1) break;
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    const canvas = [...element.shadowRoot.querySelectorAll('canvas')]
      .find((item) => item.width === 1920 && item.height === 1080);
    return canvas.toDataURL('image/png');
  }, frame);
  const file = path.join(outDir, `frame_${String(frame).padStart(6, '0')}.png`);
  writeFileSync(file, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
  console.log(`saved ${file}`);
}
await browser.close();
