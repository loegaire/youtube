#!/usr/bin/env python3
"""Apply the <=3-line caption-cue splitter, rebuild, preview, and re-render all 5 shorts.

Renders run under /home/thinh/proj/youtube/.render.lock, one preview server per
short (killed after its render). Logs to _pp/rebuild.log.
"""
import pathlib, re, subprocess, sys, time, urllib.request

SHORTS = pathlib.Path("/home/thinh/proj/youtube/prototype-pollution/shorts")
ITEMS = [
    ("pp-01-admin", 9071),
    ("pp-02-recipe", 9072),
    ("pp-03-jsonparse", 9073),
    ("pp-04-lab", 9074),
    ("pp-05-fix", 9075),
]

CUES = '''/**
 * Split narration into caption cues that never wrap past three rail lines:
 * sentence boundaries first, then the longest word prefix that still fits.
 */
export function captionCues(text: string, maxChars = 102): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const lines = (s: string) => wrapText(s, 36).split("\\n").length;
  const sentences = clean.split(/(?<=[.?!])\\s+/);
  const out: string[] = [];
  for (const s of sentences) {
    const words = s.split(" ");
    let i = 0;
    while (i < words.length) {
      let best = 1;
      for (let j = i + 1; j <= words.length; j++) {
        if (lines(words.slice(i, j).join(" ")) <= 3) best = j - i;
        else break;
      }
      out.push(words.slice(i, i + best).join(" "));
      i += best;
    }
  }
  const merged: string[] = [];
  for (const c of out) {
    const last = merged[merged.length - 1];
    if (last && c.split(" ").length <= 3 && lines(last + " " + c) <= 3) merged[merged.length - 1] = last + " " + c;
    else merged.push(c);
  }
  return merged;
}

'''

log = open(pathlib.Path(__file__).parent / "rebuild.log", "a", buffering=1)


def say(msg):
    log.write(msg + "\n")
    print(msg)


def http_ok(port):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


for slug, port in ITEMS:
    d = SHORTS / slug
    house = d / "src/components/house.tsx"
    s = house.read_text()
    if "never wrap past three rail lines" not in s:
        a = s.index("/**\n * Split a shot's narration")
        b = s.index("/** Burned-in Shorts caption")
        house.write_text(s[:a] + CUES + s[b:])
        say(f"{slug}: cue splitter patched")
    r = subprocess.run(["npm", "run", "build"], cwd=d, capture_output=True, text=True)
    if r.returncode != 0:
        say(f"{slug}: BUILD FAILED {r.stdout[-800:]} {r.stderr[-800:]}")
        sys.exit(1)
    say(f"{slug}: built")
    subprocess.run(["pkill", "-f", f"port {port}"], capture_output=True)
    pv = subprocess.Popen(["npm", "run", "preview:serve"], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(40):
        if http_ok(port):
            break
        time.sleep(0.5)
    else:
        say(f"{slug}: preview did not come up")
        sys.exit(1)
    cmd = (
        "node scripts/render-from-dev.mjs --url http://127.0.0.1:%d/ "
        "--output %s --audio %s > render.log 2>&1"
        % (port, d / "output" / f"{slug}.mp4", d / "narration-cut.wav")
    )
    r = subprocess.run(["flock", "/home/thinh/proj/youtube/.render.lock", "-c", f"cd {d} && {cmd}"], capture_output=True, text=True)
    pv.terminate()
    try:
        pv.wait(timeout=10)
    except Exception:
        pv.kill()
    subprocess.run(["pkill", "-f", f"port {port}"], capture_output=True)
    if r.returncode != 0:
        say(f"{slug}: RENDER FAILED {r.stdout[-500:]}")
        sys.exit(1)
    say(f"{slug}: rendered")
say("ALL DONE")
