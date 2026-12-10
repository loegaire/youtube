#!/usr/bin/env node
// Headless render: drive the Motion Canvas editor player in headless Chrome,
// pipe PNGs into ffmpeg, mux narration.wav. Adapted from sha/scripts/render-from-dev.mjs.
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { once } from 'node:events';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name, fallback) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const url = arg('--url', 'http://localhost:5173/');
const output = path.resolve(root, arg('--output', 'output/project.mp4'));
const fps = Number(arg('--fps', '30'));
const audio = path.resolve(root, arg('--audio', 'narration.wav'));
mkdirSync(path.dirname(output), { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => {
  const element = document.querySelector('motion-canvas-player');
  const player = element?.player;
  const canvas = [...(element?.shadowRoot?.querySelectorAll('canvas') ?? [])]
    .find((item) => item.width === 1920 && item.height === 1080);
  return player?.duration?.current > 0 && player?.playback?.fps > 0 && canvas;
}, null, { timeout: 120000 });

const info = await page.evaluate(() => {
  const element = document.querySelector('motion-canvas-player');
  return {
    durationFrames: element.player.duration.current,
    playerFps: element.player.playback.fps,
  };
});
console.log(`player: ${info.durationFrames} frames @ ${info.playerFps} fps`);
const totalFrames = Math.ceil((info.durationFrames / info.playerFps) * fps);
const ffmpeg = spawn('ffmpeg', [
  '-y', '-hide_banner', '-loglevel', 'warning', '-stats',
  '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(fps), '-i', 'pipe:0',
  '-i', audio,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
  output,
], { stdio: ['pipe', 'inherit', 'inherit'] });

for (let i = 0; i < totalFrames; i++) {
  const sourceFrame = Math.min(info.durationFrames - 1, Math.round(i * info.playerFps / fps));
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
  if (i === 0 || (i + 1) % (fps * 10) === 0 || i + 1 === totalFrames) {
    console.log(`Rendered ${i + 1}/${totalFrames}`);
  }
}
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, 'close');
await browser.close();
if (code !== 0) process.exit(code);
console.log(output);
