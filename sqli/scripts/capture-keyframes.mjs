// Visual QA: capture keyframes from the served player via CDP.
// Uses Node 22 native WebSocket — no chrome-remote-interface dependency.
// Usage: node scripts/capture-keyframes.mjs [seconds-list-json] [outdir]
//   e.g. node scripts/capture-keyframes.mjs '[["00-hook",5],["00-hook",30]]' review/keyframes

import { mkdir, writeFile } from "node:fs/promises";

const port = Number(process.env.AUDIT_PORT ?? 9333);
const expectedUrl = "http://127.0.0.1:5173/";

let plan;
try {
  plan = JSON.parse(process.argv[2] ?? "[[]]");
} catch (error) {
  throw new Error(`audit plan is not valid JSON: ${error}`);
}
const outdir = process.argv[3] ?? "review/keyframes";

const CDP = await connect();
await mkdir(outdir, { recursive: true });

// Wait until the player is actually connected (state=ready) — the project
// bundle compiles lazily, so this can take a few seconds after page load.
await waitForReady();

for (const [name, seconds] of plan) {
  const frames = await seek(seconds);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const rect = await canvasRect();
  const shot = await screenshot(rect);
  const file = `${outdir}/${name}-${String(seconds).padStart(3, "0")}s.png`;
  await writeFile(file, Buffer.from(shot, "base64"));
  if (frames !== Math.round(seconds * 24)) {
    console.warn(
      `WARN ${file}: seek settled at frame ${frames}, wanted ${Math.round(seconds * 24)}`,
    );
  }
  console.log(`${file}  (t=${seconds}s, frame ${frames})`);
}

async function connect() {
  const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) =>
    r.json(),
  );
  const target = list.find(
    (candidate) =>
      candidate.type === "page" && candidate.url.startsWith(expectedUrl),
  );
  if (!target)
    throw new Error(
      `No audit page for ${expectedUrl} — is 'npm run audit:serve' running with remote debugging?`,
    );
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let nextId = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return; // non-JSON CDP traffic — ignore
    }
    if (message.id !== undefined && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  await send("Page.enable");
  await send("Runtime.enable");
  return { send, close: () => ws.close() };
}

async function waitForReady() {
  const result = await CDP.send("Runtime.evaluate", {
    expression: `new Promise((resolve, reject) => {
      const el = document.querySelector('motion-canvas-player');
      if (el?.player) { resolve(el.state); return; }
      const started = Date.now();
      const check = () => {
        if (el?.player) { resolve(el.state); return; }
        if (Date.now() - started > 30000) { reject(new Error('player never became ready')); return; }
        setTimeout(check, 400);
      };
      setTimeout(check, 400);
    })`,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    const detail =
      result.exceptionDetails.exception?.description ??
      result.exceptionDetails.text;
    throw new Error(`player readiness failed: ${detail}`);
  }
  return result.result.value;
}

async function seek(seconds) {
  const frame = Math.round(seconds * 24);
  const result = await CDP.send("Runtime.evaluate", {
    expression: `(() => {
      const player = document.querySelector('motion-canvas-player');
      if (!player?.player) throw new Error('player not ready');
      player.player.requestSeek(${frame});
      return player.player.status?.frame ?? -1;
    })()`,
    returnByValue: true,
    awaitPromise: false,
  });
  if (result.exceptionDetails) {
    const detail =
      result.exceptionDetails.exception?.description ??
      result.exceptionDetails.text;
    throw new Error(`seek(${seconds}s) failed in page: ${detail}`);
  }
  // Poll until the player reports the requested frame (status.frame is the
  // current rendered frame in this Motion Canvas version).
  for (let attempt = 0; attempt < 100; attempt++) {
    const settled = await CDP.send("Runtime.evaluate", {
      expression: `document.querySelector('motion-canvas-player')?.player?.status?.frame ?? -1`,
      returnByValue: true,
    });
    if (settled.result.value === frame) return settled.result.value;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return result.result.value;
}

async function canvasRect() {
  const result = await CDP.send("Runtime.evaluate", {
    expression: `(() => {
      const player = document.querySelector('motion-canvas-player');
      const canvases = player ? [...player.shadowRoot.querySelectorAll('canvas')] : [];
      const canvas = canvases.find(item => item.width === 1920 && item.height === 1080)
        ?? canvases.sort((a, b) => b.width * b.height - a.width * a.height)[0];
      if (!canvas) throw new Error('1080p canvas not found');
      const rect = canvas.getBoundingClientRect();
      return JSON.stringify({x: rect.x, y: rect.y, width: rect.width, height: rect.height});
    })()`,
    returnByValue: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  try {
    return JSON.parse(result.result.value);
  } catch {
    throw new Error("canvas geometry reply was not JSON");
  }
}

async function screenshot(rect) {
  const result = await CDP.send("Page.captureScreenshot", {
    format: "png",
    clip: {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      scale: 1920 / rect.width,
    },
    captureBeyondViewport: false,
  });
  return result.data;
}

CDP.close();
