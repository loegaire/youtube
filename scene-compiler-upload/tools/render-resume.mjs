#!/usr/bin/env node
// RESUMABLE chunked master render (per-chunk parts -> concat -> mux narration).
//
// The single-pipe renderer (render-chunked.mjs) cannot survive being killed: a
// dead pipe leaves an unfinalized mp4 (no moov atom). This variant finalizes
// EVERY chunk into out/render-parts/partNN.mp4, so a restart only re-renders
// the chunks that are missing or frame-short. The final concat is a stream copy
// (identical encoder settings) and the narration is muxed once, so the master
// stays single-encoded per segment and A/V stays at frame 0.
//
// Usage: node tools/render-resume.mjs [--output output/x.mp4] [--only 3,4]
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { once } from 'node:events';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name, fallback) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const fps = Number(arg('--fps', '30'));
const output = path.resolve(root, arg('--output', 'output/file-upload-explained.mp4'));
const only = arg('--only', '').split(',').filter(Boolean).map((n) => Number(n) - 1);
const plan = JSON.parse(readFileSync(path.join(root, 'out/render-chunks.json'), 'utf8'));
const partsDir = path.join(root, 'out/render-parts');
mkdirSync(partsDir, { recursive: true });
mkdirSync(path.dirname(output), { recursive: true });

const projectPath = path.join(root, 'src/project.ts');
const fullText = readFileSync(projectPath, 'utf8');
const importLines = fullText.split('\n').filter((l) => l.startsWith('import s'));
const ids = importLines.map((l) => l.match(/import (s\d+)/)[1]);
if (ids.length !== plan.chunks[plan.chunks.length - 1].end) {
  throw new Error(`project.ts has ${ids.length} imports, plan ends at ${plan.chunks[plan.chunks.length - 1].end}`);
}

const writeChunkProject = (start, end) =>
  writeFileSync(
    projectPath,
    '// TEMP chunk project written by tools/render-resume.mjs\n' +
      'import { makeProject } from "@motion-canvas/core";\n' +
      importLines.slice(start, end).join('\n') +
      '\n\nexport default makeProject({\n  scenes: [' +
      ids.slice(start, end).join(', ') +
      '],\n  audio: "../narration-paced.wav",\n});\n',
  );

const PORT = Number(arg('--port', '9079'));
let server = null;
async function startServer() {
  try { execFileSync('bash', ['-c', `fuser -k ${PORT}/tcp 2>/dev/null`]); } catch (e) { /* no listener */ }
  await new Promise((r) => setTimeout(r, 500));
  server = spawn('node', ['node_modules/.bin/vite', '--host', '127.0.0.1', '--config', 'vite.preview.config.ts',
    '--port', String(PORT), '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  const out = [];
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('vite start timeout: ' + out.join('').slice(-300))), 40000);
    server.stdout.on('data', (d) => { out.push(String(d)); if (String(d).includes('Local:')) { clearTimeout(t); resolve(); } });
    server.stderr.on('data', (d) => out.push(String(d)));
    server.on('exit', (c) => { clearTimeout(t); reject(new Error('vite exited ' + c)); });
  });
  await new Promise((r) => setTimeout(r, 800));
}
async function stopServer() {
  if (!server) return;
  try { process.kill(-server.pid, 'SIGTERM'); } catch (e) { server.kill('SIGTERM'); }
  await new Promise((r) => { server.once('exit', r); setTimeout(r, 3000); });
  server = null;
}

function partFrames(part) {
  try {
    const n = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets',
      '-show_entries', 'stream=nb_read_packets', '-of', 'default=nw=1:nk=1', part], { encoding: 'utf8' }).trim();
    return Number(n);
  } catch (e) { return -1; }
}

async function renderChunk(ci, chunk, outFile) {
  const tmpFile = outFile + '.tmp.mp4';
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    chromiumSandbox: false,
    args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
  });
  let ffmpeg = null;
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await context.setDefaultCacheEnabled?.(false);
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/?chunk=${ci}&t=${Date.now()}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => {
      const element = document.querySelector('motion-canvas-player');
      const player = element?.player;
      const canvas = [...(element?.shadowRoot?.querySelectorAll('canvas') ?? [])]
        .find((item) => item.width === 1920 && item.height === 1080);
      return player?.duration?.current > 0 && player?.playback?.fps > 0 && canvas;
    }, null, { timeout: 180000 });
    // duration pass is async: wait until the value stops moving
    let info = await page.evaluate(() => {
      const element = document.querySelector('motion-canvas-player');
      return { d: element.player.duration.current, fps: element.player.playback.fps };
    });
    let stable = -1;
    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(1500);
      const d = await page.evaluate(() => document.querySelector('motion-canvas-player').player.duration.current);
      if (d === stable) break;
      stable = d;
    }
    info = await page.evaluate(async () => {
      const r = await fetch('/dist/project.js', { cache: 'no-store' });
      const b = await r.blob();
      const el = document.querySelector('motion-canvas-player');
      return { d: el.player.duration.current, fps: el.player.playback.fps, bytes: b.size };
    });
    const chunkFrames = Math.round((info.d * fps) / info.fps);
    console.log(`[chunk ${ci + 1}] dist ${info.bytes} B · player ${info.d} fr @ ${info.fps} fps -> ${chunkFrames} out frames (plan ${chunk.frames / 2})`);
    if (chunkFrames !== chunk.frames / 2) {
      throw new Error(`chunk frame count mismatch: player ${chunkFrames} vs plan ${chunk.frames / 2}`);
    }
    ffmpeg = spawn('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(fps), '-i', 'pipe:0',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-an', '-movflags', '+faststart', tmpFile,
    ], { stdio: ['pipe', 'inherit', 'inherit'] });
    const started = Date.now();
    for (let i = 0; i < chunkFrames; i++) {
      const sourceFrame = Math.min(info.d - 1, Math.round((i * info.fps) / fps));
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
      if (i % 300 === 0 && i > 0) {
        const el = (Date.now() - started) / 1000;
        console.log(`[chunk ${ci + 1}] ${i}/${chunkFrames} (${(i / el).toFixed(1)} fps, ${el.toFixed(0)} s)`);
      }
    }
    ffmpeg.stdin.end();
    const [code] = await once(ffmpeg, 'close');
    if (code !== 0) throw new Error(`ffmpeg exit ${code} for chunk ${ci + 1}`);
    renameSync(tmpFile, outFile);
    const n = partFrames(outFile);
    console.log(`[chunk ${ci + 1}] DONE ${n} frames -> ${path.basename(outFile)}`);
    if (n !== chunkFrames) throw new Error(`part frame count ${n} != ${chunkFrames}`);
  } finally {
    await browser.close();
    if (ffmpeg && !ffmpeg.killed && ffmpeg.exitCode === null) ffmpeg.kill('SIGKILL');
  }
}

const restore = () => { try { writeFileSync(projectPath, fullText); } catch (e) { /* ignore */ } };
process.on('SIGINT', () => { restore(); process.exit(130); });
process.on('SIGTERM', () => { restore(); process.exit(143); });

for (let ci = 0; ci < plan.chunks.length; ci++) {
  if (only.length && !only.includes(ci)) continue;
  const chunk = plan.chunks[ci];
  const want = chunk.frames / 2;
  const part = path.join(partsDir, `part${String(ci + 1).padStart(2, '0')}.mp4`);
  if (existsSync(part) && partFrames(part) === want) {
    console.log(`[chunk ${ci + 1}/${plan.chunks.length}] already complete (${want} frames) — skipped`);
    continue;
  }
  writeChunkProject(chunk.start, chunk.end);
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  await stopServer();
  await startServer();
  console.log(`[chunk ${ci + 1}/${plan.chunks.length}] scenes ${chunk.start + 1}-${chunk.end} built (server restarted)`);
  try {
    await renderChunk(ci, chunk, part);
  } catch (error) {
    console.log(`[chunk ${ci + 1}] FAILED: ${String(error.message).slice(0, 200)}`);
    restore();
    await stopServer();
    throw error;
  }
}

await stopServer();
restore();

const parts = plan.chunks.map((c, i) => path.join(partsDir, `part${String(i + 1).padStart(2, '0')}.mp4`));
let total = 0;
for (let i = 0; i < parts.length; i++) {
  const n = partFrames(parts[i]);
  console.log(`part ${i + 1}: ${n} frames (plan ${plan.chunks[i].frames / 2})`);
  total += n;
  if (n !== plan.chunks[i].frames / 2) throw new Error(`part ${i + 1} frame mismatch`);
}
console.log(`total ${total} frames, plan ${plan.totalFrames / 2}`);

const listPath = path.join(partsDir, 'list.txt');
writeFileSync(listPath, parts.map((p) => `file '${p}'`).join('\n') + '\n');
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error',
  '-f', 'concat', '-safe', '0', '-i', listPath,
  '-i', plan.narration,
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ac', '1', '-ar', '24000',
  '-shortest', '-movflags', '+faststart', output], { stdio: 'inherit' });
console.log(`[concat] done -> ${output}`);
console.log('render-resume complete');
