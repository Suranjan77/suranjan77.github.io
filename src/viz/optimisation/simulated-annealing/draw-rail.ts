/**
 * draw-rail — the static iron cooling rail: its upper edge is cut in section as the exact
 * energy(x) double well (shallow hollow, ridge, deep hollow), the iron body shaded with
 * hachure so the groove's depth reads directly from the metal's own section. Pure module —
 * the scene owns ink.build() and the frame; nothing here touches the DOM or Path2D.
 */
import { B } from "@/viz/plate/engine/index.js";
import { energy } from "./model";

export interface RailProfilePoint {
  readonly x: number;
  readonly e: number;
  readonly px: number;
  readonly py: number;
}

/** Samples n + 1 points along x in [-3, 3] using exact energy(x) and maps them via toX/toY. */
export function sampleRailProfile(
  samples: number,
  toX: (x: number) => number,
  toY: (e: number) => number,
): RailProfilePoint[] {
  const pts: RailProfilePoint[] = [];
  for (let k = 0; k <= samples; k++) {
    const x = -3.0 + (6.0 * k) / samples;
    const e = energy(x);
    pts.push({ x, e, px: toX(x), py: toY(e) });
  }
  return pts;
}

/** The three guides cut into the metal below the profile: shallow hollow, ridge, deep hollow. */
const TICKS_X = [-1.65, 0, 1.55];

/** Builds the static iron cooling-rail B.Ink: heavy grooved top profile, closed iron section down
 *  to bottomY (780), cross-section hachure, and shallow/ridge/deep tick guides. */
export function buildRailInk(
  toX: (x: number) => number,
  toY: (e: number) => number,
  bottomY = 780,
): { ink: B.Ink; profile: RailProfilePoint[] } {
  const profile = sampleRailProfile(120, toX, toY);
  // The iron section: along the groove's top edge from left to right, down the right end,
  // across the bottom, and back up to the first point (the outline closes it).
  const section: [number, number][] = profile.map((p) => [p.px, p.py]);
  section.push([toX(3), bottomY], [toX(-3), bottomY]);

  const ink = new B.Ink();
  // Cross-section hachure darkening toward the rail's underside, so the metal's own depth
  // reads from the shading; the groove's depth rides on top of it.
  B.hatch(ink, [section], {
    angle: 0.45,
    spacing: 7,
    tone: (_x: number, y: number) => Math.min(1, Math.max(0, (y - 560) / (bottomY - 560))),
    wMax: 1.6,
    seed: 3,
  });
  // The heavy cut line round the whole section — its top edge equals energy(x) exactly at
  // every drawn point.
  B.outline(ink, section, { w: 2.2 });
  // Tick guides below shallow, ridge and deep: short marks pointing down into the metal.
  for (const tx of TICKS_X) {
    const py = toY(energy(tx));
    B.stroke(ink, [[toX(tx), py + 6], [toX(tx), py + 16]], 1.2);
  }
  return { ink, profile };
}