#!/usr/bin/env python3
"""QA a Short: duration vs span, max volume, 1080x1920@30, edge bleed, caption lines."""
import json, pathlib, re, subprocess, sys
from PIL import Image

SPANS = {
    "pp-01-admin": 32.5,
    "pp-02-recipe": 35.53333333333333,
    "pp-03-jsonparse": 31.9,
    "pp-04-lab": 79.36666666666666,
    "pp-05-fix": 55.3,
}
SHORTS = pathlib.Path("/home/thinh/proj/youtube/prototype-pollution/shorts")


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True).stdout + subprocess.run(cmd, capture_output=True, text=True).stderr


def probe(path):
    o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-show_entries",
                        "stream=width,height,codec_name,r_frame_rate", "-of", "json", str(path)],
                       capture_output=True, text=True).stdout
    j = json.loads(o)
    dur = float(j["format"]["duration"])
    st = [s for s in j["streams"] if s.get("width")]
    return dur, st[0]


def volume(path):
    o = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    m = re.search(r"max_volume: (-?[\d.]+) dB", o)
    return float(m.group(1)) if m else None


def caption_lines(im):
    """Count text lines inside the caption panel (bright rows, x 110..1000)."""
    crop = im.convert("L").crop((110, 1600, 1000, 1840))
    w, h = crop.size
    px = crop.load()
    on = [sum(1 for x in range(0, w) if px[x, y] > 150) > 6 for y in range(h)]
    bands = []
    start = None
    for y, v in enumerate(on + [False]):
        if v and start is None:
            start = y
        elif not v and start is not None:
            bands.append((start, y))
            start = None
    # merge bands separated by less than 6px (descenders / dot rows)
    merged = []
    for a, b in bands:
        if merged and a - merged[-1][1] < 6:
            merged[-1] = (merged[-1][0], b)
        else:
            merged.append((a, b))
    return len([1 for a, b in merged if b - a > 18])


def main(slug):
    d = SHORTS / slug
    mp4 = d / "output" / f"{slug}.mp4"
    span = SPANS[slug]
    dur, st = probe(mp4)
    vol = volume(mp4)
    frames = [0.12, 0.38, 0.66, 0.92]
    out = d / "qa-mp4"
    out.mkdir(exist_ok=True)
    res = {"slug": slug, "duration": dur, "span": span, "delta": round(abs(dur - span), 4),
           "max_dB": vol, "w": st["width"], "h": st["height"], "fps": st["r_frame_rate"], "beats": []}
    for f in frames:
        t = round(dur * f, 2)
        p = out / f"b{int(f*100)}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(t), "-i", str(mp4), "-frames:v", "1", str(p)], check=True)
        im = Image.open(p).convert("RGB")
        w, h = im.size
        px = im.load()
        hits = sum(1 for x in list(range(4)) + list(range(w - 4, w)) for y in range(0, h, 4) if sum(px[x, y]) > 170)
        lines = caption_lines(im)
        im.resize((405, 720), Image.LANCZOS).save(out / f"phone-b{int(f*100)}.png")
        res["beats"].append({"t": t, "edge": hits, "caption_lines": lines})
    checks = {
        "duration_ok": res["delta"] <= 0.001,
        "volume_ok": vol is not None and -6 <= vol <= -2,
        "geom_ok": st["width"] == 1080 and st["height"] == 1920 and st["r_frame_rate"] == "30/1",
        "edge_ok": all(b["edge"] == 0 for b in res["beats"]),
        "captions_ok": all(b["caption_lines"] <= 3 for b in res["beats"]),
    }
    res["checks"] = checks
    res["pass"] = all(checks.values())
    (d / "qa.json").write_text(json.dumps(res, indent=2))
    print(json.dumps(res))


if __name__ == "__main__":
    main(sys.argv[1])
