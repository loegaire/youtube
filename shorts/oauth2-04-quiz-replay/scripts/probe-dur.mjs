#!/usr/bin/env node
// Probe the Motion Canvas preview player: dump console/pageerror and the
// resolved duration. Usage: node scripts/probe-dur.mjs [--url ...] [--wait 8]
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const url = arg('--url', 'http://127.0.0.1:9010/');
const waitS = Number(arg('--wait', '8'));

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', (m) => console.log(`[console:${m.type()}] ${m.text()}`));
page.on('response', (r) => { if (r.status() >= 400) console.log(`[http ${r.status()}] ${r.url()}`); });
page.on('requestfailed', (r) => console.log(`[reqfail] ${r.url()} ${r.failure()?.errorText}`));
page.on('pageerror', (e) => console.log(`[pageerror] ${e.message}`));
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.waitForTimeout(waitS * 1000);
const info = await page.evaluate(() => {
  const el = document.querySelector('motion-canvas-player');
  const p = el?.player;
  return {
    dur: p?.duration?.current,
    frame: p?.frame?.current,
    fps: p?.playback?.fps,
    state: p?.state?.current,
  };
});
console.log(JSON.stringify(info));
await browser.close();
