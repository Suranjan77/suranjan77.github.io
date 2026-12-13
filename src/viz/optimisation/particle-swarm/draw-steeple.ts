import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";

export interface SteepleInput {
  readonly steepleAt: readonly [number, number]; // [1600, 200]
  readonly targetX: number;                      // fieldX(state.gx)
  readonly targetY: number;                      // fieldY(state.gy)
  readonly bellRung: boolean;                    // true when trace.improvements.includes(flight)
}

export interface SteepleRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly beamLengthPx: number;
  readonly notchCount: number;
}

function makePath2D(poly: readonly (readonly number[])[]): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y)));
  p.closePath();
  return p;
}

/** Builds the steeple spire, lantern housing, brass bell (with 5 radiating strike notches when
 *  bellRung is true, 0 otherwise), target ring at (targetX, targetY), and translucent beam Wash. */
export function buildSteeple(input: SteepleInput): SteepleRender {
  const [sx, sy] = input.steepleAt;
  const { targetX, targetY, bellRung } = input;
  const ink = new B.Ink();
  const wash = new Wash();

  // Lantern aperture sits at (sx, sy - 10) = (1600, 190)
  const apX = sx;
  const apY = sy - 10;
  const dx = targetX - apX;
  const dy = targetY - apY;
  const beamLengthPx = Math.hypot(dx, dy);

  // Translucent beam Wash from lantern aperture to a 26 px circle around (targetX, targetY)
  if (beamLengthPx > 1) {
    const nx = -dy / beamLengthPx;
    const ny = dx / beamLengthPx;
    const beamPoly: [number, number][] = [
      [apX + nx * 4, apY + ny * 4],
      [targetX + nx * 26, targetY + ny * 26],
      [targetX - nx * 26, targetY - ny * 26],
      [apX - nx * 4, apY - ny * 4],
    ];
    wash.add({
      path: makePath2D(beamPoly),
      polys: [beamPoly],
      color: PIGMENT.buff,
      alpha: 0.22,
      t0: 0,
      dur: 0.01,
      seed: 101,
    });
  }

  const targetDisk = B.ellipsePts(targetX, targetY, 26, 26, 0, 28);
  wash.add({
    path: makePath2D(targetDisk),
    polys: [targetDisk],
    color: PIGMENT.buff,
    alpha: 0.22,
    t0: 0,
    dur: 0.01,
    seed: 102,
  });

  // Crisp double target ring at the flock's best find
  B.outline(ink, targetDisk, { w: 1.5, vary: 0.1, grain: 0.03, step: 3 });
  const innerRing = B.ellipsePts(targetX, targetY, 18, 18, 0, 24);
  B.outline(ink, innerRing, { w: 0.9, vary: 0.08, grain: 0.02, step: 3 });

  // Steeple spire spanning y = sy - 90 .. sy + 130 (110 .. 330)
  // 1. Pointed spire roof (y = sy - 90 to sy - 64)
  B.outline(
    ink,
    [
      [sx, sy - 90],
      [sx + 20, sy - 64],
      [sx - 20, sy - 64],
    ],
    { w: 1.5, vary: 0.12, grain: 0.03, step: 3 },
  );

  // 2. Belfry chamber (y = sy - 64 to sy - 32)
  B.outline(
    ink,
    [
      [sx - 18, sy - 64],
      [sx + 18, sy - 64],
      [sx + 18, sy - 32],
      [sx - 18, sy - 32],
    ],
    { w: 1.3, vary: 0.1, grain: 0.03, step: 3 },
  );

  // Brass bell in the belfry at (sx, sy - 54) = (1600, 146)
  const bellX = sx;
  const bellY = sy - 54;
  B.outline(
    ink,
    [
      [bellX - 5, bellY - 6],
      [bellX + 5, bellY - 6],
      [bellX + 9, bellY + 7],
      [bellX - 9, bellY + 7],
    ],
    { w: 1.4, vary: 0.08, grain: 0.02, step: 2 },
  );
  // Clapper dot below bell rim
  const clapper = B.ellipsePts(bellX, bellY + 9, 2.2, 2.2, 0, 10);
  B.outline(ink, clapper, { w: 1.1, vary: 0.05, grain: 0.01, step: 2 });

  // Radiating strike notches when a bird beat gLoss on this flight
  const notchCount = bellRung ? 5 : 0;
  if (bellRung) {
    const angles = [-2.55, -1.95, -1.57, -1.19, -0.59];
    for (const a of angles) {
      const r0 = 14;
      const r1 = 23;
      B.stroke(
        ink,
        [
          [bellX + Math.cos(a) * r0, bellY + Math.sin(a) * r0],
          [bellX + Math.cos(a) * r1, bellY + Math.sin(a) * r1],
        ],
        1.7,
        { taper: 1.5, swell: true },
      );
    }
  }

  // 3. Lantern housing around aperture (y = sy - 32 to sy + 12)
  B.outline(
    ink,
    [
      [sx - 22, sy - 32],
      [sx + 22, sy - 32],
      [sx + 22, sy + 12],
      [sx - 22, sy + 12],
    ],
    { w: 1.5, vary: 0.12, grain: 0.03, step: 3 },
  );
  // Lantern panes
  const lanternGlow = B.ellipsePts(apX, apY, 9, 11, 0, 18);
  B.outline(ink, lanternGlow, { w: 1.1, vary: 0.08, grain: 0.02, step: 2 });

  // 4. Stone tower shaft (y = sy + 12 to sy + 130)
  const towerPoly: [number, number][] = [
    [sx - 24, sy + 12],
    [sx + 24, sy + 12],
    [sx + 34, sy + 130],
    [sx - 34, sy + 130],
  ];
  B.outline(ink, towerPoly, { w: 1.7, vary: 0.14, grain: 0.04, step: 4 });
  B.hatch(ink, [towerPoly], {
    angle: -0.45,
    spacing: 7,
    tone: (px: number) => 0.25 + Math.max(0, (px - (sx - 24)) / 58) * 0.5,
    thr: 0.28,
    wMin: 0.25,
    wMax: 1.1,
    step: 6,
    seed: 109,
  });

  ink.instant("main");
  return { ink, wash, beamLengthPx, notchCount };
}
