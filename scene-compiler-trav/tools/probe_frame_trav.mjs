#!/usr/bin/env node
// Probe a single frame of the preview player: rewrite project.ts to ONE scene,
// render that scene's canvas at a given in-scene time, then restore the project.
// Used to verify masthead/context legibility before the 27-minute master render.
//
// Usage: node tools/probe_frame_trav.mjs --scene 080 --at 0.9 --out probe.png
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name, fallback) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const sceneNum = arg('--scene', '001');
const at = Number(arg('--at', '1.0'));
const out = path.resolve(root, arg('--out', 'probe-frame.png'));
const url = arg('--url', 'http://127.0.0.1:9034/');

const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const importLine = fullText.split('\n').find((l) => l.startsWith(`import s${sceneNum} `));
if (!importLine) throw new Error(`scene ${sceneNum} not in project.ts`);
const id = importLine.match(/import (s\d+)/)[1];
const restore = () => writeFileSync(projectPath, fullText);
process.on('exit', restore);

writeFileSync(
  projectPath,
  `// TEMP probe project written by tools/probe_frame_trav.mjs\n` +
    `import { makeProject } from "@motion-canvas/core";\n` +
    `${importLine}\n\nexport default makeProject({\n  scenes: [${id}],\n  audio: "/narration-real.wav",\n});\n`,
);
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
try {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  await page.goto(`${url}?probe=${Date.now()}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => {
    const element = document.querySelector('motion-canvas-player');
    return element?.player?.duration?.current > 0;
  }, null, { timeout: 120000 });
  const info = await page.evaluate(() => {
    const element = document.querySelector('motion-canvas-player');
    return { frames: element.player.duration.current, fps: element.player.playback.fps };
  });
  const frame = Math.min(info.frames - 1, Math.round(at * info.fps));
  const dataUrl = await page.evaluate(async (f) => {
    const element = document.querySelector('motion-canvas-player');
    element.player.requestSeek(f);
    for (let i = 0; i < 1200; i++) {
      if (Math.abs(element.player.frame.current - f) <= 1) break;
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    const canvas = [...element.shadowRoot.querySelectorAll('canvas')].find(
      (item) => item.width === 1920 && item.height === 1080,
    );
    return canvas.toDataURL('image/png');
  }, frame);
  writeFileSync(out, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
  console.log(`scene ${sceneNum} frames=${info.frames} fps=${info.fps} seek=${frame} -> ${out}`);
} finally {
  await browser.close();
  restore();
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
}
