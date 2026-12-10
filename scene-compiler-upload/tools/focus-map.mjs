#!/usr/bin/env node
// Dump the staged element focus regions (src/focus-probe.ts) to out/focus-map.json.
// Usage: node tools/focus-map.mjs [--url http://127.0.0.1:9055/focus-probe.html]
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const url = arg('--url', 'http://127.0.0.1:9055/focus-probe.html');

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 400)));
page.on('console', (m) => {
  if (m.type() === 'error') console.log('[console]', m.text().slice(0, 300));
});
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => typeof window.__FOCUS_MAP__ === 'string', null, { timeout: 120000 });
const json = await page.evaluate(() => window.__FOCUS_MAP__);
const out = path.join(root, 'out/focus-map.json');
writeFileSync(out, json);
console.log(`wrote ${out} (${json.length} bytes)`);
await browser.close();
