// OAuth domain primitive: The OAuth Dance — the video's recurring diagram.
// Client -> [/authorize] -> Provider -> [code / token] -> [/callback] -> userinfo
//
// Refs note (house trap): `ref` only binds in the JSX runtime, so imperative
// `new Rect({ ref })` never binds — every node below is held directly instead.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, easeOutCubic, type ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";

export type Hop = { label: string; sub: string; color: string };

export const HOPS: Hop[] = [
  { label: "Client app", sub: "relying party", color: C.client },
  { label: "/authorize", sub: "redirect_uri + state", color: C.flaw },
  { label: "Provider", sub: "authorization server", color: C.provider },
  { label: "code / token", sub: "delivery", color: C.token },
  { label: "userinfo", sub: "who is this?", color: C.valet },
];

export class OAuthDance extends Node {
  public static readonly PITCH = 372;
  public static readonly BOX_W = 300;
  public static readonly BOX_H = 108;

  public readonly boxes: Rect[] = [];
  public readonly labels: Txt[] = [];
  public readonly subs: Txt[] = [];
  public readonly arrows: Line[] = [];
  public readonly title: Txt;
  public readonly token: Node;
  public readonly flawMark: Node;

  public constructor(props?: NodeProps & { fs?: number }) {
    const { fs = 26, ...rest } = props ?? {};
    super(rest);
    const W = OAuthDance.BOX_W;
    const H = OAuthDance.BOX_H;
    const P = OAuthDance.PITCH;

    for (let i = 0; i < HOPS.length; i++) {
      const hop = HOPS[i];
      const x = (i - 2) * P;
      const box = new Rect({ x, width: W, height: H, fill: C.canvas, stroke: hop.color, lineWidth: 2.5 });
      const label = new Txt({ text: hop.label, fill: hop.color, fontFamily: MONO, fontSize: fs, fontWeight: 700, y: -14 });
      const sub = new Txt({ text: hop.sub, fill: C.muted, fontFamily: MONO, fontSize: 15, y: 24 });
      box.add(label);
      box.add(sub);
      this.add(box);
      this.boxes.push(box);
      this.labels.push(label);
      this.subs.push(sub);

      if (i < HOPS.length - 1) {
        const arrow = new Line({
          points: [[x + W / 2 + 8, 0], [x + P - W / 2 - 8, 0]],
          stroke: C.rule,
          lineWidth: 3,
          endArrow: true,
          arrowSize: 14,
          end: 0,
        });
        this.add(arrow);
        this.arrows.push(arrow);
      }
    }

    // the token that rides the dance (code -> token -> userinfo)
    this.token = new Node({ y: 96, opacity: 0 });
    this.token.add(
      <Rect width={150} height={38} fill={C.canvas} stroke={C.token} lineWidth={2.5}>
        <Txt text="code" fill={C.token} fontFamily={MONO} fontSize={17} />
      </Rect>,
    );
    this.add(this.token);

    // the flaw marker dropped on whichever hop is broken
    this.flawMark = new Node({ y: 0, opacity: 0 });
    this.flawMark.add(new Line({ points: [[-52, -52], [52, 52]], stroke: C.flaw, lineWidth: 6 }));
    this.flawMark.add(new Line({ points: [[52, -52], [-52, 52]], stroke: C.flaw, lineWidth: 6 }));
    this.add(this.flawMark);

    this.title = new Txt({
      text: "THE OAUTH DANCE",
      fill: C.muted,
      fontFamily: MONO,
      fontSize: 18,
      letterSpacing: 4,
      y: -104,
    });
    this.add(this.title);
  }

  public boxX(i: number): number {
    return (i - 2) * OAuthDance.PITCH;
  }

  public dimAll(opacity = 0.42) {
    this.boxes.forEach((b) => b.opacity(opacity));
  }

  public *build(d = 0.3): ThreadGenerator {
    for (const a of this.arrows) a.end(0);
    for (const b of this.boxes) {
      b.opacity(0);
      b.position.y(16);
    }
    for (let i = 0; i < this.boxes.length; i++) {
      yield* all(this.boxes[i].opacity(1, d, easeOutCubic), this.boxes[i].position.y(0, d, easeOutCubic));
      if (i < this.arrows.length) yield* this.arrows[i].end(1, d * 0.7);
    }
  }

  public *highlight(i: number, color: string, d = 0.35): ThreadGenerator {
    const box = this.boxes[i];
    yield* all(box.stroke(color, d), box.lineWidth(4, d), box.fill(C.panel, d));
  }

  public *highlightMany(ids: number[], color: string, d = 0.3): ThreadGenerator {
    yield* all(
      ...ids.flatMap((i) => [
        this.boxes[i].stroke(color, d),
        this.boxes[i].lineWidth(4, d),
        this.boxes[i].fill(C.panel, d),
      ]),
    );
  }

  public clearHighlights() {
    this.boxes.forEach((b, i) => {
      b.stroke(HOPS[i].color, 0);
      b.lineWidth(2.5, 0);
      b.fill(C.canvas, 0);
    });
  }

  /** Ride the token chip from hop `from` to hop `to`. */
  public *ride(from: number, to: number, d = 0.7): ThreadGenerator {
    this.token.position.x(this.boxX(from));
    yield* this.token.opacity(1, 0.25, easeOutCubic);
    yield* this.token.position.x(this.boxX(to), d, easeOutCubic);
  }

  /** Drop the coral X on a hop — the broken handoff. */
  public *flaw(i: number, d = 0.45): ThreadGenerator {
    this.flawMark.position([this.boxX(i), 0]);
    yield* this.flawMark.opacity(1, d, easeOutCubic);
  }

  public *pulse(i: number, d = 0.4): ThreadGenerator {
    yield* this.boxes[i].scale(1.06, d * 0.4, easeOutCubic);
    yield* this.boxes[i].scale(1, d * 0.6, easeOutCubic);
  }
}
