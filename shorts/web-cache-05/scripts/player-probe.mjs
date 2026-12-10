#!/usr/bin/env node
// Duration-stuck-at-0 probe: load the preview player page headlessly and dump
// player state + console errors/pageerrors until duration resolves or the
// window ends. Usage: node player-probe.mjs [--url http://localhost:9010/]
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const url = arg('--url', 'http://localhost:9010/');

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.log('[console]', m.type(), m.text().slice(0, 300));
});
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 500)));
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
for (let i = 0; i < 10; i++) {
  await page.waitForTimeout(3000);
  const s = await page.evaluate(() => {
    const el = document.querySelector('motion-canvas-player');
    if (!el) return { el: false };
    const p = el.player;
    const canvas = [...(el.shadowRoot?.querySelectorAll('canvas') ?? [])].find((c) => c.width === 1920);
    return { el: true, hasPlayer: !!p, dur: p?.duration?.current ?? null, fps: p?.playback?.fps ?? null, canvas: !!canvas };
  }).catch((e) => ({ evalError: String(e).slice(0, 200) }));
  console.log(i, JSON.stringify(s));
  if (s.dur > 0) break;
}
await browser.close();
