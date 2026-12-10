#!/usr/bin/env node
// Build a small scene range and probe the player for errors / duration.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const from = Number(process.argv[2] || 1);
const to = Number(process.argv[3] || 3);
const PORT = 9066;
const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);
writeFileSync(projectPath,
  'import { makeProject } from "@motion-canvas/core";\n' + importLines.slice(from - 1, to).join('\n') +
  '\n\nexport default makeProject({\n  scenes: [' + ids.slice(from - 1, to).join(', ') + '],\n  audio: "narration-real.wav",\n});\n');
try { execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' }); } catch (e) { console.log('BUILD FAILED', String(e).slice(0, 500)); }
writeFileSync(projectPath, fullText);
try { execFileSync('bash', ['-c', `fuser -k ${PORT}/tcp 2>/dev/null`]); } catch (e) {}
await new Promise((r) => setTimeout(r, 500));
const srv = spawn('node', ['node_modules/.bin/vite', '--host', '127.0.0.1', '--config', 'vite.preview.config.ts', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('vite timeout')), 30000);
  srv.stdout.on('data', (d) => { if (String(d).includes('Local:')) { clearTimeout(t); resolve(); } });
});
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.log('[pageerror]', String(e.stack || e).slice(0, 1200)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[console.' + m.type() + ']', m.text().slice(0, 600)); });
await page.goto(`http://127.0.0.1:${PORT}/?p=${Date.now()}`, { waitUntil: 'load', timeout: 120000 }).catch((e) => console.log('goto', String(e).slice(0, 200)));
const t0 = Date.now();
for (let i = 0; i < 15; i++) {
  await page.waitForTimeout(2000);
  const d = await page.evaluate(() => document.querySelector('motion-canvas-player')?.player?.duration?.current ?? -1);
  console.log('dur', d, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
const info = await page.evaluate(() => {
  const p = document.querySelector('motion-canvas-player')?.player;
  return p ? { d: p.duration.current, fps: p.playback.fps, frame: p.frame.current, state: p.state } : null;
});
console.log('player', JSON.stringify(info), 'scenes', to - from + 1);
try { process.kill(-srv.pid, 'SIGTERM'); } catch (e) {}
await browser.close();
