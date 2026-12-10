#!/usr/bin/env python3
"""Final-master verification for a rendered explainer video (house pipeline).

Runs the release-gate checks against the finished H.264/AAC master with ffmpeg
+ ffprobe only (stdlib otherwise). Prints a receipt block for VERIFICATION.md
and exits 1 on any hard failure.

Usage:
  python3 verify_master.py output/<slug>.mp4 [--scenes-dir src/scenes]
      [--fps 30] [--no-seams] [--flash-threshold 60]

Checks:
  1. media specs      h264+aac, resolution, fps, sample rate
  2. full decode      ffmpeg -f null; any decoder error fails
  3. sync             master duration vs sum(D) parsed from the scene files
                      (frame-exact retime => ~0.000; > 0.35 s fails)
  4. flash scan       2 fps 64x36 gray luminance; any frame mean over the
                      threshold flags a white flash (dark-theme baseline ~8-25)
  5. silence scan     silencedetect -35 dB / 1.5 s; spans are printed for human
                      judgment (typing shots and no-VO transitions are silent by
                      design; countdowns carry ticks and must NOT appear here)
  6. speech profile   per-second peak of the demuxed audio: speech-active second
                      count in the final two minutes (a silent tail means the
                      render captured a placeholder track even when the duration
                      matches), plus the last second with speech
  7. seams            frame-diff location of each real scene cut vs the computed
                      boundary (drift over 0.7 s warns)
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
    ap.add_argument("--scenes-dir", default="src/scenes")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--no-seams", action="store_true")
    ap.add_argument("--flash-threshold", type=float, default=60.0)
    args = ap.parse_args()
    master = pathlib.Path(args.master)
    if not master.exists():
        print(f"FAIL: master not found: {master}")
        return 1
    failures = []

    # 1. media specs
    probe = sh(["ffprobe", "-v", "error", "-show_entries",
                "format=duration", "-show_entries",
                "stream=codec_name,width,height,r_frame_rate,sample_rate",
                "-of", "json", str(master)])
    info = json.loads(probe.stdout)
    streams = info.get("streams", [])
    v = next((s for s in streams if s.get("codec_name") == "h264"), None)
    a = next((s for s in streams if s.get("codec_name") == "aac"), None)
    duration = float(info["format"]["duration"])
    print(f"media: h264={bool(v)} aac={bool(a)} {v.get('width')}x{v.get('height')} "
          f"@ {v.get('r_frame_rate')} fps, {a.get('sample_rate')} Hz, {duration:.3f} s")
    if not v or not a:
        failures.append("missing h264 video or aac audio stream")
    if (v.get("width"), v.get("height")) != (1920, 1080):
        failures.append(f"resolution {v.get('width')}x{v.get('height')} != 1920x1080")

    # 2. full decode
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(master), "-f", "null", "-"],
                         capture_output=True, text=True)
    if dec.stderr.strip():
        failures.append(f"decode errors: {dec.stderr.strip()[:200]}")
    else:
        print("full decode: clean")

    # 3. sync vs sum(D)
    scenes = pathlib.Path(args.scenes_dir)
    total = 0.0
    bounds = []
    if scenes.is_dir():
        acc = 0.0
        for p in sorted(scenes.glob("*.tsx")):
            m = re.search(r"const D: Record<string, number> = \{([^}]*)\};", p.read_text())
            if not m:
                continue
            ds = [float(x) for _, x in re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1))]
            acc += sum(ds)
            bounds.append((p.name, acc - sum(ds), acc))
        total = acc
    delta = duration - total
    print(f"sync: master {duration:.3f} s vs sum(D) {total:.3f} s -> delta {delta:+.3f} s")
    if scenes.is_dir() and abs(delta) > 0.35:
        failures.append(f"duration delta {delta:+.3f} s vs sum(D) (retime drifted)")

    # 4. flash scan (2 fps, 64x36 gray)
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

    # 5. silence scan
    sil = sh(["ffmpeg", "-hide_banner", "-nostats", "-i", str(master),
              "-af", "silencedetect=noise=-35dB:d=1.5", "-f", "null", "-"])
    spans = re.findall(r"silence_start: ([\d.]+).*?silence_duration: ([\d.]+)",
                       sil.stderr, re.S)
    print("silences >1.5 s @-35 dB:",
          [(round(float(s0), 1), round(float(d), 1)) for s0, d in spans] or "none")

    # 6. speech profile of the demuxed audio
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(master),
                          "-f", "s16le", "-ac", "1", "-ar", "24000", "pipe:1"],
                         capture_output=True).stdout
    pcm = array.array("h")
    pcm.frombytes(raw)
    sr = 24000
    n_sec = len(pcm) // sr
    active = [sec for sec in range(n_sec)
              if max(abs(x) for x in pcm[sec * sr:(sec + 1) * sr]) / 32767 > 0.05]
    last_speech = active[-1] if active else -1
    tail_window = min(120, n_sec)
    tail_active = sum(1 for s in active if s >= n_sec - tail_window)
    silent_tail = n_sec - 1 - last_speech
    print(f"speech profile: {len(active)}/{n_sec} s active; final {tail_window} s: "
          f"{tail_active}/{tail_window} active; last speech at {last_speech} s "
          f"(tail silence {silent_tail:.0f} s)")
    if tail_active < tail_window * 0.5:
        failures.append(f"tail under-narrated: only {tail_active}/{tail_window} s "
                        "speech-active in the final two minutes")
    if silent_tail > 4:
        failures.append(f"silent tail: last speech {silent_tail:.0f} s before end")

    vol = sh(["ffmpeg", "-hide_banner", "-i", str(master), "-af", "volumedetect",
              "-f", "null", "-"])
    mean = re.search(r"mean_volume: ([\-\d.]+) dB", vol.stderr)
    peak = re.search(r"max_volume: ([\-\d.]+) dB", vol.stderr)
    print(f"loudness: {mean and mean.group(1)} dB mean / {peak and peak.group(1)} dB max")
    if peak and float(peak.group(1)) < -10:
        failures.append(f"max_volume {peak.group(1)} dB — audio is not speech-level")

    # 7. seams: locate the real cut near each computed boundary
    if scenes.is_dir() and not args.no_seams and len(bounds) > 1:
        for i in range(1, len(bounds)):
            start = float(bounds[i][1])
            raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start - 0.6),
                                  "-to", str(start + 0.6), "-i", str(master),
                                  "-vf", f"fps=10,scale=96:54", "-f", "rawvideo",
                                  "-pix_fmt", "gray", "pipe:1"], capture_output=True).stdout
            fr2 = 96 * 54
            best = (0.0, start)
            for j in range(1, len(raw) // fr2):
                d = sum(abs(raw[(j - 1) * fr2 + k] - raw[j * fr2 + k])
                        for k in range(fr2)) / fr2
                if d > best[0]:
                    best = (d, start - 0.6 + j / 10.0)
            drift = best[1] - start
            print(f"seam scenes {i}|{i + 1}: cut at {best[1]:.2f} s "
                  f"(plan {start:.2f}, drift {drift:+.2f} s)")
            if abs(drift) > 0.7:
                failures.append(f"scene {i}|{i + 1} cut drift {drift:+.2f} s")

    if failures:
        print("\nRESULT: FAIL")
        for f in failures:
            print("  -", f)
        return 1
    print("\nRESULT: PASS — paste the lines above into VERIFICATION.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
