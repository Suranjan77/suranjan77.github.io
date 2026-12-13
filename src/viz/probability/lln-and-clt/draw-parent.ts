import { B } from "@/viz/plate/engine/index.js";
import { grainSpecs, parentOf, type GrainId } from "./model";

export const PARENT_BIN = {
  x0: 200,
  y0: 130,
  x1: 1150,
  y1: 400,
  floorY: 376,
  curveTopY: 165,
  padX: 24,
  wheelCx: 1180,
  wheelCy: 300,
  wheelR: 46,
  paddles: 8,
} as const;

/** Sample N + 1 points along the normalised density curve inside the bin. */
export function parentCurvePoints(id: GrainId, samples = 96): [number, number][] {
  const f = grainSpecs[id].f;
  const raw = Array.from({ length: samples + 1 }, (_, i) => Math.max(0, f(i / samples)));
  const peak = Math.max(1e-9, ...raw);
  const xLo = PARENT_BIN.x0 + PARENT_BIN.padX;
  const spanX = PARENT_BIN.x1 - PARENT_BIN.padX - xLo;
  const spanY = PARENT_BIN.floorY - PARENT_BIN.curveTopY;
  return raw.map((v, i) => [xLo + (i / samples) * spanX, PARENT_BIN.floorY - (v / peak) * spanY]);
}

/** Reader-facing moment summary engraved at the bin's right edge. */
export function parentSummary(id: GrainId): string {
  const p = parentOf(id);
  return `mean ${p.mean.toFixed(2)}, spread ${p.sd.toFixed(2)}`;
}

/** Cut the timber bin, hatched density band, discharge mouth and scoop wheel into `ink`. */
export function drawParentBand(ink: B.Ink, id: GrainId, wheelAngle = 0): void {
  const { x0, y0, x1, y1, floorY, wheelCx, wheelCy, wheelR, paddles } = PARENT_BIN;
  const pts = parentCurvePoints(id);

  // Build closed polygons for every contiguous positive run under the density curve.
  const polys: number[][][] = [];
  let run: number[][] = [];
  for (const [x, y] of pts) {
    if (y < floorY - 0.5) run.push([x, y]);
    else if (run.length) {
      polys.push([[run[0][0], floorY], ...run, [run[run.length - 1][0], floorY]]);
      run = [];
    }
  }
  if (run.length) polys.push([[run[0][0], floorY], ...run, [run[run.length - 1][0], floorY]]);

  // Hatched grain fill and swelling density crest.
  B.hatch(ink, polys, {
    angle: -0.7,
    spacing: 5.5,
    tone: () => 0.48,
    thr: 0.1,
    wMax: 0.9,
    wMin: 0.3,
    taper: 3,
    seed: 11,
  });
  B.stroke(ink, pts, 1.8, { taper: 4, seed: 12 });

  // Timber bin frame (open top, discharge mouth on lower-right wall feeding the scoop wheel).
  B.stroke(ink, [[x0, y0 + 16], [x0, y1], [x1, y1], [x1, 336]], 2.0, { taper: 3 });
  B.stroke(ink, [[x1, y0 + 16], [x1, 268]], 2.0, { taper: 3 });
  B.stroke(ink, [[x0 + 14, floorY], [x1 - 14, floorY]], 1.2, { taper: 2 });
  // Discharge spout lips into the scoop wheel.
  B.stroke(ink, [[x1, 274], [wheelCx - wheelR + 8, 282]], 1.4, { taper: 2 });
  B.stroke(ink, [[x1, 330], [wheelCx - wheelR + 8, 322]], 1.4, { taper: 2 });

  // Scoop wheel: outer rim, inner hub, and 8 radial scoop paddles.
  const ring = (r: number, segs: number): [number, number][] =>
    Array.from({ length: segs }, (_, i) => {
      const a = (i / segs) * Math.PI * 2;
      return [wheelCx + Math.cos(a) * r, wheelCy + Math.sin(a) * r];
    });
  B.outline(ink, ring(wheelR, 36), { w: 1.6 });
  B.outline(ink, ring(12, 20), { w: 1.4 });
  for (let k = 0; k < paddles; k++) {
    const a = wheelAngle + (k / paddles) * Math.PI * 2;
    const xA = wheelCx + Math.cos(a) * 12;
    const yA = wheelCy + Math.sin(a) * 12;
    const xB = wheelCx + Math.cos(a) * (wheelR - 2);
    const yB = wheelCy + Math.sin(a) * (wheelR - 2);
    B.stroke(ink, [[xA, yA], [xB, yB]], 1.3, { taper: 2 });
  }
}
