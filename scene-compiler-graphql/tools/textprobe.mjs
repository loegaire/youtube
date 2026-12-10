#!/usr/bin/env node
// Dump visible text nodes (absolute canvas coords) at one time from the player.
// usage: node tools/textprobe.mjs --url http://127.0.0.1:9032/ --t 3.4
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const url = arg('--url', 'http://127.0.0.1:9032/');
const t = Number(arg('--t', '0'));

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false,
  args: ['--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  let info;
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    info = await page.evaluate(() => {
      const p = document.querySelector('motion-canvas-player')?.player;
      return p ? { dur: p.duration.current, fps: p.playback.fps } : null;
    });
    if (info?.dur) break;
  }
  console.log('player', info);
  const nodes = await page.evaluate(async ({ t, fps }) => {
    const p = document.querySelector('motion-canvas-player').player;
    p.requestSeek(Math.round(t * fps));
    await new Promise((r) => setTimeout(r, 400));
    const view = p.playback.currentScene?.getView?.();
    const out = []; const seen = new Set();
    const walk = (n, op) => {
      if (!n || seen.has(n)) return; seen.add(n);
      let o = op;
      try { const v = n.opacity?.(); if (typeof v === 'number') o *= v; } catch {}
      if (o <= 0.05) return;
      let text = null;
      try { const v = n.text?.(); if (typeof v === 'string' && v.trim()) text = v; } catch {}
      if (text) {
        let pos = null, size = null;
        try { pos = n.absolutePosition(); size = n.size(); } catch {}
        out.push({ text, opacity: +o.toFixed(2), x: pos ? Math.round(pos.x) : null,
                   y: pos ? Math.round(pos.y) : null, w: size ? Math.round(size.x) : null });
      }
      for (const c of (n.children?.() ?? [])) walk(c, o);
    };
    walk(view, 1);
    return out;
  }, { t, fps: info.fps });
  for (const n of nodes.sort((a, b) => a.y - b.y)) {
    console.log(`${String(n.x).padStart(6)} ${String(n.y).padStart(6)} op${n.opacity}  ${JSON.stringify(n.text)}`);
  }
} finally { await browser.close(); }
