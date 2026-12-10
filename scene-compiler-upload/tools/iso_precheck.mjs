#!/usr/bin/env node
// Isolated preview capture for focus precheck.
//
// ROOT CAUSE this tool exists for: the old precheck rewrote src/project.ts (and
// the shared dist/) for EVERY block, so two runs -- or one crash between the
// stub write and the restore -- left the project clobbered, and a fixed port
// that happened to be owned by a stale server captured ANOTHER project's frames
// (blocks 16-18 read csrf). This tool never writes src/project.ts or dist/:
// each block is built in its own /tmp tree (real sources via symlinks) and
// served from an OS-assigned free port. A frame is trusted only when the player
// reports THIS block's duration from the beat manifest.
//
// Usage:
//   node tools/iso_precheck.mjs --block 7
//   node tools/iso_precheck.mjs --full-check   # whole master must be 555.201 s
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { makeTree, buildTree, serve, openPlayer, projectInfo } from './iso_lib.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const EXPECT_TOTAL = 555.201;
const manifest = JSON.parse(readFileSync(path.join(root, 'out/beat-manifest.json'), 'utf8'));

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  chromiumSandbox: false,
  args: ['--disable-dev-shm-usage'],
});

try {
  if (process.argv.includes('--full-check')) {
    const { lines } = projectInfo(root);
    if (lines.length !== 159) throw new Error(`project.ts has ${lines.length} scene imports, expected 159`);
    const T = makeTree(root, 0, lines.length);
    try {
      buildTree(root, T);
      const { server, port } = await serve(root, T);
      try {
        const { info } = await openPlayer(`http://127.0.0.1:${port}/`, browser, EXPECT_TOTAL);
        console.log(`FULL PROJECT OK: scenes=${lines.length} duration=${(info.d / info.fps).toFixed(3)}s (expect ${EXPECT_TOTAL}) fps=${info.fps}`);
      } finally { await server.close(); }
    } finally { rmSync(T, { recursive: true, force: true }); }
  } else {
    const bi = Number(arg('--block', '1'));
    const block = manifest.blocks[bi - 1];
    if (!block) throw new Error(`no block ${bi}`);
    let acc = 0;
    for (let i = 0; i < bi - 1; i++) acc += manifest.blocks[i].beats.length;
    const beats = block.beats;
    const n = beats.length;
    const blockT0 = beats[0].t0;
    const blockDur = beats[n - 1].t1 - blockT0;
    const outDir = path.join(root, 'qa-precheck', `b${String(bi).padStart(2, '0')}`);
    mkdirSync(outDir, { recursive: true });

    const T = makeTree(root, acc, acc + n);
    try {
      const dist = buildTree(root, T);
      const { server, port } = await serve(root, T);
      try {
        const { page, info } = await openPlayer(`http://127.0.0.1:${port}/`, browser, blockDur);
        console.log('player', JSON.stringify({ d: info.d, fps: info.fps, blockDur: +blockDur.toFixed(3) }), 'scenes', n);
        for (let k = 0; k < n; k++) {
          const spanFrames = Math.max(24, Math.round((beats[k].t1 - beats[k].t0) * info.fps));
          const local = Math.round((beats[k].t0 - blockT0) * info.fps) + Math.round(spanFrames * 0.66);
          const target = Math.min(info.d - 2, local);
          const dataUrl = await page.evaluate(async (frame) => {
            const el = document.querySelector('motion-canvas-player');
            el.player.requestSeek(frame);
            for (let a = 0; a < 1200; a++) {
              if (Math.abs(el.player.frame.current - frame) <= 1) break;
              await new Promise((r) => requestAnimationFrame(r));
            }
            const c = [...el.shadowRoot.querySelectorAll('canvas')].find((x) => x.width === 1920 && x.height === 1080);
            return c.toDataURL('image/png');
          }, target);
          writeFileSync(path.join(outDir, `k${String(k).padStart(2, '0')}.png`),
            Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
        }
        console.log('captured', n, '->', outDir, 'dist', statSync(dist).size + 'B');
      } finally { await server.close(); }
    } finally { rmSync(T, { recursive: true, force: true }); }
  }
} finally {
  await browser.close();
}
