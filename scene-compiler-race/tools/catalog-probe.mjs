#!/usr/bin/env node
// Capture the fully-revealed block catalog: one 1920x1080 PNG per block plus
// every element's regions / final counter+typer text (out/catalog.json).
// Builds a 16-scene probe project (makeBeatScene k=-1 = catalog mode), then
// restores src/project.ts. Requires the preview server on :9032.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
mkdirSync(path.join(root, 'out/catalog'), { recursive: true });
const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');

const lines = [];
const ids = [];
for (let i = 1; i <= 16; i++) {
  lines.push(`import c${String(i).padStart(2, '0')} from "./catalog-scenes/c${String(i).padStart(2, '0')}?scene";`);
  ids.push(`c${String(i).padStart(2, '0')}`);
}
writeFileSync(
  projectPath,
  '// TEMP catalog probe project written by tools/catalog-probe.mjs\n' +
    'import { makeProject } from "@motion-canvas/core";\n' + lines.join('\n') +
    '\n\nexport default makeProject({\n  scenes: [' + ids.join(', ') + '],\n  audio: "narration-real.wav",\n});\n',
);
try {
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  console.log('catalog build done');

  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    chromiumSandbox: false,
    args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.addInitScript(() => { window.__FOCUS_PROBE__ = true; });
  page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));
  await page.goto(`http://127.0.0.1:9032/?catalog=${Date.now()}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('motion-canvas-player');
    return el?.player?.duration?.current > 0 && el?.player?.playback?.fps > 0;
  }, null, { timeout: 180000 });
  const info = await page.evaluate(() => ({
    frames: document.querySelector('motion-canvas-player').player.duration.current,
    fps: document.querySelector('motion-canvas-player').player.playback.fps,
  }));
  console.log(`player ${info.frames} frames @ ${info.fps}`);
  const per = info.frames / 16;
  for (let i = 0; i < 16; i++) {
    const target = Math.min(info.frames - 2, Math.round(i * per) + 25);
    const dataUrl = await page.evaluate(async (frame) => {
      const el = document.querySelector('motion-canvas-player');
      el.player.requestSeek(frame);
      for (let a = 0; a < 900; a++) {
        if (Math.abs(el.player.frame.current - frame) <= 1) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      await new Promise((r) => setTimeout(r, 150));
      const canvas = [...el.shadowRoot.querySelectorAll('canvas')]
        .find((c) => c.width === 1920 && c.height === 1080);
      return canvas.toDataURL('image/png');
    }, target);
    writeFileSync(path.join(root, `out/catalog/b${String(i + 1).padStart(2, '0')}.png`),
      Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
  }
  const elems = await page.evaluate(() => window.__FOCUS_ELEMS__ ?? null);
  if (!elems) throw new Error('no __FOCUS_ELEMS__ dump');
  writeFileSync(path.join(root, 'out/catalog.json'), JSON.stringify(elems, null, 1));
  console.log(`elements=${Object.keys(elems).length} -> out/catalog.json`);
  await browser.close();
} finally {
  writeFileSync(projectPath, fullText);
  console.log('project.ts restored');
}
