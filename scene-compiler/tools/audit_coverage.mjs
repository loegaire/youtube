#!/usr/bin/env node
// Visible-text coverage audit: seek to the same 3 frames per caption cue that
// qa_coverage samples, read the live Motion Canvas node tree (opacity > 0) and
// check every cue entity appears as on-screen text.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const samples = JSON.parse(readFileSync(path.join(root, 'out/coverage_samples.json'), 'utf8'));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://localhost:9031/', { waitUntil: 'load', timeout: 120000 });
  let info; for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 1000)); info = await page.evaluate(() => { const p = document.querySelector('motion-canvas-player')?.player; return p ? { dur: p.duration.current, fps: p.playback.fps } : null; }); if (info?.dur) break; }
  const results = [];
  for (const s of samples) {
    const texts = await page.evaluate(async ({ t, fps }) => {
      const p = document.querySelector('motion-canvas-player').player;
      p.requestSeek(Math.round(t * fps));
      await new Promise(r => setTimeout(r, 260));
      const view = p.playback.currentScene?.getView?.(); const out = []; const seen = new Set();
      const walk = (n, op) => { if (!n || seen.has(n)) return; seen.add(n);
        let o = op; try { const v = n.opacity?.(); if (typeof v === 'number') o *= v; } catch {}
        if (o <= 0.01) return;
        try { const tx = n.text?.(); if (typeof tx === 'string' && tx.trim()) out.push(tx); } catch {}
        const kids = typeof n.children === 'function' ? n.children() : [];
        for (const c of kids || []) walk(c, o);
      };
      walk(view, 1); return out;
    }, { t: s.t, fps: info.fps });
    const joined = texts.join(' ').toLowerCase();
    const missing = s.ents.filter((e) => !joined.includes(e.toLowerCase()));
    results.push({ cue: s.cue, t: s.t, words: s.words, entities: s.ents, missing, visibleChars: joined.replace(/[^a-z0-9]/g, '').length });
  }
  const withEnts = results.filter((r) => r.entities.length);
  const failed = results.filter((r) => r.missing.length);
  const placeholder = results.filter((r) => r.words > 8 && r.visibleChars < 12);
  const report = { samples: results.length, cues: new Set(results.map(r => r.cue)).size,
    entity_samples: withEnts.length, entity_passes: withEnts.filter(r => !r.missing.length).length,
    failures: failed.slice(0, 20), placeholders: placeholder };
  writeFileSync(path.join(root, 'out/visible_coverage_report.json'), JSON.stringify(report, null, 1));
  console.log(`visible coverage: ${report.entity_passes}/${report.entity_samples} entity samples pass; cues=${report.cues}`);
  console.log(`placeholder-grade frames: ${placeholder.length}`);
  for (const f of report.failures.slice(0, 8)) console.log(' FAIL', f.cue, f.t, f.missing);
} finally { await browser.close(); }
