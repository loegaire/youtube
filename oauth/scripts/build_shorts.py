#!/usr/bin/env python3
"""Build the v2 vertical Shorts lane for the OAuth explainer.

TEMPLATE v2 (youtube-video-pipeline/references/shorts.md):
  - 1080x1920, content authored AT FINAL SIZE (S = 1.0): the landscape master's
    full-width bands are re-flowed into vertical cards / row grids, never a
    uniform 0.5625 whole-scene fit (banned).
  - smallest text >= 30 px on the canvas.
  - captions: 42 px, <= 3 lines, 940 panel, bottom edge centre-origin +870.
  - audio cut from the master's narration-real.wav at the shot's span, peak
    normalized to -3 dB; rendered duration must equal the span.

Usage: python3 scripts/build_shorts.py [--only NAME]
Requires: src/scenes/*.tsx D records already re-timed, narration-real.wav built.
"""
import argparse
import json
import pathlib
import re
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHORTS = ROOT.parent / "shorts"
BASE = SHORTS / "oauth-v2-base"

SCENES = [
    ("01-part1", ["0", "1", "2", "3"]),
    ("02-flows", ["0", "1", "2"]),
    ("03-redirect", ["0", "1", "2"]),
    ("04-detect", ["0", "1"]),
    ("05-fix", ["0", "1"]),
    ("06-recap", ["0"]),
]

D_RE = r"const D: Record<string, number> = \{([^\}]*)\};"
CAPS_RE = r"const CAPS: Record<string, string> = \{(.*?)\n\};"


def read_scene(stem: str):
    src = (ROOT / "src/scenes" / f"{stem}.tsx").read_text()
    m = re.search(D_RE, src)
    if not m:
        sys.exit(f"no D record in {stem}")
    ds = {k: float(v) for k, v in re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1))}
    cm = re.search(CAPS_RE, src, re.S)
    caps = {}
    if cm:
        for k, v in re.findall(r'"(\d+)": "((?:[^"\\]|\\.)*)"', cm.group(1)):
            try:
                caps[k] = json.loads(f'"{v}"')
            except json.JSONDecodeError:
                sys.exit(f"bad CAPS literal in {stem} shot {k}")
    return ds, caps


def shot_table():
    """Global shot index -> (stem, local id, start, dur, caps)."""
    table = []
    t = 0.0
    for stem, ids in SCENES:
        ds, caps = read_scene(stem)
        for sid in ids:
            d = ds[sid]
            table.append(
                {"stem": stem, "id": sid, "start": t, "dur": d, "caps": caps.get(sid, "")}
            )
            t += d
    return table


SHELL = """// {comment}
// Shorts TEMPLATE v2 — authored for 1080x1920 at final size (S = 1.0).
import {{ Node, Rect, Txt, makeScene2D }} from "@motion-canvas/2d";
import {{
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
}} from "@motion-canvas/core";
import {{
  C,
  CaptionRail,
  DanceVertical,
  FlowArrow,
  MONO,
  QuizOptV,
  QuizPanelV,
  RingV,
  ShortHeader,
  ShotRunner,
  Stamp,
  VCard,
  pacer,
}} from "../components";

const D: Record<string, number> = {{ "0": {dur} }};
const CAPS: Record<string, string> = {{
  "0": {caps},
}};

export default makeScene2D(function* (view) {{
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const world = createRef<Node>();
{refs}
  view.add(
    <>
      <Rect width={{1080}} height={{1920}} fill={{C.canvas}} />
      <ShortHeader text={{{header}}} />
      <Node ref={{stage}} />
      {{cap}}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  stage().add(
    <Node ref={{world}} opacity={{0}}>
{content}
    </Node>,
  );

  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {{
      const p = pacer(clock, D["0"]);
      // a JSX opacity=0 world renders an empty stage: fade the world itself
      yield* world().opacity(1, 0.4, easeOutCubic);
{body}
      yield* p.end();
    }})(),
    world(),
  );
}});
"""


def vcard(y, h, title, tone, lines, fs=34, title_fs=28, extra=""):
    ls = ", ".join(
        "{{ t: {t}{c} }}".format(
            t=json.dumps(t), c=f", c: C.{c}" if c else ""
        )
        for t, c in lines
    )
    return (
        f'      <VCard y={{{y}}} w={{960}} h={{{h}}} title={json.dumps(title)} '
        f"tone={{C.{tone}}} lines={{[{ls}]}} fs={{{fs}}} titleFs={{{title_fs}}} {extra} />"
    )


SHORTS_SPEC = [
    {
        "name": "oauth2-01-coldopen",
        "shot": 0,
        "header": "IMPLICIT FLOW -> ATO",
        "comment": "Short 1 — cold open: swap the email, keep the token",
        "refs": "",
        "content": "\n".join(
            [
                vcard(-560, 236, "POST /authenticate", "mintSoft",
                      [('{ "email": "wiener@…",', "data"), ('  "token": "<wiener\'s valid token>" }', "data")],
                      fs=30),
                vcard(-250, 170, "CHANGE ONLY THE EMAIL", "flaw",
                      [('"carlos@carlos-montoya.net"', "flaw")], fs=32),
                "      <FlowArrow y={-105} />",
                vcard(96, 210, "RESPONSE", "flaw",
                      [("302  Set-Cookie: session=carlos", "flaw"), ("LAB SOLVED", "safe")], fs=32),
                '      <Stamp y={402} text="NO PASSWORD USED" color={C.flaw} size={36} rotate={-4} />',
            ]
        ),
        "body": """      const k = world().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.24);
      yield* k[1].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.36);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.46);
      yield* k[3].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.8);
      yield* k[4].opacity(1, 0.4, easeOutCubic);""",
    },
    {
        "name": "oauth2-02-valetkey",
        "shot": 2,
        "header": "THE VALET KEY",
        "comment": "Short 2 — the hotel valet key analogy + the dance",
        "refs": "  const dance = createRef<DanceVertical>();",
        "content": "\n".join(
            [
                vcard(-660, 168, "HOTEL VALET KEY", "valet",
                      [("hand over a valet key,", None), ("never your house keys", "mintSoft")],
                      fs=32),
                "      <DanceVertical ref={dance} y={100} />",
            ]
        ),
        "body": """      const k = world().children() as Node[];
      yield* p.at(0.05);
      yield* k[0].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.22);
      yield* dance().build(0.34);
      yield* p.at(0.52);
      dance().highlight(1, C.client);
      yield* p.at(0.6);
      dance().highlight(2, C.provider);
      yield* p.at(0.68);
      dance().highlight(3, C.mint);
      yield* p.at(0.76);
      dance().highlight(4, C.token);
      yield* p.at(0.86);
      dance().highlight(5, C.valet);""",
    },
    {
        "name": "oauth2-03-implicit-vs-pkce",
        "shot": 4,
        "header": "IMPLICIT vs PKCE",
        "comment": "Short 3 — implicit flow versus Authorization Code + PKCE",
        "refs": "",
        "content": "\n".join(
            [
                vcard(-570, 210, "IMPLICIT FLOW (retired)", "flaw",
                      [("GET /auth?response_type=token", None), ("#access_token=… in the URL", "flaw")],
                      fs=30),
                "      <FlowArrow y={-395} />",
                vcard(-215, 260, "CODE + PKCE (now)", "mint",
                      [("code_challenge = S256(verifier)", None),
                       ("callback: a one-time code", None),
                       ("back channel: code + verifier", "mintSoft")], fs=30),
                vcard(150, 160, "COAT-CHECK TICKET", "amber",
                      [("a stolen ticket is useless alone", None)], fs=30),
                '      <Stamp y={430} text="TICKET + PIN" color={C.mint} size={40} rotate={-3} />',
            ]
        ),
        "body": """      const k = world().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.18);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.3);
      yield* k[2].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.62);
      yield* k[3].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.84);
      yield* k[4].opacity(1, 0.4, easeOutCubic);""",
    },
    {
        "name": "oauth2-04-quiz-replay",
        "shot": 6,
        "header": "QUIZ · CROSS-APP REPLAY",
        "comment": "Short 4 — quiz 1: cross-client token replay",
        "refs": "  const ring = createRef<RingV>();\n  const verdict = createRef<Node>();",
        "content": "\n".join(
            [
                '      <QuizPanelV y={-600} n="1" question="A backend sends only the browser\'s access_token, asks the provider\'s /userinfo itself, and logs in that email without checking which client_id minted the token. How can an attacker still hijack an account?" />',
                '      <QuizOptV n="1" y={-250} opacity={0} text="Impossible: the email now comes straight from the provider over TLS" />',
                '      <QuizOptV n="2" y={-110} opacity={0} text="Register an attacker app, get the victim to authorize it, then replay that valid token" />',
                '      <QuizOptV n="3" y={80} opacity={0} text="Forge a random string as the token so /userinfo falls back to admin" />',
                '      <RingV ref={ring} y={400} opacity={0} seconds={6} />',
                '      <Node ref={verdict} y={400} opacity={0}>\n'
                '        <Rect width={620} height={150} fill={C.panel} stroke={C.safe} lineWidth={6}>\n'
                '          <Txt text="OPTION 2" fill={C.safe} fontFamily={MONO} fontSize={62} fontWeight={800} letterSpacing={4} y={-14} />\n'
                '          <Txt text="replay a victim token" fill={C.ink} fontFamily={MONO} fontSize={30} y={40} />\n'
                '        </Rect>\n'
                '      </Node>',
            ]
        ),
        "body": """      const k = world().children() as Node[];
      const opts = [k[1], k[2], k[3]] as QuizOptV[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.18);
      for (const o of opts) {
        yield* o.opacity(1, 0.22, easeOutCubic);
        yield* waitFor(0.08);
      }
      yield* p.at(0.62);
      yield* ring().opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.6687);
      yield* ring().run(6);
      yield* p.at(0.93);
      opts[0].highlight(false);
      opts[2].highlight(false);
      opts[1].highlight(true);
      yield* all(
        ring().opacity(0, 0.2, easeOutCubic),
        verdict().opacity(1, 0.35, easeOutBack),
        verdict().scale(1.06, 0.24, easeOutCubic),
      );
      yield* verdict().scale(1, 0.18, easeOutCubic);""",
    },
    {
        "name": "oauth2-05-locking-down",
        "shot": 12,
        "header": "LOCKING THE DANCE",
        "comment": "Short 5 — the fix: lock every handoff",
        "refs": "",
        "content": "\n".join(
            [
                '      <QuizOptV n="1" y={-480} opacity={0} text="Authorization Code + PKCE (S256); implicit retired" />',
                '      <QuizOptV n="2" y={-320} opacity={0} text="Session-bound state on login AND profile linking" />',
                '      <QuizOptV n="3" y={-160} opacity={0} text="Exact byte-for-byte redirect_uri allowlist" />',
                '      <QuizOptV n="4" y={0} opacity={0} text="Verify iss + aud; key accounts on (iss, sub)" />',
                vcard(300, 200, "IDENTITY", "mint",
                      [("OIDC signed ID token, never OAuth alone", None),
                       ("key accounts on (iss, sub)", "mintSoft")], fs=30, title_fs=28, extra="opacity={0}"),
            ]
        ),
        "body": """      const k = world().children() as Node[];
      yield* p.at(0.05);
      for (let i = 0; i < 4; i++) {
        yield* k[i].opacity(1, 0.26, easeOutCubic);
        yield* waitFor(0.1);
      }
      yield* p.at(0.34);
      (k[0] as QuizOptV).highlight(true);
      yield* p.at(0.46);
      (k[1] as QuizOptV).highlight(true);
      yield* p.at(0.58);
      (k[2] as QuizOptV).highlight(true);
      yield* p.at(0.7);
      (k[3] as QuizOptV).highlight(true);
      yield* p.at(0.84);
      yield* k[4].opacity(1, 0.4, easeOutCubic);""",
    },
    {
        "name": "oauth2-06-forced-linking",
        "shot": 8,
        "header": "FORCED PROFILE LINKING",
        "comment": "Short 6 — forced OAuth profile linking (missing state)",
        "refs": "",
        "content": "\n".join(
            [
                vcard(-560, 210, "ATTACKER PAGE", "flaw",
                      [('<iframe src="…/oauth-linking?', "flaw"), ('   code=attacker_code">', "flaw")], fs=30),
                "      <FlowArrow y={-370} />",
                vcard(-190, 220, "NO state CHECK", "flaw",
                      [("GET /oauth-linking?code=…", None), ("links WHATEVER account sent it", "flaw")], fs=30),
                "      <FlowArrow y={0} />",
                vcard(190, 220, "RESULT", "flaw",
                      [("admin profile now linked to", None), ("the attacker's social account", "flaw")], fs=30),
                '      <Stamp y={440} text="ACCOUNT TAKEOVER" color={C.flaw} size={38} rotate={-3} />',
            ]
        ),
        "body": """      const k = world().children() as Node[];
      yield* p.at(0.05);
      yield* k[0].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.2);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.3);
      yield* k[2].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.44);
      yield* k[3].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.56);
      yield* k[4].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.8);
      yield* k[5].opacity(1, 0.4, easeOutCubic);""",
    },
]


def cut_audio(narration: pathlib.Path, start: float, dur: float, out: pathlib.Path):
    raw = out.parent / "_cut_raw.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-ss", f"{start:.3f}", "-t", f"{dur:.3f}",
            "-i", str(narration), "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", str(raw),
        ],
        check=True,
    )
    probe = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(raw), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    m = re.search(r"max_volume:\s*(-?[\d.]+) dB", probe.stderr)
    if not m:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), str(out)], check=True)
        print("  WARNING: no max_volume in probe, copied unnormalized")
        return
    peak = float(m.group(1))
    gain = -3.0 - peak
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", f"volume={gain:.2f}dB",
         "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", str(out)],
        check=True,
    )
    raw.unlink()
    print(f"  audio {out.name}: {dur:.3f}s, peak {peak:.1f} dB -> -3 dB (gain {gain:+.1f})")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default=None)
    args = ap.parse_args()

    table = shot_table()
    narration = ROOT / "narration-real.wav"
    if not narration.exists():
        sys.exit("narration-real.wav missing — run retime first")

    for spec in SHORTS_SPEC:
        if args.only and spec["name"] != args.only:
            continue
        shot = table[spec["shot"]]
        name = spec["name"]
        out = SHORTS / name
        if out.exists():
            try:
                shutil.rmtree(out)
            except OSError as exc:
                sys.exit(f"cannot clear {out}: {exc}")
        shutil.copytree(BASE, out, symlinks=True, ignore=shutil.ignore_patterns("dist", "output"))
        stem = shot["stem"]
        (out / "src/scenes").mkdir(parents=True, exist_ok=True)
        for p in (out / "src/scenes").glob("*.tsx"):
            p.unlink()
        tsx = SHELL.format(
            comment=spec["comment"],
            dur=round(shot["dur"], 4),
            caps=json.dumps(shot["caps"]),
            header=json.dumps(spec["header"]),
            refs=spec["refs"],
            content=spec["content"],
            body=spec["body"],
        )
        (out / "src/scenes" / f"{stem}.tsx").write_text(tsx)
        (out / "src/project.ts").write_text(
            'import { makeProject } from "@motion-canvas/core";\n'
            f'import scene from "./scenes/{stem}?scene";\n\n'
            "export default makeProject({\n  scenes: [scene],\n"
            '  audio: "/narration-cut.wav",\n});\n'
        )
        (out / "src/project.meta").write_text(
            json.dumps(
                {
                    "version": 0,
                    "shared": {"background": None, "range": [0, None],
                               "size": {"x": 1080, "y": 1920}, "audioOffset": 0},
                    "preview": {"fps": 30, "resolutionScale": 1},
                    "rendering": {"fps": 30, "resolutionScale": 1, "colorSpace": "srgb",
                                  "exporter": {"name": "@motion-canvas/core/image-sequence",
                                               "options": {"fileType": "image/png",
                                                           "quality": 100,
                                                           "groupByScene": False}}},
                },
                indent=2,
            )
        )
        cut_audio(narration, shot["start"], shot["dur"], out / "narration-cut.wav")
        print(f"{name}: scene {stem} shot {shot['id']}  span {shot['start']:.3f}+{shot['dur']:.3f} s")


if __name__ == "__main__":
    main()
