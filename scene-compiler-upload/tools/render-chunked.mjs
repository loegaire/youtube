#!/usr/bin/env node
// Memory-bounded master render (ISOLATED).
//
// One ffmpeg process (image2pipe -> libx264, muxed with the narration) receives
// frames from N browser sessions, each loading a bounded slice of the project.
// The player allocates a 1920x1080 canvas per scene at load, so slices of ~25-60
// scenes stay well inside the box's memory. Every slice is cut on an EVEN 60 fps
// frame count, so the 60 -> 30 fps map (2 source frames per output frame) is
// exact and the concatenated stream equals the whole-project stream frame for
// frame.
//
// HARD RULE: src/project.ts and dist/ are READ-ONLY here. Each chunk is built
// in a private /tmp tree (tools/iso_lib.mjs) — the old version rewrote the real
// project.ts per chunk and left a stub behind whenever it was killed, which is
// what clobbered the tree and fed precheck the wrong project.
//
// A crashed tab is retried from the first frame it did not deliver, so a retry
// never duplicates a frame.
//
// Usage: node tools/render-chunked.mjs [--output out.mp4] [--fps 30]
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, mkdirSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import path from 'node:path';
import { makeTree, buildTree, serve, projectInfo } from './iso_lib.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name, fallback) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const fps = Number(arg('--fps', '30'));
const output = path.resolve(root, arg('--output', 'output/file-upload-explained.mp4'));
const plan = JSON.parse(readFileSync(path.join(root, 'out/render-chunks.json'), 'utf8'));
mkdirSync(path.dirname(output), { recursive: true });

// FINAL ASSERTION before any render: the real project must be whole.
const { lines } = projectInfo(root);
if (lines.length !== 159) {
  console.error(`ABORT: src/project.ts has ${lines.length} scene imports, expected 159`);
  process.exit(2);
}
if (plan.imports.length !== 159) {
  console.error(`ABORT: out/render-chunks.json covers ${plan.imports.length} scenes, expected 159 — re-run tools/plan_chunks.py`);
  process.exit(2);
}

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

async function renderChunk(page, info, ci, chunk, fromFrame) {
  const chunkFrames = Math.round((info.durationFrames * fps) / info.playerFps);
  console.log(`[chunk ${ci + 1}] player ${info.durationFrames} fr @ ${info.playerFps} fps -> ${chunkFrames} out frames (plan ${chunk.frames / 2})`);
  if (chunkFrames !== chunk.frames / 2) {
    throw new Error(`chunk frame count mismatch: player ${chunkFrames} vs plan ${chunk.frames / 2}`);
  }
  for (let i = fromFrame; i < chunkFrames; i++) {
    const sourceFrame = Math.min(info.durationFrames - 1, Math.round((i * info.playerFps) / fps));
    const dataUrl = await page.evaluate(async (frame) => {
      const element = document.querySelector('motion-canvas-player');
      element.player.requestSeek(frame);
      for (let attempt = 0; attempt < 1200; attempt++) {
        if (Math.abs(element.player.frame.current - frame) <= 1) break;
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
}

for (let ci = 0; ci < plan.chunks.length; ci++) {
  const chunk = plan.chunks[ci];
  const T = makeTree(root, chunk.start, chunk.end);
  let server;
  try {
    buildTree(root, T);
    ({ server } = await serve(root, T));
    const port = server.httpServer.address().port;
    console.log(`[chunk ${ci + 1}/${plan.chunks.length}] scenes ${chunk.start + 1}-${chunk.end} built in ${T} on :${port}`);
    let attempt = 0;
    const chunkStartOut = plan.chunks.slice(0, ci).reduce((a, x) => a + x.frames / 2, 0);
    for (;;) {
      const from = written - chunkStartOut;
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
        await page.goto(`http://127.0.0.1:${port}/?chunk=${ci}&t=${Date.now()}`, { waitUntil: 'load', timeout: 120000 });
        await page.waitForFunction(() => {
          const element = document.querySelector('motion-canvas-player');
          const player = element?.player;
          const canvas = [...(element?.shadowRoot?.querySelectorAll('canvas') ?? [])]
            .find((item) => item.width === 1920 && item.height === 1080);
          return player?.duration?.current > 0 && player?.playback?.fps > 0 && canvas;
        }, null, { timeout: 180000 });
        const info = await page.evaluate(() => {
          const element = document.querySelector('motion-canvas-player');
          return { durationFrames: element.player.duration.current, playerFps: element.player.playback.fps };
        });
        const got = info.durationFrames / info.playerFps;
        const want = chunk.frames / 60;
        if (Math.abs(got - want) > 2) throw new Error(`wrong project on the chunk port: ${got.toFixed(2)}s != ${want.toFixed(2)}s`);
        await renderChunk(page, info, ci, chunk, from);
        break;
      } catch (error) {
        attempt++;
        if (attempt >= 4) throw error;
        console.log(`[chunk ${ci + 1}] attempt ${attempt} failed: ${String(error.message).slice(0, 160)} — resuming at frame ${from}`);
      } finally {
        await browser.close();
      }
    }
  } finally {
    if (server) await server.close();
    rmSync(T, { recursive: true, force: true });
  }
}

ffmpeg.stdin.end();
const [code] = await once(ffmpeg, 'close');
console.log(`ffmpeg exit ${code}; ${written} frames written; src/project.ts untouched`);
if (code !== 0) process.exit(code);
console.log(output);
