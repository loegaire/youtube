#!/usr/bin/env node
// Region probe: for each --times entry (seconds), seek the preview player and
// dump window.__focus (registered region + gate-node bbox from the stage) plus
// every visible Txt node's absolute position and measured size.
// usage: node tools/focus_probe.mjs --url http://127.0.0.1:9044/ --times 20.9,42.2
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const url = arg('--url', 'http://127.0.0.1:9044/');
const times = arg('--times', '0').split(',').map(Number);

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false,
  args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('motion-canvas-player');
    return el?.player?.duration?.current > 0;
  }, null, { timeout: 120000 });
  const fps = await page.evaluate(() => document.querySelector('motion-canvas-player').player.playback.fps);
  for (const t of times) {
    const out = await page.evaluate(async ({ t, fps }) => {
      const p = document.querySelector('motion-canvas-player').player;
      p.requestSeek(Math.round(t * fps));
      await new Promise((r) => setTimeout(r, 500));
      const view = p.playback.currentScene?.getView?.();
      const txt = []; const seen = new Set();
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
          txt.push({ text, op: +o.toFixed(2), x: pos ? +pos.x.toFixed(1) : null,
                     y: pos ? +pos.y.toFixed(1) : null,
                     w: size ? +size.x.toFixed(1) : null, h: size ? +size.y.toFixed(1) : null });
        }
        for (const c of (n.children?.() ?? [])) walk(c, o);
      };
      walk(view, 1);
      return { focus: globalThis.__focus ?? null, txt: txt.sort((a, b) => a.y - b.y) };
    }, { t, fps });
    console.log(`\n=== t=${t} fps=${fps}`);
    console.log('FOCUS ' + JSON.stringify(out.focus));
    for (const n of out.txt) {
      if (n.w > 40 && n.h < 60) console.log(`  T y=${String(n.y).padStart(7)} x=${String(n.x).padStart(7)} w=${n.w} h=${n.h} op${n.op} ${JSON.stringify(n.text.slice(0, 70))}`);
    }
  }
} finally { await browser.close(); }
