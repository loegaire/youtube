// Shared isolation helpers: a private /tmp tree + build + dev server.
// The real src/project.ts and dist/ are read-only inputs; nothing here writes
// them. See tools/iso_precheck.mjs for why that matters.
import {
  readFileSync, writeFileSync, mkdirSync, cpSync, symlinkSync, readdirSync,
  mkdtempSync, existsSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

export function projectInfo(root) {
  const text = readFileSync(path.join(root, 'src/project.ts'), 'utf8');
  const lines = text.split('\n').filter((l) => l.startsWith('import s'));
  return { text, lines, ids: lines.map((l) => l.match(/import (s\d+)/)[1]) };
}

// Copy-on-write tree: real sources via symlinks, its own project.ts/dist/.vite.
export function makeTree(root, start, end) {
  const { lines, ids } = projectInfo(root);
  const T = mkdtempSync(path.join(os.tmpdir(), 'pc-'));
  mkdirSync(path.join(T, 'src'), { recursive: true });
  mkdirSync(path.join(T, 'preview'), { recursive: true });
  for (const name of readdirSync(path.join(root, 'src'))) {
    if (name === 'project.ts') continue;
    symlinkSync(path.join(root, 'src', name), path.join(T, 'src', name));
  }
  writeFileSync(
    path.join(T, 'src/project.ts'),
    '// ISOLATED preview project (tmp tree) — never the real src/project.ts\n' +
      'import { makeProject } from "@motion-canvas/core";\n' +
      lines.slice(start, end).join('\n') +
      '\n\nexport default makeProject({\n  scenes: [' +
      ids.slice(start, end).join(', ') + '],\n  audio: "narration-paced.wav",\n});\n',
  );
  symlinkSync(path.join(root, 'node_modules'), path.join(T, 'node_modules'));
  symlinkSync(path.join(root, 'narration-paced.wav'), path.join(T, 'narration-paced.wav'));
  cpSync(path.join(root, 'tsconfig.json'), path.join(T, 'tsconfig.json'));
  for (const name of ['index.html', 'main.ts']) {
    cpSync(path.join(root, 'preview', name), path.join(T, 'preview', name));
  }
  writeFileSync(path.join(T, 'preview/project-entry.ts'),
    'import project from "../dist/project.js";\nexport default project;\n');
  writeFileSync(path.join(T, 'vite.config.mjs'), `
import { defineConfig } from "vite";
import ffmpegModule from "@motion-canvas/ffmpeg";
import motionCanvasModule from "@motion-canvas/vite-plugin";
const motionCanvas = typeof motionCanvasModule === "function" ? motionCanvasModule : motionCanvasModule.default;
const ffmpeg = typeof ffmpegModule === "function" ? ffmpegModule : ffmpegModule.default;
export default defineConfig({
  root: ${JSON.stringify(T)},
  cacheDir: ${JSON.stringify(path.join(T, '.vite'))},
  plugins: [motionCanvas(), ffmpeg()],
  build: { target: "es2022", rollupOptions: { output: { entryFileNames: "project.js" } } },
});
`);
  return T;
}

export function buildTree(root, T) {
  const r = spawnSync(path.join(root, 'node_modules/.bin/vite'),
    ['build', '--config', path.join(T, 'vite.config.mjs'), '--logLevel', 'warn'],
    { cwd: T, encoding: 'utf8', timeout: 300000 });
  if (r.status !== 0) throw new Error(`isolated build failed:\n${(r.stderr || r.stdout || '').slice(-1500)}`);
  const dist = path.join(T, 'dist/project.js');
  if (!existsSync(dist)) throw new Error('isolated build produced no dist/project.js');
  return dist;
}

// OS-assigned free port: no fixed-port trap, no stale server to hit.
export async function serve(root, T) {
  const vite = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')).href);
  const server = await vite.createServer({
    configFile: false,
    root: path.join(T, 'preview'),
    publicDir: T,
    cacheDir: path.join(root, '.vite-cache-precheck'),
    logLevel: 'warn',
    server: { port: 0, host: '127.0.0.1', strictPort: false, fs: { allow: [T, root] } },
  });
  await server.listen();
  const port = server.httpServer.address().port;
  return { server, port };
}

export async function openPlayer(url, browser, expectedSeconds) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  let ok = false;
  for (let a = 0; a < 3 && !ok; a++) {
    await page.goto(`${url}?pc=${Date.now()}&a=${a}`, { waitUntil: 'load', timeout: 90000 }).catch(() => {});
    try {
      await page.waitForFunction(() => document.querySelector('motion-canvas-player')?.player?.duration?.current > 0,
        null, { timeout: 60000 });
      ok = true;
    } catch (e) { await page.waitForTimeout(1500); }
  }
  if (!ok) throw new Error('player never reported a duration');
  const info = await page.evaluate(() => {
    const p = document.querySelector('motion-canvas-player').player;
    return { d: p.duration.current, fps: p.playback.fps };
  });
  if (expectedSeconds != null && Math.abs(info.d / info.fps - expectedSeconds) > 2) {
    throw new Error(`wrong project on the private port: duration ${(info.d / info.fps).toFixed(2)}s != ${expectedSeconds.toFixed(3)}s`);
  }
  return { page, info };
}
