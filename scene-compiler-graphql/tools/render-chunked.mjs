#!/usr/bin/env node
// Memory-bounded master render for the 261-scene compiler build.
//
// One ffmpeg process (image2pipe -> libx264, muxed with the narration) receives
// frames from N browser sessions, each loading a bounded slice of the project.
// The player allocates a 1920x1080 canvas per scene at load, so the 261-scene
// project OOM-kills the tab during its duration pass; slices of ~60 scenes stay
// well inside the box's memory. Every slice is cut on an EVEN 60 fps frame
// count, so the 60 -> 30 fps map (2 source frames per output frame) is exact and
// the concatenated stream equals the whole-project stream frame for frame.
//
// A crashed tab is retried from the first frame it did not deliver, so a retry
// never duplicates a frame.
//
// Usage: node tools/render-chunked.mjs [--output out.mp4] [--url http://...] [--fps 30]
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { once } from 'node:events';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name, fallback) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const url = arg('--url', 'http://127.0.0.1:9032/');
const fps = Number(arg('--fps', '30'));
const output = path.resolve(root, arg('--output', 'output/oauth-explained.mp4'));
const plan = JSON.parse(readFileSync(path.join(root, 'out/render-chunks.json'), 'utf8'));
mkdirSync(path.dirname(output), { recursive: true });

const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);

const writeChunkProject = (start, end) =>
  writeFileSync(
    projectPath,
    '// TEMP chunk project written by tools/render-chunked.mjs\n' +
      'import { makeProject } from "@motion-canvas/core";\n' +
      importLines.slice(start, end).join('\n') +
      '\n\nexport default makeProject({\n  scenes: [' +
      ids.slice(start, end).join(', ') +
      '],\n  audio: "../narration-real.wav",\n});\n',
  );

const ffmpeg = spawn('ffmpeg', [
  '-y', '-hide_banner', '-loglevel', 'error',
  '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(fps), '-i', 'pipe:0',
  '-i', plan.narration,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '128k', '-ac', '1', '-ar', '24000',
  '-shortest', '-movflags', '+faststart',
  output,
], { stdio: ['pipe', 'inherit', 'inherit'] });

let written = 0;
const started = Date.now();
const totalOut = plan.totalFrames / 2;

async function renderChunk(ci, chunk, fromFrame) {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    chromiumSandbox: false,
    args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await context.setDefaultCacheEnabled?.(false);
    const page = await context.newPage();
    await page.goto(`${url}?chunk=${ci}&t=${Date.now()}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => {
      const element = document.querySelector('motion-canvas-player');
      const player = element?.player;
      const canvas = [...(element?.shadowRoot?.querySelectorAll('canvas') ?? [])]
        .find((item) => item.width === 1920 && item.height === 1080);
      return player?.duration?.current > 0 && player?.playback?.fps > 0 && canvas;
    }, null, { timeout: 180000 });
    const info = await page.evaluate(() => {
      const element = document.querySelector('motion-canvas-player');
      return {
        durationFrames: element.player.duration.current,
        playerFps: element.player.playback.fps,
      };
    });
    const chunkFrames = Math.round((info.durationFrames * fps) / info.playerFps);
    console.log(`[chunk ${ci + 1}] player ${info.durationFrames} fr @ ${info.playerFps} fps -> ${chunkFrames} out frames (plan ${chunk.frames / 2})`);
    if (chunkFrames !== chunk.frames / 2) {
      throw new Error(`chunk frame count mismatch: player ${chunkFrames} vs plan ${chunk.frames / 2}`);
    }
    for (let i = fromFrame; i < chunkFrames; i++) {
      const sourceFrame = Math.min(info.durationFrames - 1, Math.round((i * info.playerFps) / fps));
      const dataUrl = await page.evaluate(async (frame) => {
        const element = document.querySelector('motion-canvas-player');
        // A paused/stalled player never fires rAF, so an unbounded rAF loop hangs
        // page.evaluate forever. Bound every frame by wall clock, re-kick
        // playback when the frame stops advancing, and THROW on a dead player so
        // the chunk retry recovers with a fresh page instead of hanging.
        const deadline = performance.now() + 15000;
        let last = null, stalls = 0;
        element.player.requestSeek(frame);
        for (;;) {
          const cur = element.player.frame.current;
          if (Math.abs(cur - frame) <= 1) break;
          if (performance.now() > deadline) {
            throw new Error(`seek stalled: player frame ${cur} != ${frame}`);
          }
          if (cur === last) {
            if (++stalls > 30) {
              element.player.play();
              element.player.requestSeek(frame);
              stalls = 0;
            }
          } else stalls = 0;
          last = cur;
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        const canvas = [...element.shadowRoot.querySelectorAll('canvas')]
          .find((item) => item.width === 1920 && item.height === 1080);
        return canvas.toDataURL('image/png');
      }, sourceFrame);
      if (!ffmpeg.stdin.write(Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'))) {
        await once(ffmpeg.stdin, 'drain');
      }
      written++;
      if (written % 300 === 0 || written === totalOut) {
        const el = (Date.now() - started) / 1000;
        console.log(`Rendered ${written}/${totalOut} (${(written / el).toFixed(1)} fps, ${el.toFixed(0)} s)`);
      }
    }
  } finally {
    await browser.close();
  }
}

for (let ci = 0; ci < plan.chunks.length; ci++) {
  const chunk = plan.chunks[ci];
  writeChunkProject(chunk.start, chunk.end);
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  console.log(`[chunk ${ci + 1}/${plan.chunks.length}] scenes ${chunk.start + 1}-${chunk.end} built`);
  let attempt = 0;
  const chunkStartOut = plan.chunks.slice(0, ci).reduce((a, x) => a + x.frames / 2, 0);
  for (;;) {
    const from = written - chunkStartOut;
    try {
      await renderChunk(ci, chunk, from);
      break;
    } catch (error) {
      attempt++;
      if (attempt >= 4) throw error;
      console.log(`[chunk ${ci + 1}] attempt ${attempt} failed: ${String(error.message).slice(0, 160)} — resuming at frame ${from}`);
    }
  }
}

ffmpeg.stdin.end();
const [code] = await once(ffmpeg, 'close');
writeFileSync(projectPath, fullText);
console.log(`ffmpeg exit ${code}; ${written} frames written; project.ts restored`);
if (code !== 0) process.exit(code);
console.log(output);
