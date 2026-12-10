#!/usr/bin/env python3
"""Per-beat FOCUS-SYNC audit against the LIVE PLAYER (pre-render preflight).

Same verdicts as tools/focus_audit.py, but frames come from the dev player
(requestSeek at 66% through each beat) because the full 252-scene project
cannot be loaded in one tab and the master render is serialized behind a
fleet-wide flock. One probe project per block keeps the tab alive.

  python3 tools/focus_audit_preview.py --blocks 1-17
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_srt  # noqa: E402
from focus_geom import screen_rect  # noqa: E402
import focus_audit as FA  # noqa: E402

CAPTURE = r'''
import { chromium } from '/usr/local/lib/node_modules/n8n/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const [,, root, outDir, planFile] = process.argv;
const plan = JSON.parse(readFileSync(planFile, 'utf8'));
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true,
  chromiumSandbox: false, args: ['--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 200)));
await page.goto('http://127.0.0.1:9037/?q=' + Date.now(), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction((want) => {
  const p = document.querySelector('motion-canvas-player')?.player;
  return p?.duration?.current >= want && p?.playback?.fps > 0;
}, plan.frames, { timeout: 240000 });
const fps = await page.evaluate(() => document.querySelector('motion-canvas-player').player.playback.fps);
console.log('shots', JSON.stringify(plan.shots.slice(0,3)), 'fps', fps, 'frames', plan.frames);
for (const item of plan.shots) {
  const frame = Math.min(plan.frames - 1, Math.round(item.t * fps));
  const res = await page.evaluate(async (f) => {
    const el = document.querySelector('motion-canvas-player');
    el.player.requestSeek(f);
    for (let i = 0; i < 900; i++) {
      if (Math.abs(el.player.frame.current - f) <= 1) break;
      await new Promise((r) => requestAnimationFrame(r));
    }
    const canvas = [...el.shadowRoot.querySelectorAll('canvas')].find((c) => c.width === 1920 && c.height === 1080);
    return { at: el.player.frame.current, data: canvas.toDataURL('image/png') };
  }, frame);
  console.log(item.name, 'want', frame, 'got', res.at);
  writeFileSync(outDir + '/' + item.name + '.png', Buffer.from(res.data.split(',')[1], 'base64'));
}
await browser.close();
console.log('captured ' + plan.shots.length);
'''


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--blocks", default="1-17")
    ap.add_argument("--plan", default=str(ROOT / "stage-plan-csrf.json"))
    ap.add_argument("--manifest", default=str(ROOT / "out/beat-manifest.json"))
    ap.add_argument("--elems", default=str(ROOT / "out/focus-elems.json"))
    ap.add_argument("--words", default=str(ROOT / "out/words.json"))
    ap.add_argument("--captions", default=str(ROOT / "captions.srt"))
    ap.add_argument("--out", default=str(ROOT / "out/focus-audit-preview.json"))
    ap.add_argument("--crops", default=str(ROOT / "out/focus-crops-preview"))
    ap.add_argument("--keep", action="store_true")
    args = ap.parse_args()

    lo, _, hi = args.blocks.partition("-")
    blocks = range(int(lo), int(hi or lo) + 1)

    plan = json.loads(Path(args.plan).read_text())
    man = json.loads(Path(args.manifest).read_text())
    elems = json.loads(Path(args.elems).read_text())
    words = json.loads(Path(args.words).read_text())["words"]
    timeline = FA.word_timeline(parse_srt(Path(args.captions)), words)
    ocr = FA.Ocr()
    crops_dir = Path(args.crops)
    crops_dir.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="focus_prev_"))
    project = ROOT / "src/project.ts"
    full = project.read_text()
    imports = [l for l in full.splitlines() if l.startswith("import s")]
    ids = [l.split()[1] for l in imports]
    firsts, acc = [], 0
    for mb in man["blocks"]:
        firsts.append(acc)
        acc += len(mb["beats"])

    records = []
    for bi in blocks:
        pb = plan["blocks"][bi - 1]
        mb = man["blocks"][bi - 1]
        start, count = firsts[bi - 1], len(mb["beats"])
        project.write_text(
            "// TEMP preview audit project\nimport { makeProject } from \"@motion-canvas/core\";\n"
            + "\n".join(imports[start:start + count])
            + "\n\nexport default makeProject({ scenes: [" + ", ".join(ids[start:start + count])
            + '], audio: "narration-real.wav" });\n')
        subprocess.run(["npm", "run", "build"], cwd=ROOT, capture_output=True)
        shots = []
        for k, b in enumerate(mb["beats"]):
            t = min(b["t1"] - 0.08, b["t0"] + 0.66 * (b["t1"] - b["t0"]))
            shots.append({"name": f"b{bi:02d}_{k:02d}",
                          "t": round(t - mb["beats"][0]["t0"], 3)})
        # local frame count for this block
        frames = sum(max(24, round((b["t1"] - b["t0"]) * 60)) for b in mb["beats"])
        planfile = tmp / "shots.json"
        planfile.write_text(json.dumps({"frames": frames, "shots": shots}))
        script = tmp / "cap.mjs"
        script.write_text(CAPTURE)
        r = subprocess.run(["node", str(script), str(ROOT), str(tmp), str(planfile)],
                           capture_output=True, text=True)
        if r.returncode != 0:
            print(f"block {bi}: capture failed {r.stdout[-300:]} {r.stderr[-300:]}")
        else:
            print(f"block {bi}: {r.stdout.strip().splitlines()[:3]}", flush=True)
        for k, b in enumerate(mb["beats"]):
            png = tmp / f"b{bi:02d}_{k:02d}.png"
            if not png.exists():
                records.append({"block": bi, "beat": k + 1, "verdict": "NO-FOCUS", "basis": "no-frame"})
                continue
            rect = FA.region_rect(elems, pb, b, bi)
            img = Image.open(png).convert("RGB")
            crop_txt = stage_txt = ""
            if rect:
                c = FA.crop(img, rect)
                c.save(crops_dir / f"b{bi:02d}_{k:02d}.png")
                crop_txt = ocr.text(c)
                stage_txt = ocr.text(img.crop((0, 0, img.width, int(img.height * 0.70))))
            spoken = " ".join(w["w"] for w in timeline if b["t0"] <= w["t"] < b["t1"])
            keys = FA.content_tokens(spoken)
            hits, score = FA.overlap(keys, crop_txt)
            label_keys = FA.content_tokens(b["focus"].replace(".", " ") + " " + b["el"])
            lhits, lscore = FA.overlap(keys, " ".join(label_keys))
            rec = {"block": bi, "beat": k + 1, "t0": b["t0"], "t1": b["t1"],
                   "el": b["el"], "focus": b["focus"], "reveal": b["reveal"],
                   "rect": rect, "spoken": spoken, "crop_ocr": crop_txt,
                   "stage_ocr": stage_txt[:400], "hits": hits, "score": round(score, 2),
                   "label_hits": lhits, "label_score": round(lscore, 2)}
            if not crop_txt.strip():
                rec["verdict"] = "MATCH" if lscore >= 0.5 else "NO-FOCUS"
                rec["basis"] = "label" if rec["verdict"] == "MATCH" else "empty"
            elif score >= 0.34:
                rec["verdict"], rec["basis"] = "MATCH", "text"
            elif score >= 0.2:
                rec["verdict"], rec["basis"] = "MATCH", "text-weak"
            elif stage_txt and not FA.overlap(FA.content_tokens(spoken), stage_txt)[0]:
                rec["verdict"], rec["basis"] = "MISMATCH", "spoken-not-staged"
            else:
                rec["verdict"], rec["basis"] = "MISMATCH", "focus-elsewhere"
            records.append(rec)
            print(f"  b{k+1:02d} {rec['verdict']:9s} {rec['basis']:16s} s={rec['score']} "
                  f"{rec['el']}:{rec['focus']} | {crop_txt[:48]!r}", flush=True)
            png.unlink()
        counts = {v: sum(1 for r in records if r["block"] == bi and r["verdict"] == v)
                  for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
        print(f"block {bi:02d} {counts}  {mb['block'][:54]}", flush=True)

    project.write_text(full)
    totals = {v: sum(1 for r in records if r["verdict"] == v) for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
    Path(args.out).write_text(json.dumps({"beats": len(records), "verdicts": totals, "records": records}, indent=1))
    print(f"TOTAL beats={len(records)} {totals} -> {args.out}")


if __name__ == "__main__":
    main()
