#!/usr/bin/env node
// Capture the master's focus moment for every beat WITHOUT encoding a video:
// builds the same memory-bounded chunks the renderer uses, seeks to each
// beat's focus time, and saves 1920x1080 PNGs to out/prev/bNN_KK.png.
// Feeds the focus audit's --frames-dir mode (pre-render check).
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'out/prev');
mkdirSync(outDir, { recursive: true });
const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const plan = JSON.parse(readFileSync(path.join(root, 'out/render-chunks.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(path.join(root, 'out/beat-manifest.json'), 'utf8'));
const beats = manifest.blocks.flatMap((b, bi) => b.beats.map((x, k) => ({ ...x, bi: bi + 1, k: k + 1 })));
const spans = manifest.blocks.flatMap((b) => b.beats.map((x) => Math.max(24, Math.round((x.t1 - x.t0) * 60))));
const localStart = [];
let acc = 0;
for (const s of spans) { localStart.push(acc); acc += s; }

const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);
const writeChunk = (start, end) => writeFileSync(projectPath,
  '// TEMP chunk project written by tools/capture-focus.mjs\n' +
  'import { makeProject } from "@motion-canvas/core";\n' + importLines.slice(start, end).join('\n') +
  '\n\nexport default makeProject({\n  scenes: [' + ids.slice(start, end).join(', ') +
  '],\n  audio: "narration-real.wav",\n});\n');

let saved = 0;
try {
  for (let ci = 0; ci < plan.chunks.length; ci++) {
    const chunk = plan.chunks[ci];
    writeChunk(chunk.start, chunk.end);
    execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
    const browser = await chromium.launch({
      executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false,
      args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
    });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 200)));
    await page.goto(`http://127.0.0.1:9032/?cap=${ci}-${Date.now()}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => {
      const el = document.querySelector('motion-canvas-player');
      return el?.player?.duration?.current > 0;
    }, null, { timeout: 120000 });
    const chunkStart = localStart[chunk.start];
    for (let g = chunk.start; g < chunk.end; g++) {
      const b = beats[g];
      const off = Math.min(0.66 * (b.t1 - b.t0), b.t1 - b.t0 - 0.08);
      const frame = Math.min(localStart[g] - chunkStart + Math.round(off * 60), localStart[g] - chunkStart + spans[g] - 3);
      const dataUrl = await page.evaluate(async (f) => {
        const el = document.querySelector('motion-canvas-player');
        el.player.requestSeek(f);
        for (let a = 0; a < 600; a++) {
          if (Math.abs(el.player.frame.current - f) <= 1) break;
          await new Promise((r) => requestAnimationFrame(r));
        }
        const canvas = [...el.shadowRoot.querySelectorAll('canvas')].find((c) => c.width === 1920 && c.height === 1080);
        return canvas.toDataURL('image/png');
      }, frame);
      writeFileSync(path.join(outDir, `b${String(b.bi).padStart(2, '0')}_${String(b.k).padStart(2, '0')}.png`),
        Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
      saved++;
    }
    await browser.close();
    console.log(`chunk ${ci + 1}/${plan.chunks.length}: ${saved} frames`);
  }
} finally {
  writeFileSync(projectPath, fullText);
  console.log('project.ts restored');
}
console.log(`saved ${saved} -> out/prev`);
