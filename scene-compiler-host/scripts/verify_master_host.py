#!/usr/bin/env python3
"""Final-master verification for the HTTP Host header build (house pipeline).

Same checks as oauth/scripts/verify_master.py, with two host-specific rules:
  * sum(D) comes from out/beat-manifest.json (the generated scenes carry no D map);
  * every silence >1.5 s @-35 dB must sit on a DOCUMENTED HOLD in out/holds.json
    (the two quiz countdowns are the only silent holds by design).

Usage: python3 scripts/verify_master_host.py output/http-host-header-explained.mp4 \
         [--manifest out/beat-manifest.json] [--holds out/holds.json] \
         [--fps 30] [--no-seams] [--flash-threshold 60]
"""
import argparse
import array
import json
import pathlib
import re
import subprocess
import sys


def sh(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("master")
    ap.add_argument("--manifest", default="out/beat-manifest.json")
    ap.add_argument("--holds", default="out/holds.json")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--no-seams", action="store_true")
    ap.add_argument("--flash-threshold", type=float, default=60.0)
    args = ap.parse_args()

    master = pathlib.Path(args.master)
    if not master.exists():
        print(f"FAIL: master not found: {master}")
        return 1
    failures = []

    man = json.loads(pathlib.Path(args.manifest).read_text())
    beats = [b for blk in man["blocks"] for b in blk["beats"]]
    bounds, acc = [], 0.0
    for blk in man["blocks"]:
        for b in blk["beats"]:
            acc += b["t1"] - b["t0"]
            bounds.append(acc)
    total = sum(b["t1"] - b["t0"] for b in beats)
    holds = {int(k): (float(v[0]), float(v[1])) for k, v in
             json.loads(pathlib.Path(args.holds).read_text()).items()} if pathlib.Path(args.holds).exists() else {}

    # 1. media specs
    probe = sh(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-show_entries", "stream=codec_name,width,height,r_frame_rate,sample_rate",
                "-of", "json", str(master)])
    info = json.loads(probe.stdout)
    streams = info.get("streams", [])
    v = next((s for s in streams if s.get("codec_name") == "h264"), None)
    a = next((s for s in streams if s.get("codec_name") == "aac"), None)
    duration = float(info["format"]["duration"])
    print(f"media: h264={bool(v)} aac={bool(a)} {v.get('width') if v else '?'}x{v.get('height') if v else '?'} "
          f"@ {v.get('r_frame_rate') if v else '?'} fps, {a.get('sample_rate') if a else '?'} Hz, {duration:.3f} s")
    if not v or not a:
        failures.append("missing h264 video or aac audio stream")
    if v and (v.get("width"), v.get("height")) != (1920, 1080):
        failures.append(f"resolution {v.get('width')}x{v.get('height')} != 1920x1080")

    # 2. full decode
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(master), "-f", "null", "-"],
                         capture_output=True, text=True)
    if dec.stderr.strip():
        failures.append(f"decode errors: {dec.stderr.strip()[:200]}")
    else:
        print("full decode: clean")

    # 3. sync vs sum(D)
    delta = duration - total
    print(f"sum(D) source: {args.manifest} ({len(beats)} beats)")
    print(f"sync: master {duration:.3f} s vs sum(D) {total:.3f} s -> delta {delta:+.3f} s")
    if abs(delta) > 0.35:
        failures.append(f"duration delta {delta:+.3f} s vs sum(D) (retime drifted)")

    # 4. flash scan
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(master),
                          "-vf", "fps=2,scale=64:36", "-f", "rawvideo",
                          "-pix_fmt", "gray", "pipe:1"], capture_output=True).stdout
    fr = 64 * 36
    flash_frames = []
    for i in range(len(raw) // fr):
        mean = sum(raw[i * fr:(i + 1) * fr]) / fr
        if mean > args.flash_threshold:
            flash_frames.append(round(i / 2, 1))
    print(f"flash scan: {len(raw)//fr} frames @2fps, flags>{args.flash_threshold:g}: "
          f"{flash_frames or 'none'}")
    if flash_frames:
        failures.append(f"white-flash frames at {flash_frames[:8]} s")

    # 5. silence scan — every span must match a documented hold
    sil = sh(["ffmpeg", "-hide_banner", "-nostats", "-i", str(master),
              "-af", "silencedetect=noise=-35dB:d=1.5", "-f", "null", "-"])
    spans = re.findall(r"silence_start: ([\d.]+).*?silence_duration: ([\d.]+)", sil.stderr, re.S)
    spans = [(float(s0), float(d)) for s0, d in spans]
    print("silences >1.5 s @-35 dB:", [(round(s0, 1), round(d, 1)) for s0, d in spans] or "none")
    print("documented holds:", [(round(a, 1), round(b - a, 1)) for a, b in holds.values()] or "none")
    for s0, d in spans:
        ok = any(abs(s0 - h0) <= 0.6 and abs(d - (h1 - h0)) <= 0.9 for h0, h1 in holds.values())
        if not ok:
            failures.append(f"silence at {s0:.1f}s (+{d:.1f}s) is not a documented hold")
    for h0, h1 in holds.values():
        if not any(abs(s0 - h0) <= 0.6 for s0, _ in spans):
            failures.append(f"documented hold {h0:.1f}-{h1:.1f}s produced no silence flag")

    # 6. speech profile
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(master),
                          "-f", "s16le", "-ac", "1", "-ar", "24000", "pipe:1"], capture_output=True).stdout
    pcm = array.array("h")
    pcm.frombytes(raw)
    sr = 24000
    n_sec = len(pcm) // sr
    active = [sec for sec in range(n_sec) if max(abs(x) for x in pcm[sec * sr:(sec + 1) * sr]) / 32767 > 0.05]
    last_speech = active[-1] if active else -1
    tail_window = min(120, n_sec)
    tail_active = sum(1 for s in active if s >= n_sec - tail_window)
    silent_tail = n_sec - 1 - last_speech
    print(f"speech profile: {len(active)}/{n_sec} s active; final {tail_window} s: "
          f"{tail_active}/{tail_window} active; last speech at {last_speech} s "
          f"(tail silence {silent_tail:.0f} s)")
    if tail_active < tail_window * 0.5:
        failures.append(f"tail under-narrated: only {tail_active}/{tail_window} s speech-active")
    if silent_tail > 4:
        failures.append(f"silent tail: last speech {silent_tail:.0f} s before end")

    vol = sh(["ffmpeg", "-hide_banner", "-i", str(master), "-af", "volumedetect", "-f", "null", "-"])
    mean = re.search(r"mean_volume: ([\-\d.]+) dB", vol.stderr)
    peak = re.search(r"max_volume: ([\-\d.]+) dB", vol.stderr)
    print(f"loudness: {mean.group(1) if mean else '?'} dB mean / {peak.group(1) if peak else '?'} dB max")
    if peak and float(peak.group(1)) < -10:
        failures.append(f"max_volume {peak.group(1)} dB — audio is not speech-level")

    # 7. seams
    if not args.no_seams and len(bounds) > 1:
        for i in range(1, len(bounds)):
            start = bounds[i - 1]
            raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start - 0.6),
                                  "-to", str(start + 0.6), "-i", str(master),
                                  "-vf", "fps=10,scale=96:54", "-f", "rawvideo",
                                  "-pix_fmt", "gray", "pipe:1"], capture_output=True).stdout
            fr2 = 96 * 54
            best = (0.0, start)
            for j in range(1, len(raw) // fr2):
                d = sum(abs(raw[(j - 1) * fr2 + k] - raw[j * fr2 + k]) for k in range(fr2)) / fr2
                if d > best[0]:
                    best = (d, start - 0.6 + j / 10.0)
            drift = best[1] - start
            if abs(drift) > 0.7:
                failures.append(f"scene {i}|{i+1} cut drift {drift:+.2f} s")
        print(f"seam scan: {len(bounds)-1} boundaries checked (drift >0.7 s fails)")

    if failures:
        print("\nRESULT: FAIL")
        for f in failures:
            print("  -", f)
        return 1
    print("\nRESULT: PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
