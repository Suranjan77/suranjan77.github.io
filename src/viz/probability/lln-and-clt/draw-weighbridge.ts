import { B } from "@/viz/plate/engine/index.js";

export const BRIDGE = {
  x0: 420,
  y0: 620,
  x1: 1180,
  y1: 780,
  pivotX: 800,
  pivotY: 710,
  beamHalf: 330,
  beamT: 14,
  sackOffsetX: -245,
  weightOffsetX: 280,
  chuteFrom: [1160, 610] as const,
  chuteTo: [1430, 520] as const,
} as const;

/** Beam tilt in radians: level at weight = 0.5, negative when lighter, positive when heavier. */
export function beamAngle(weight: number | null): number {
  if (weight === null || !Number.isFinite(weight)) return 0;
  return (weight - 0.5) * 0.24;
}

/** Vertical y of the chalk chute centreline at world x (clears crank top y = 615 by 61.7 px at x = 1330). */
export function chuteYAt(x: number): number {
  const [x0, y0] = BRIDGE.chuteFrom;
  const [x1, y1] = BRIDGE.chuteTo;
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

/** Cut the stone fulcrum, tilted plank beam, counterweight, sack and chalk chute into `ink`. */
export function drawWeighbridge(
  ink: B.Ink,
  opts: { wallOpen: boolean; weight: number | null; scoops: number },
): void {
  const { pivotX, pivotY, beamHalf, beamT, sackOffsetX, weightOffsetX, chuteFrom, chuteTo } = BRIDGE;
  const a = beamAngle(opts.wallOpen ? opts.weight : null);
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const rot = (dx: number, dy: number): [number, number] => [
    pivotX + dx * cos - dy * sin,
    pivotY + dx * sin + dy * cos,
  ];

  // Stone fulcrum pedestal (hatched trapezoid).
  const fulcrum: [number, number][] = [
    [pivotX - 24, pivotY + 6],
    [pivotX + 24, pivotY + 6],
    [pivotX + 54, BRIDGE.y1],
    [pivotX - 54, BRIDGE.y1],
  ];
  B.outline(ink, fulcrum, { w: 1.8 });
  B.hatch(ink, [fulcrum], {
    angle: -0.5,
    spacing: 6,
    tone: () => 0.45,
    thr: 0.1,
    wMax: 0.9,
    wMin: 0.3,
    taper: 2,
    seed: 21,
  });
  B.stroke(ink, [[BRIDGE.x0, BRIDGE.y1], [BRIDGE.x1, BRIDGE.y1]], 1.4, { taper: 3 });

  // Plank balance beam.
  const beam: [number, number][] = [
    rot(-beamHalf, -beamT / 2),
    rot(beamHalf, -beamT / 2),
    rot(beamHalf, beamT / 2),
    rot(-beamHalf, beamT / 2),
  ];
  B.outline(ink, beam, { w: 1.8 });
  B.stroke(ink, [rot(-beamHalf + 12, 0), rot(beamHalf - 12, 0)], 0.8, { taper: 2 });

  // Counterweight suspended beneath the right end of the beam.
  const [wx, wy] = rot(weightOffsetX, beamT / 2);
  B.stroke(ink, [[wx, wy], [wx, wy + 22]], 1.3, { taper: 2 });
  const cw: [number, number][] = [
    [wx - 16, wy + 22],
    [wx + 16, wy + 22],
    [wx + 20, wy + 52],
    [wx - 20, wy + 52],
  ];
  B.outline(ink, cw, { w: 1.5 });
  B.hatch(ink, [cw], {
    angle: 0.6,
    spacing: 5,
    tone: () => 0.55,
    thr: 0.1,
    wMax: 0.85,
    wMin: 0.3,
    taper: 2,
    seed: 22,
  });

  // Sack sitting on the left platform when the chalk wall is open (steps 2–6).
  if (opts.wallOpen) {
    const [sx, sy] = rot(sackOffsetX, -beamT / 2);
    const wHalf = 28 + Math.min(12, Math.log2(Math.max(1, opts.scoops)) * 2.2);
    const h = 58 + Math.min(16, Math.log2(Math.max(1, opts.scoops)) * 3);
    const sack: [number, number][] = [
      [sx - wHalf, sy],
      [sx - wHalf * 0.85, sy - h * 0.65],
      [sx - wHalf * 0.35, sy - h],
      [sx + wHalf * 0.35, sy - h],
      [sx + wHalf * 0.85, sy - h * 0.65],
      [sx + wHalf, sy],
    ];
    B.outline(ink, sack, { w: 1.7 });
    B.hatch(ink, [sack], {
      angle: -0.8,
      spacing: 5.5,
      tone: () => 0.42,
      thr: 0.1,
      wMax: 0.85,
      wMin: 0.3,
      taper: 2,
      seed: 23,
    });
    // Tied sack neck.
    B.stroke(ink, [[sx - wHalf * 0.38, sy - h + 6], [sx + wHalf * 0.38, sy - h + 6]], 1.6, { taper: 2 });
  }

  // Inclined chalk chute conveying weights up to the plaster wall.
  B.stroke(ink, [[chuteFrom[0], chuteFrom[1] - 10], [chuteTo[0], chuteTo[1] - 10]], 1.6, { taper: 3 });
  B.stroke(ink, [[chuteFrom[0], chuteFrom[1] + 10], [chuteTo[0], chuteTo[1] + 10]], 1.6, { taper: 3 });
}
