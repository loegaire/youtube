#!/usr/bin/env node
// Chunk probe: build each render chunk, verify its duration equals the plan,
// and capture three stills (10/50/90%) for layout review.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'http://127.0.0.1:9066/';
const outDir = path.join(root, 'qa-chunk');
mkdirSync(outDir, { recursive: true });
const plan = JSON.parse(readFileSync(path.join(root, 'out/render-chunks.json'), 'utf8'));
const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);

let bad = 0;
for (let ci = 0; ci < plan.chunks.length; ci++) {
  const c = plan.chunks[ci];
  writeFileSync(projectPath,
    '// TEMP chunk probe\nimport { makeProject } from "@motion-canvas/core";\n' +
    importLines.slice(c.start, c.end).join('\n') +
    '\n\nexport default makeProject({\n  scenes: [' + ids.slice(c.start, c.end).join(', ') +
    '],\n  audio: "../narration-real.wav",\n});\n');
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  await new Promise((r) => setTimeout(r, 4000));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  let ok = false;
  for (let a = 0; a < 3 && !ok; a++) {
    await page.goto(`${url}?c=${ci}&a=${a}&t=${Date.now()}`, { waitUntil: 'load', timeout: 60000 }).catch(() => {});
    try {
      await page.waitForFunction(() => document.querySelector('motion-canvas-player')?.player?.duration?.current > 0, null, { timeout: 30000 });
      ok = true;
    } catch (e) { await page.waitForTimeout(2000); }
  }
  const st = await page.evaluate(() => {
    const el = document.querySelector('motion-canvas-player');
    return { dur: el?.player?.duration?.current ?? -1, fps: el?.player?.playback?.fps ?? -1 };
  }).catch(() => ({ dur: -1 }));
  const good = st.dur === c.frames;
  if (!good) bad++;
  console.log(`chunk ${ci + 1}: plan ${c.frames} fr, player ${st.dur} fr -> ${good ? 'OK' : 'MISMATCH'}`);
  if (good) {
    for (const frac of [0.1, 0.5, 0.9]) {
      const target = Math.round(c.frames * frac);
      const dataUrl = await page.evaluate(async (frame) => {
        const el = document.querySelector('motion-canvas-player');
        el.player.requestSeek(frame);
        for (let k = 0; k < 900; k++) {
          if (Math.abs(el.player.frame.current - frame) <= 1) break;
          await new Promise((r) => requestAnimationFrame(r));
        }
        const canvas = [...el.shadowRoot.querySelectorAll('canvas')].find((cv) => cv.width === 1920 && cv.height === 1080);
        return canvas.toDataURL('image/png');
      }, target);
      writeFileSync(path.join(outDir, `c${ci + 1}-${String(Math.round(frac * 100)).padStart(2, '0')}.png`),
        Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
    }
  }
  await browser.close();
}
writeFileSync(projectPath, fullText);
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
console.log(bad ? `PROBE FAIL ${bad}` : 'PROBE PASS');
