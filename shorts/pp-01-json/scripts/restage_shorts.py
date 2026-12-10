#!/usr/bin/env python3
"""Emit purpose-authored vertical (1080x1920) Shorts for the prototype-pollution
video: beat-card scenes with phone-first type, driven by the master's own
narration cut to each scene span."""
import json
import pathlib
import subprocess
from dataclasses import dataclass

SKILL = pathlib.Path("/home/thinh/.hermes/skills/youtube-video-pipeline/scripts/scaffold_short.py")
MASTER = pathlib.Path("/home/thinh/proj/youtube/prototype-pollution")
SHORTS = pathlib.Path("/home/thinh/proj/youtube/shorts")

TEMPLATE = '''// Short re-stage (1080x1920, template v2): authored FOR vertical from this
// project's own narration, not cropped from the 1920 master scene.
import {{ Node, Rect, Txt, makeScene2D }} from "@motion-canvas/2d";
import {{
  all,
  createRef,
  createSignal,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
}} from "@motion-canvas/core";
import {{ C, CaptionRail, MONO, ShotRunner }} from "../components";

const D: Record<string, number> = {{ "0": {span} }};

const CAPS: Record<string, string> = {{
  "0": {caps},
}};

type Beat = {{ head: string; detail: string; color: string; share: number }};

const BEATS: Beat[] = [
{beats}
];

export default makeScene2D(function* (view) {{
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(210).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(860).textWrap(true).fontSize(32).lineHeight(40);
  cap.y(760);
  cap.set = (text: string) => {{
    const n = text.trim().length;
    railTxt.fontSize(n > 84 ? 30 : 34);
    railTxt.lineHeight(n > 84 ? 38 : 42);
    railTxt.text(text.replace(/\\s+/g, " ").trim());
  }};

  const head = createRef<Txt>();
  const detail = createRef<Txt>();
  const rule = createRef<Rect>();
  const index = createRef<Txt>();
  const card = createRef<Node>();

  view.add(
    <>
      <Rect width={{1080}} height={{1920}} fill={{C.canvas}} />
      <Node y={{-820}}>
        <Txt text={header} fill={{C.mintSoft}} fontFamily={{MONO}} fontSize={{34}} letterSpacing={{5}} />
      </Node>
      <Node ref={{card}} y={{-200}} opacity={{0}}>
        <Txt
          ref={{head}}
          y={{-90}}
          width={{900}}
          fill={{C.ink}}
          fontFamily={{MONO}}
          fontSize={{62}}
          lineHeight={{74}}
          fontWeight={{800}}
          textAlign="center"
        />
        <Rect ref={{rule}} y={{96}} width={{260}} height={{8}} fill={{C.mint}} />
        <Txt
          ref={{detail}}
          y={{186}}
          width={{880}}
          fill={{C.muted}}
          fontFamily={{MONO}}
          fontSize={{34}}
          lineHeight={{44}}
          textAlign="center"
        />
      </Node>
      <Node y={{-560}}>
        <Txt ref={{index}} text="" fill={{C.dim}} fontFamily={{MONO}} fontSize={{28}} letterSpacing={{4}} />
      </Node>
      {{cap}}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {{
      const budget = D["0"] - 1.0;
      const T = () => clock() - 0.3;
      const marks: number[] = [];
      let acc = 0;
      for (const b of BEATS) {{
        marks.push(acc * budget);
        acc += b.share;
      }}

      for (let i = 0; i < BEATS.length; i++) {{
        yield* waitFor(Math.max(0, marks[i] - T()));
        const beat = BEATS[i];
        head().text(beat.head);
        head().fill(beat.color);
        detail().text(beat.detail);
        rule().fill(beat.color);
        index().text(`${{String(i + 1).padStart(2, "0")}} / 0${{BEATS.length}}`);
        yield* card().opacity(1, 0.26, easeOutCubic);
        const next = i + 1 < marks.length ? marks[i + 1] : budget;
        yield* waitFor(Math.max(0.12, next - 0.14 - T()));
        if (i + 1 < BEATS.length) yield* card().opacity(0, 0.2, easeOutCubic);
      }}

      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    }})(),
    card(),
  );
}});
'''

@dataclass
class Spec:
    scene: str
    header: str
    caps: list[str]
    beats: list[tuple[str, str, str, float]]


SPECS: dict[str, Spec] = {
    "pp-01-json": Spec(
        scene="01-part1",
        header="INSECURE JSON UPDATE",
        caps=[
            "Here is an ordinary account settings form that saves your delivery address. Intercept the JSON update, tack on one extra nested key named __proto__ containing isAdmin true, and send it. Refresh the page, and the administrator panel unlocks immediately, even though your database record never changed. You did not edit your user row. You rewrote JavaScript's shared defaults. That bug is prototype pollution.",
            "Prototype pollution became a headline vulnerability class in May two thousand eighteen, when Olivier Arteau's NorthSec paper demonstrated runtime prototype attacks across Node.js packages, uncovering Lodash flaws CVE-2018-3721 and CVE-2019-10744. In two thousand nineteen, CVE-2019-7609, found by Michal Bentkowski in Elastic Kibana's Timelion visualizer before versions 5.6.15 and 6.6.0, turned one prototype-pollution request into remote code execution across enterprise analytics clusters.",
        ],
        beats=[
            ("AN ORDINARY\nSETTINGS FORM", "saves your delivery address", "C.ink", 0.12),
            ("TACK ON\n__proto__", '{ "isAdmin": true }', "C.coral", 0.13),
            ("THE ADMIN PANEL\nOPENS", "your database row never changed", "C.coral", 0.13),
            ("YOU REWROTE\nSHARED DEFAULTS", "not your user row", "C.ink", 0.12),
            ("2018 · ARTEAU\nNORTHSEC", "runtime prototype attacks, Node packages", "C.amber", 0.16),
            ("LODASH\nCVE-2019-10744", "defaultsDeep merged attacker keys", "C.amber", 0.16),
            ("2019 · KIBANA\nCVE-2019-7609", "one request  →  code execution", "C.coral", 0.18),
        ],
    ),
    "pp-02-lab": Spec(
        scene="03-lab",
        header="THE CLIENT LAB",
        caps=[
            "Let's run PortSwigger's Client-side prototype pollution via browser APIs lab. Step one: test the query string by appending question-mark __proto__[foo]=bar, then check Object.prototype.foo in DevTools Console. It returns bar, confirming a pollution source. Step two: read the page scripts for gadgets. A script defines config and tries to lock transport_url using Object.defineProperty with configurable false and writable false, then appends a script tag if transport_url is set. Here is the trap: Object.defineProperty takes a descriptor object as its third argument. Because the developer omitted an explicit value key on that descriptor, the browser looks up value along The Lookup Chain on Object.prototype.",
            "Notice the critical operational difference when you move to PortSwigger's five server-side labs. In a browser, prototype pollution lives inside one visitor's tab and vanishes the moment the page reloads. In Node.js, one long-lived server process handles thousands of users inside the same JavaScript heap. Pollute Object.prototype once, and that injected property stays live in memory for every user and every route until the process restarts.",
        ],
        beats=[
            ("TEST THE QUERY\nSTRING", "?__proto__[foo]=bar", "C.amber", 0.13),
            ("CONSOLE SAYS\nbar", "Object.prototype.foo  ->  bar", "C.mint", 0.13),
            ("THE GADGET LOCKS\ntransport_url", "defineProperty, writable false", "C.ink", 0.13),
            ("NO explicit\nvalue KEY", "so the browser reads it off the chain", "C.coral", 0.15),
            ("LOAD value=\ndata:,alert(1)//", "the script tag fires  ·  lab solved", "C.coral", 0.15),
            ("BROWSER: ONE TAB\nDIES ON RELOAD", "blast radius: that visitor", "C.mint", 0.15),
            ("NODE: ONE HEAP\nTHOUSANDS OF USERS", "live until the process restarts", "C.coral", 0.16),
        ],
    ),
    "pp-03-detect": Spec(
        scene="04-detect",
        header="SAFE DETECTION",
        caps=[
            "Safe detection avoids crashing anything. On the client, inject a unique canary like ppCanary via query and hash strings, then test an empty object in Console: in returns true while Object.hasOwn returns false, proving inheritance, a check automated by Burp's DOM Invader. On the server, polluted keys rarely reflect directly. Use PortSwigger's three non-destructive Express probes: set json spaces to ten and check the raw response for wide indentation, set status to 555 in the four hundred to five hundred ninety-nine range and send malformed JSON to see status 555 return, or test a UTF-7 charset override.",
            "Before filing a report, run four verification checks. One, probe strictly with unique canary names or reversible framework settings, never touching built-ins like toString. Two, test both __proto__ and constructor.prototype across URL strings, hashes, and JSON bodies. Three, confirm true inheritance with Object.hasOwn on the client or a paired toggle on the server. Four, restore any changed server setting like json spaces right away, and identify a concrete gadget before claiming critical impact.",
        ],
        beats=[
            ("INJECT A CANARY", "?__proto__[ppCanary]=1   ·   #__proto__[ppCanary]=1", "C.amber", 0.14),
            ("in  ->  true\nhasOwn  ->  false", "inheritance proven, nothing crashed", "C.mint", 0.14),
            ("DOM INVADER\nAUTOMATES IT", "Burp walks the same check", "C.mint", 0.12),
            ("SERVER PROBES\njson spaces = 10", "wide indentation in the raw response", "C.amber", 0.16),
            ("status = 555", "malformed JSON, 555 comes back", "C.amber", 0.12),
            ("FOUR REPORT\nCHECKS", "canaries · both keys · inheritance · revert", "C.ink", 0.18),
            ("NO GADGET\nNO CRITICAL", "pollution alone is not the impact", "C.coral", 0.14),
        ],
    ),
    "pp-04-fix": Spec(
        scene="05-fix",
        header="THE FIX",
        caps=[
            "Fixing prototype pollution hardens both data structures and merge boundaries. First, build key-value dictionaries with Object.create(null) or use a Map. Object.create(null) has no prototype link at all, severing The Lookup Chain before Object.prototype. Second, harden merges: check own keys with Object.hasOwn, block __proto__, constructor, and prototype at every depth, and keep libraries like Lodash patched. Third, validate inputs against strict JSON schemas with additionalProperties false, and always set explicit value fields in Object.defineProperty.",
            "Second check. A developer guards a recursive merge with if key equals __proto__ continue, while still merging untrusted JSON into a standard object without schema checks or frozen prototypes. Is the merge safe now? The answer is option two. Blocking __proto__ closes only one door. Input carrying constructor and prototype walks target.constructor.prototype right onto Object.prototype.",
        ],
        beats=[
            ("NO PROTOTYPE\nTO WALK", "Object.create(null)  ·  new Map()", "C.mint", 0.15),
            ("HARDEN THE MERGE", "hasOwn + blocked keys at every depth", "C.amber", 0.15),
            ("VALIDATE THE SHAPE", "additionalProperties: false", "C.ink", 0.14),
            ("SET EXPLICIT\nvalue: FIELDS", "never let defineProperty read the chain", "C.ink", 0.14),
            ("FREEZE THE\nMASTER BOOK", "Object.freeze(Object.prototype)", "C.mint", 0.14),
            ("BLOCKING ONE KEY\nIS NOT ENOUGH", "constructor.prototype walks the same path", "C.coral", 0.28),
        ],
    ),
    "pp-05-recap": Spec(
        scene="06-recap",
        header="RECAP · ONE MODEL",
        caps=[
            "Keep The Lookup Chain in mind and client and server prototype pollution unite into one model. Unsafe merges carry __proto__ or constructor.prototype into JavaScript's shared recipe book, where gadgets feed inherited keys into browser or Node sinks. Use Object.create(null) or Map, enforce schemas, guard merges, and freeze Object.prototype.",
        ],
        beats=[
            ("THE LOOKUP\nCHAIN", "Object  ->  Prototype  ->  Object.prototype  ->  null", "C.mint", 0.22),
            ("ONE BAD KEY\nREACHES IT", "__proto__ or constructor.prototype", "C.coral", 0.2),
            ("GADGETS FEED\nINHERITED KEYS", "into browser and Node sinks", "C.coral", 0.2),
            ("FIX ALL FOUR", "null-proto dicts · schemas · merge guards · freeze", "C.mint", 0.38),
        ],
    ),
}


def build(name: str, sp: Spec) -> None:
    out = SHORTS / name
    if not (out / "src").exists():
        subprocess.run(
            ["python3", str(SKILL), "--master", str(MASTER), "--name", name, "--scene", sp.scene],
            check=True, capture_output=True,
        )
    span = json.loads((out / "src/project.meta").read_text())  # sanity: 1080x1920
    assert span["shared"]["size"] == {"x": 1080, "y": 1920}, f"{name}: bad canvas size"
    scenes = list((out / "src/scenes").glob("*.tsx"))
    assert len(scenes) == 1, f"{name}: expected one scene, got {len(scenes)}"
    dur = float(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
         str(out / "narration-cut.wav")], capture_output=True, text=True).stdout.strip())
    beats = "\n".join(
        f'  {{ head: {json.dumps(h)}, detail: {json.dumps(d)}, color: {c}, share: {w} }},'
        for h, d, c, w in sp.beats
    )
    total = sum(b[3] for b in sp.beats)
    assert abs(total - 1.0) < 1e-6, f"{name}: shares sum {total}"
    scenes[0].write_text(TEMPLATE.format(
        span=round(dur, 3), caps=json.dumps(" ".join(sp.caps)), beats=beats,
        header=json.dumps(sp.header),
    ))
    print(f"{name}: {len(sp['beats'])} beats over {dur:.2f}s")


if __name__ == "__main__":
    for name, sp in SPECS.items():
        build(name, sp)
