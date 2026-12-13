/**
 * draw-drip — the water drip wheel over the cooling rail's head: a spoked brass wheel whose angle
 * advances one notch per cooling step, its trough and falling drop washed blue-grey while the
 * schedule runs, plus the stop/run latch beside it. Pure module — no DOM, no Path2D; the scene
 * owns ink.build() and the frame.
 */
import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";

export interface DripWheelRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly wheelAngle: number;
  readonly dropVisible: boolean;
}

/** Computes wheel rotation angle for strike count k (12 notches per revolution). */
export function dripWheelAngle(strikes: number): number {
  return (strikes * Math.PI) / 6;
}

/** Builds B.Ink + subtle blue-grey Wash for the water wheel, spout, falling drop (when running),
 *  and stop/run latch at centre [cx, cy, r]. */
export function buildDripWheel(
  drip: readonly [number, number, number], // [1500, 300, 68]
  strikes: number,
  running: boolean,
): DripWheelRender {
  const wheelAngle = dripWheelAngle(strikes);
  const dropVisible = running;
  const [cx, cy, r] = drip;

  const ink = new B.Ink();
  const wash = new Wash();

  // The brass rim and its hub, the six spokes turned to the current notch angle.
  const rim: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const a = wheelAngle + (i / 48) * Math.PI * 2;
    rim.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  B.outline(ink, rim, { w: 2.0 });
  const inner: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const a = wheelAngle + (i / 48) * Math.PI * 2;
    inner.push([cx + (r - 7) * Math.cos(a), cy + (r - 7) * Math.sin(a)]);
  }
  B.stroke(ink, inner, 1.1);
  for (let s = 0; s < 6; s++) {
    const a = wheelAngle + (s / 6) * Math.PI * 2;
    B.stroke(ink, [[cx, cy], [cx + (r - 7) * Math.cos(a), cy + (r - 7) * Math.sin(a)]], 1.4);
  }
  ink.dot(cx, cy, 3.4);

  // The feed trough above the wheel and its spout down to the water's edge.
  const trough: [number, number][] = [[cx - r - 26, cy - r - 30], [cx + r + 10, cy - r - 30], [cx + r + 10, cy - r - 12], [cx - r - 26, cy - r - 12]];
  B.outline(ink, trough, { w: 1.6 });
  B.stroke(ink, [[cx + 4, cy - r - 12], [cx + 4, cy - r + 2]], 1.8);
  wash.add({ polys: [trough], color: PIGMENT.blueGrey, alpha: 0.24, origin: [cx, cy - r - 21], t0: 0, dur: 1.0, spill: 3, seed: 6 });

  // The falling drop between spout and wheel — visible only while the schedule runs.
  if (dropVisible) {
    const drop: [number, number][] = [[cx + 4, cy - r + 8], [cx + 9, cy - r + 20], [cx + 4, cy - r + 26], [cx - 1, cy - r + 20]];
    B.outline(ink, drop, { w: 1.3 });
    wash.add({ polys: [drop], color: PIGMENT.blueGrey, alpha: 0.24, origin: [cx + 4, cy - r + 17], t0: 0, dur: 1.0, spill: 2.5, seed: 8 });
  }

  // The stop/run latch beside the wheel: two small posts, the active side hachured darker.
  const latchX = cx + r + 22;
  for (const [id, dy] of [["stopped", -18], ["running", 18]] as const) {
    const post: [number, number][] = [[latchX, cy + dy - 9], [latchX + 16, cy + dy - 9], [latchX + 16, cy + dy + 9], [latchX, cy + dy + 9]];
    const active = (id === "running") === running;
    if (active) B.hatch(ink, [post], { angle: 0.45, spacing: 3, tone: () => 0.85, wMax: 1.5, seed: 9 });
    B.outline(ink, post, { w: 1.4 });
  }

  return { ink, wash, wheelAngle, dropVisible };
}