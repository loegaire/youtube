#!/usr/bin/env node
// Capture one full frame per beat (at 66%) for a single block, for focus precheck.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'http://127.0.0.1:9066/';
const bi = Number(process.argv[2] || 1);
const outDir = path.join(root, 'qa-precheck', `b${String(bi).padStart(2, '0')}`);
mkdirSync(outDir, { recursive: true });
const fullText = readFileSync(path.join(root, 'src/project.ts'), 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);
const manifest = JSON.parse(readFileSync(path.join(root, 'out/beat-manifest.json'), 'utf8'));
let acc = 0;
for (let i = 0; i < bi - 1; i++) acc += manifest.blocks[i].beats.length;
const beats = manifest.blocks[bi - 1].beats;
const n = beats.length;
process.on('exit', () => {
  try { writeFileSync(path.join(root, 'src/project.ts'), fullText); } catch (e) {}
});
writeFileSync(path.join(root, 'src/project.ts'),
  'import { makeProject } from "@motion-canvas/core";\n' + importLines.slice(acc, acc + n).join('\n') +
  '\n\nexport default makeProject({\n  scenes: [' + ids.slice(acc, acc + n).join(', ') + '],\n  audio: "../narration-real.wav",\n});\n');
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
try { execFileSync('bash', ['-c', 'fuser -k 9066/tcp 2>/dev/null']); } catch (e) {}
await new Promise((r) => setTimeout(r, 500));
const srv = spawn('node', ['node_modules/.bin/vite', '--host', '127.0.0.1', '--config', 'vite.preview.config.ts', '--port', '9066', '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('vite timeout')), 30000); srv.stdout.on('data', (d) => { if (String(d).includes('Local:')) { clearTimeout(t); resolve(); } }); srv.on('exit', (c) => { clearTimeout(t); reject(new Error('vite exited ' + c)); }); });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
let ok = false;
for (let a = 0; a < 3 && !ok; a++) {
  await page.goto(`${url}?pc=${Date.now()}&a=${a}`, { waitUntil: 'load', timeout: 60000 }).catch(() => {});
  try { await page.waitForFunction(() => document.querySelector('motion-canvas-player')?.player?.duration?.current > 500, null, { timeout: 30000 }); ok = true; } catch (e) { await page.waitForTimeout(1500); }
}
const info = await page.evaluate(() => { const p = document.querySelector('motion-canvas-player').player; return { d: p.duration.current, fps: p.playback.fps }; });
console.log('player', JSON.stringify(info), 'scenes', n);
const spans = beats.map((x) => Math.max(24, Math.round((x.t1 - x.t0) * 60)));
let local = 0;
for (let k = 0; k < n; k++) {
  const target = Math.min(info.d - 2, local + Math.round(spans[k] * 0.66));
  const dataUrl = await page.evaluate(async (frame) => {
    const el = document.querySelector('motion-canvas-player');
    el.player.requestSeek(frame);
    for (let a = 0; a < 900; a++) { if (Math.abs(el.player.frame.current - frame) <= 1) break; await new Promise((r) => requestAnimationFrame(r)); }
    const c = [...el.shadowRoot.querySelectorAll('canvas')].find((x) => x.width === 1920 && x.height === 1080);
    return c.toDataURL('image/png');
  }, target);
  writeFileSync(path.join(outDir, `k${String(k).padStart(2, '0')}.png`), Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
  local += spans[k];
}
writeFileSync(path.join(root, 'src/project.ts'), fullText);
try { process.kill(-srv.pid, 'SIGTERM'); } catch (e) {}
await browser.close();
console.log('captured', n, '->', outDir);
