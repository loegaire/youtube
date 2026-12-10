#!/usr/bin/env node
// Layout probe: seek to times, dump every visible text node with its absolute
// position/size, flag text whose box leaves the 1920x1080 frame or that
// overlaps another text box (chip rows colliding).
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';

const url = process.argv[process.argv.indexOf('--url') + 1] || 'http://localhost:9025/';
const times = (process.argv[process.argv.indexOf('--times') + 1] || '470,140,56').split(',').map(Number);

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false,
  args: ['--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  let info;
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    info = await page.evaluate(() => {
      const p = document.querySelector('motion-canvas-player')?.player;
      return p ? { dur: p.duration.current, fps: p.playback.fps } : null;
    });
    if (info?.dur) break;
  }
  console.log('player', info);
  for (const t of times) {
    const nodes = await page.evaluate(async ({ t, fps }) => {
      const p = document.querySelector('motion-canvas-player').player;
      p.requestSeek(Math.round(t * fps));
      await new Promise((r) => setTimeout(r, 350));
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
          out.push({
            text, opacity: o,
            x: pos ? Math.round(pos.x) : null, y: pos ? Math.round(pos.y) : null,
            w: size ? Math.round(size.x) : null, h: size ? Math.round(size.y) : null,
          });
        }
        const kids = typeof n.children === 'function' ? n.children() : [];
        for (const c of kids || []) walk(c, o);
      };
      walk(view, 1);
      return out;
    }, { t, fps: info.fps });
    const outside = nodes.filter((n) => n.x != null && (n.x - n.w / 2 < -0.5 || n.x + n.w / 2 > 1920.5));
    const band = nodes.filter((n) => n.y != null && n.y > 740 && n.y < 900);
    // text-box overlap pairs inside the chip band
    const ov = [];
    for (let i = 0; i < band.length; i++) {
      for (let j = i + 1; j < band.length; j++) {
        const a = band[i], b = band[j];
        if (a.x == null || b.x == null || !a.w || !b.w) continue;
        const ax0 = a.x - a.w / 2, ax1 = a.x + a.w / 2, bx0 = b.x - b.w / 2, bx1 = b.x + b.w / 2;
        const ix = Math.min(ax1, bx1) - Math.max(ax0, bx0);
        const iy = Math.min(a.y + (a.h || 20) / 2, b.y + (b.h || 20) / 2) - Math.max(a.y - (a.h || 20) / 2, b.y - (b.h || 20) / 2);
        if (ix > 8 && iy > 4) ov.push([a.text.slice(0, 18), b.text.slice(0, 18), Math.round(ix), Math.round(iy)]);
      }
    }
    console.log(`\n== t=${t}s  texts=${nodes.length}`);
    console.log('  outside frame:', outside.map((n) => `${n.text.slice(0, 24)} x=${n.x} w=${n.w} y=${n.y}`).slice(0, 8));
    console.log('  chip band:', band.map((n) => `"${n.text.slice(0, 18)}"(x${n.x},y${n.y})`).join(' '));
    console.log('  overlaps:', ov.slice(0, 8));
  }
} finally {
  await browser.close();
}
