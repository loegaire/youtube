#!/usr/bin/env node
// Per-shot overrun probe: build with all shots at 0.5s except the target at 60s,
// then measured duration beyond 60s (+~0.5s*others + fades) is that shot's overrun.
// Usage: node scripts/shotoverrun.mjs <scene-stem> <shotId> <totalShots>
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [, , stem, shot, totalArg] = process.argv;
const total = Number(totalArg);
const file = `src/scenes/${stem}.tsx`;
const orig = readFileSync(file, 'utf8');
const dMatch = orig.match(/const D: Record<string, number> = \{([^}]*)\};/);
const ids = [...dMatch[1].matchAll(/"(\d+)":\s*[\d.]+/g)].map(m => m[1]);
const newD = ids.map(id => `"${id}": ${id === shot ? 60 : 0.5}`).join(', ');
writeFileSync(file, orig.replace(dMatch[0], `const D: Record<string, number> = { ${newD} };`));
execSync('npm run build', { stdio: ['ignore', 'ignore', 'pipe'] });
writeFileSync(file, orig); // restore immediately

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', e => console.log('PAGEERROR:', String(e).slice(0, 200)));
await page.addInitScript(() => {
  const hook = (el) => {
    try { el.player.logger.onLogged.subscribe((p) => { if (p.level === 'error') console.log('LOG[error]:', p.message.slice(0, 140)); }); return true; }
    catch (e) { return false; }
  };
  const obs = new MutationObserver(() => {
    const el = document.querySelector('motion-canvas-player');
    if (el && el.player && hook(el)) obs.disconnect();
  });
  obs.observe(document, { childList: true, subtree: true });
});
await page.goto('http://127.0.0.1:9010/', { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => (document.querySelector('motion-canvas-player')?.player?.duration?.current ?? 0) > 0, null, { timeout: 45000 }).catch(() => {});
const d = await page.evaluate(() => document.querySelector('motion-canvas-player')?.player?.duration?.current);
await browser.close();
const sec = d / 30;
const expected = 60 + (total - 1) * 0.5;
console.log(`shot ${shot}: total ${sec.toFixed(2)}s, expected ~${expected.toFixed(2)}s, OVERRUN ${(sec - expected).toFixed(2)}s`);
