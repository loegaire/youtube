#!/usr/bin/env node
// Frame/text audit against the live preview player.
//
// For every job (cue samples + beat samples) it seeks the player, dumps the
// STAGE subtree's text (window.__stageDump — caption rail is outside Stage, so
// this is exactly the stage area the coverage gate OCRs) and optionally saves a
// PNG of the canvas for visual review.
//
// Usage: node tools/qa_frames.mjs [--url http://127.0.0.1:9032/] [--jobs out/qa-jobs.json]
import { chromium } from "/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs";
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : dflt;
};
const url = arg("--url", "http://127.0.0.1:9032/");
const jobsPath = arg("--jobs", "out/qa-jobs.json");
const outDir = arg("--out", "out/frames");
mkdirSync(outDir, { recursive: true });
const jobs = JSON.parse(readFileSync(jobsPath, "utf8"));

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  chromiumSandbox: false,
  args: ["--disable-dev-shm-usage", "--force-device-scale-factor=1"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message.slice(0, 300)));
  await page.goto(url, { waitUntil: "load", timeout: 120000 });
  let info = null;
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    info = await page.evaluate(() => {
      const el = document.querySelector("motion-canvas-player");
      const p = el?.player;
      return p ? { dur: p.duration.current, fps: p.playback.fps, err: !!(p.duration.current === 0) } : null;
    });
    if (info && info.dur > 0) break;
  }
  if (!info || !info.dur) throw new Error("player duration never resolved " + JSON.stringify(errs.slice(0, 3)));
  console.log(`duration ${info.dur} frames @ ${info.fps}fps = ${(info.dur / info.fps).toFixed(2)}s`);

  const results = [];
  let shotN = 0;
  for (const job of jobs) {
    const frame = Math.round(job.t * info.fps);
    const r = await page.evaluate(async (f) => {
      const el = document.querySelector("motion-canvas-player");
      const p = el.player;
      p.requestSeek(f);
      await new Promise((res) => setTimeout(res, 260));
      const dump = typeof window.__stageDump === "function" ? window.__stageDump() : null;
      const missing = typeof window.__stageMissing === "function" ? window.__stageMissing() : null;
      const c = [...el.shadowRoot.querySelectorAll("canvas")].find((x) => x.width === 1920);
      return {
        frame: p.frame.current,
        text: dump,
        missing,
        png: c ? c.toDataURL("image/png") : null,
      };
    }, frame);
    if (!r.text) {
      console.error("no stage dump at", job.id, r.frame);
      continue;
    }
    let file = null;
    if (job.shot && r.png) {
      file = path.join(outDir, `${job.id}.png`);
      writeFileSync(file, Buffer.from(r.png.replace(/^data:image\/png;base64,/, ""), "base64"));
      shotN++;
    }
    results.push({
      id: job.id, kind: job.kind, cue: job.cue, t: job.t, want_frame: frame,
      got_frame: r.frame, text: r.text.join(" \u00b7 "), raw: r.text,
      missing: r.missing ?? [], png: file, cue_text: job.text,
      focus: job.focus ?? null,
    });
  }
  writeFileSync("out/stage-audit.jsonl", results.map((x) => JSON.stringify(x)).join("\n") + "\n");
  console.log(`audited ${results.length} jobs, ${shotN} screenshots -> out/stage-audit.jsonl`);
  const miss = results.flatMap((r) => r.missing);
  if (miss.length) console.log("MISSING REGIONS:", [...new Set(miss)].join(", "));
  if (errs.length) console.log("page errors:", [...new Set(errs)].slice(0, 5).join(" | "));
} finally {
  await browser.close();
}
