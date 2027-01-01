#!/usr/bin/env python3
"""Build + render + QA one vertical short.

Usage: python3 _v3/run_short.py <short_name> [--skip-build]

Steps: tsc --noEmit -> npm run build -> start preview server (short's own port)
-> probe-dur (asserts player duration ≈ span*60 ± 6 fr) -> render-from-dev.mjs
-> kill server -> extract frame-0 thumbnail -> qa_short.py.
Logs to <short>/run.log; exits non-zero on any failure.
"""
from __future__ import annotations

import json
import os
import pathlib
import re
import signal
import subprocess
import sys
import time
import urllib.request

SHORTS = pathlib.Path("/home/thinh/proj/youtube/shorts")
ENV = {**os.environ, "PATH": "/home/thinh/.local/bin:" + os.environ.get("PATH", "")}


def log(msg, fh):
    print(msg, flush=True)
    fh.write(msg + "\n")
    fh.flush()


def http_ok(url):
    try:
        with urllib.request.urlopen(url, timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


def main():
    name = sys.argv[1]
    skip_build = "--skip-build" in sys.argv
    d = SHORTS / name
    span = json.loads((d / "span.json").read_text())
    port = int(span["port"])
    dur = float(span["dur"])
    logf = open(d / "run.log", "w")

    if not skip_build:
        r = subprocess.run(["npx", "tsc", "--noEmit"], cwd=d, capture_output=True, text=True, env=ENV)
        if r.returncode != 0:
            log("TYPECHECK FAIL:\n" + (r.stdout + r.stderr)[:3000], logf)
            return 2
        log("typecheck ok", logf)
        r = subprocess.run(["npm", "run", "build"], cwd=d, capture_output=True, text=True, env=ENV)
        if r.returncode != 0:
            log("BUILD FAIL:\n" + (r.stdout + r.stderr)[-3000:], logf)
            return 3
        m = re.search(r"project\.js\s+([\d.]+ kB)", r.stdout)
        log(f"build ok ({m.group(1) if m else '?'})", logf)

    srv = subprocess.Popen(["npm", "run", "preview:serve"], cwd=d, env=ENV,
                           stdout=open(d / "preview.log", "w"), stderr=subprocess.STDOUT,
                           start_new_session=True)
    try:
        url = f"http://127.0.0.1:{port}/"
        for _ in range(60):
            time.sleep(0.5)
            if http_ok(url):
                break
        else:
            log("preview server did not come up", logf)
            return 4
        time.sleep(1.0)
        r = subprocess.run(["node", "scripts/probe-dur.mjs", "--url", url], cwd=d,
                           capture_output=True, text=True, env=ENV, timeout=180)
        line = [l for l in r.stdout.splitlines() if l.strip().startswith("{")]
        if not line:
            log("probe-dur failed:\n" + (r.stdout + r.stderr)[-1500:], logf)
            return 5
        info = json.loads(line[-1])
        exp = round(dur * info["fps"])
        log(f"player: {info['dur']} fr @ {info['fps']} fps (expected ≈ {exp})", logf)
        if abs(info["dur"] - exp) > 8:
            log(f"PROBE MISMATCH: player {info['dur']} vs expected {exp}", logf)
            return 6

        mp4 = d / "output" / f"{name}.mp4"
        mp4.parent.mkdir(exist_ok=True)
        r = subprocess.run(["node", "scripts/render-from-dev.mjs", "--url", url,
                            "--audio", "narration-cut.wav", "--output", f"output/{name}.mp4"],
                           cwd=d, capture_output=True, text=True, env=ENV, timeout=1800)
        if r.returncode != 0:
            log("RENDER FAIL:\n" + (r.stdout + r.stderr)[-2000:], logf)
            return 7
        log("render ok: " + r.stdout.strip().splitlines()[-1], logf)
    finally:
        try:
            os.killpg(os.getpgid(srv.pid), signal.SIGTERM)
        except Exception:
            pass
        try:
            srv.wait(timeout=5)
        except Exception:
            try:
                os.killpg(os.getpgid(srv.pid), signal.SIGKILL)
            except Exception:
                pass

    # thumbnail = frame at 0.5 s
    tt = float(span.get("thumb_t", round(0.14 * dur, 2)))
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{tt:.2f}", "-i", str(d / "output" / f"{name}.mp4"),
                        "-frames:v", "1", str(d / "output" / "thumb.png")], capture_output=True, text=True)
    if r.returncode != 0:
        log("thumbnail extraction failed: " + r.stderr[:300], logf)

    r = subprocess.run(["/usr/bin/python3", str(SHORTS / "_v3/qa_short.py"), str(d)],
                       capture_output=True, text=True)
    log(r.stdout.strip() or r.stderr[-1500:], logf)
    return r.returncode


if __name__ == "__main__":
    sys.exit(main())
