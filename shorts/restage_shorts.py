#!/usr/bin/env python3
"""Emit a purpose-authored vertical (1080x1920) Short scene from a beat list.

Same contract as the hand-built deser-05-recap scene: one shot whose clock equals the
cut audio length, cue captions from the scene's own CAPS text, beats placed on absolute
marks so a slow fade cannot push a later beat ahead of its narration cue.
"""
import json
import pathlib
import sys
from dataclasses import dataclass

TEMPLATE = '''// Short re-stage (1080x1920, template v2): authored FOR vertical from the master
// segment, not cropped from it. Phone-first type: 62 px headlines on the 1080 canvas.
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
  // ---- template v2 caption rail (1080-wide phone frame) ----
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(210).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(860).textWrap(true).fontSize(32).lineHeight(40);
  cap.y(760);
  // width-based wrapping (the shared rail hard-wraps by column count -> 5 lines),
  // one type step down for the longest cue so every cue stays inside 3 lines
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
      // absolute marks: every beat owns a fixed slice of the span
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


def build(short: str, header: str, span: float, caps: list[str], beats: list[tuple[str, str, str, float]]):
    root = pathlib.Path("/home/thinh/proj/youtube/shorts") / short
    scene = next((root / "src/scenes").glob("*.tsx"))
    joined = " ".join(caps)
    beat_src = "\n".join(
        f'  {{ head: {json.dumps(h)}, detail: {json.dumps(d)}, color: {c}, share: {w} }},'
        for h, d, c, w in beats
    )
    total = sum(b[3] for b in beats)
    assert abs(total - 1.0) < 1e-6, f"{short}: shares sum to {total}"
    src = TEMPLATE.format(
        span=span,
        caps=json.dumps(joined),
        beats=beat_src,
        header=json.dumps(header),
    )
    scene.write_text(src)
    print(f"wrote {scene} ({len(beats)} beats, {len(joined)} chars of narration)")


@dataclass
class Spec:
    header: str
    span: float
    caps: list[str]
    beats: list[tuple[str, str, str, float]]


SPECS: dict[str, Spec] = {
    "deser-03-detect": Spec(
        header="DETECTION",
        span=89.6,
        caps=[
            "To spot serialized data in traffic, look beneath URL and Base64 layers for format "
            "prefixes. PHP blobs start with a:2: for arrays, Base64 YToy, or O: for objects, "
            "Base64 Tz. Java streams start with hex ac ed 00 05, or rO0AB in Base64, and H4sIA "
            "when gzipped. Ruby Marshal starts with BAh, and Python pickle with gASV.",
            "Before reporting, run four verification checks. One, peel URL, Base64, and gzip "
            "layers and check whether a signature guards the blob. Two, confirm active "
            "deserialization by pairing a broken byte that triggers an error against a repaired "
            "valid blob. Three, identify exact framework and library versions before testing "
            "gadget chains. Four, prove execution safely with a DNS lookup or time delay, never "
            "destructive actions.",
        ],
        beats=[
            ("LOOK BENEATH\nTHE LAYERS", "URL · Base64 · gzip, then the prefix", "C.ink", 0.16),
            ("PHP", "a:2:  ·  YToy  ·  O:  Tz", "C.amber", 0.18),
            ("JAVA", "ac ed 00 05  ·  rO0AB  ·  H4sIA", "C.coral", 0.18),
            ("RUBY  ·  PYTHON", "BAh  ·  gASV", "C.mint", 0.14),
            ("FOUR CHECKS\nBEFORE REPORTING", "layers · signature · versions · proof", "C.ink", 0.18),
            ("PROVE IT SAFELY", "DNS lookup or time delay, never destruction", "C.mint", 0.16),
        ],
    ),
    "deser-04-fix": Spec(
        header="THE FIX",
        span=96.77,
        caps=[
            "The real fix is simple: never deserialize untrusted input with native object "
            "serializers. Keep session state server-side in Redis or a database behind a random "
            "opaque cookie ID. When structured data crosses a trust boundary, parse data-only "
            "formats like JSON or Protocol Buffers with strict schema checks.",
            "What about HMAC or digital signatures? Treat signing as a mitigation, not a root fix. "
            "It must run strictly before one byte enters the deserializer, and it fails instantly "
            "if signing keys leak or internal services skip verification. On legacy systems, pair "
            "pre-checks with strict class allowlists.",
            "Second check. A developer unpacks a cookie with Java's readObject, and verifies its "
            "HMAC signature on the very next line, throwing a security exception on any mismatch. "
            "Does that stop gadget chains? Take six seconds. The answer is option 2. Gadget chains "
            "fire inside readObject while bytes are still unpacking.",
        ],
        beats=[
            ("NEVER DESERIALIZE\nUNTRUSTED INPUT", "native object serializers are the hole", "C.coral", 0.16),
            ("STATE GOES\nSERVER-SIDE", "Redis or DB + random opaque cookie id", "C.mint", 0.16),
            ("DATA-ONLY FORMATS", "JSON · Protocol Buffers · strict schema", "C.mint", 0.16),
            ("SIGNING IS\nMITIGATION ONLY", "not a root fix", "C.amber", 0.16),
            ("SIGN BEFORE\nYOU PARSE", "strictly before one byte hits the deserializer", "C.amber", 0.16),
            ("ALLOWLISTS\nON LEGACY", "gadget chains fire inside readObject", "C.coral", 0.20),
        ],
    ),
    "deser-02-lab": Spec(
        header="THE PICKLE LAB",
        span=152.5,
        caps=[
            "Let's walk through PortSwigger's Modifying serialized objects lab, the first of ten in "
            "this track. Sign in as wiener with password peter and send GET /my-account to Burp "
            "Repeater. URL-decode and Base64-decode the session cookie to read PHP's text format. "
            "Capital O, colon, four, colon, User marks an object of the four-letter User class "
            "with two fields.",
            "What if admin checks a secret token instead of a boolean flag? PortSwigger's Modifying "
            "serialized data types lab shows why types matter too. Change username to administrator "
            "and update its byte counter from s:6 to s:13. Then replace the string token with "
            "integer i:0. Under PHP's loose double-equals check, PHP 7 coerces non-numeric strings "
            "to zero so zero matches the secret.",
            "Even without login bypasses, normal features become dangerous when they trust "
            "deserialized fields. In PortSwigger's third lab, clicking delete account cleans up the "
            "profile picture by deleting the path stored in avatar_link inside the serialized "
            "cookie. Point that attribute at another file on disk, fix the byte count, trigger "
            "delete account, and the server's own cleanup code deletes your target file.",
            "Quick check. You change wiener to administrator inside this PHP cookie, re-encode it, "
            "and send it back, yet the server rejects your session. What broke? Take six seconds. "
            "The answer is option 2. PHP's serializer reads by byte count, not quotes. Leaving s:6 "
            "reads six letters, admini, hits the seventh letter instead of a quote, and aborts.",
        ],
        beats=[
            ("THE MODIFYING\nSERIALIZED OBJECTS LAB", "sign in as wiener · GET /my-account", "C.ink", 0.14),
            ("PEEL THE COOKIE", "URL-decode, then Base64-decode", "C.mint", 0.14),
            ("PHP TEXT FORMAT", 'O:4:"User":2:{ ... }', "C.amber", 0.14),
            ("TYPES MATTER", "s:6 → s:13   ·   token i:0", "C.coral", 0.14),
            ("LOOSE ==  COERCES", 'PHP 7 reads "abc" as zero', "C.coral", 0.14),
            ("FIELD TRUST\nDELETES FILES", "avatar_link points at your target", "C.coral", 0.15),
            ("WHY YOUR EDIT\nWAS REJECTED", "byte count, not quotes: s:6 reads admini", "C.ink", 0.15),
        ],
    ),
    "deser-01-cookie": Spec(
        header="INSECURE DESERIALIZATION",
        span=155.47,
        caps=[
            "Here is an ordinary customer account page. No admin links, no secret URLs. Open "
            "browser storage, grab the session cookie, and Base64-decode it. Inside sits plain text "
            "reading User, username wiener, admin zero. Flip that single zero to a one, re-encode "
            "the cookie, and refresh. The full administrator panel opens immediately. No password "
            "cracked, no database injected. That bug is insecure deserialization.",
            "This flaw goes far beyond privilege flags, straight to unauthenticated remote code "
            "execution. In January 2015 Chris Frohoff and Gabriel Lawrence showed that standard Java "
            "libraries like Apache Commons Collections could be chained during deserialization to "
            "run server commands, sparking takeovers across WebLogic, WebSphere, JBoss, and Jenkins. "
            "In February 2023, CVE-2023-0669 in Fortra GoAnywhere MFT hit over 130 organizations, "
            "exposing health data for roughly one million patients.",
            "To see why, separate how programs live in memory from how networks move data. In RAM an "
            "object is like assembled furniture: fields, types, and class methods wired across "
            "pointers. You cannot ship live memory pointers inside an HTTP cookie. Serialization "
            "unbolts that object into a flat blob of bytes or text. Deserialization reverses the "
            "trip, rebuilding a live object wired to its class methods and lifecycle hooks.",
            "Developers often serialize user state into cookies so the server does not have to store "
            "sessions itself. PHP's serialize writes readable text, Java's ObjectInputStream and "
            "Ruby's Marshal write compact binary streams, and Python's pickle writes stack "
            "instructions for a tiny virtual machine. Insecure deserialization begins the moment a "
            "server feeds a user-controlled blob back into any of those native deserializers.",
        ],
        beats=[
            ("AN ORDINARY\nACCOUNT PAGE", "no admin links, no secret URLs", "C.ink", 0.11),
            ("PEEL THE COOKIE", "Base64 →  User: wiener, admin: 0", "C.mint", 0.12),
            ("FLIP THE ZERO", "re-encode, refresh", "C.coral", 0.11),
            ("ADMIN PANEL OPENS", "no password cracked, no SQL injected", "C.coral", 0.12),
            ("THAT IS INSECURE\nDESERIALIZATION", "the bug, named", "C.ink", 0.13),
            ("IT REACHES\nREMOTE CODE", "Java gadget chains · 2015", "C.amber", 0.13),
            ("130 ORGS · 1M\nPATIENTS", "GoAnywhere MFT · CVE-2023-0669", "C.coral", 0.13),
            ("NATIVE DESERIALIZERS\nTRUST THE BLOB", "PHP · Java · Ruby · pickle", "C.ink", 0.15),
        ],
    ),
}

if __name__ == "__main__":
    which = sys.argv[1:] or list(SPECS)
    for name in which:
        sp = SPECS[name]
        build(name, sp.header, sp.span, sp.caps, sp.beats)
