import { B } from "@/viz/plate/engine/index.js";
import { PSO_MAX_SPEED, type SwarmParticle } from "./model";

export const MAX_TAIL_PX = 84; // world-px length representing PSO_MAX_SPEED = 0.65

export interface BirdGeometry {
  readonly x: number;
  readonly y: number;
  readonly tailX: number;
  readonly tailY: number;
  readonly speed: number;
  readonly tailPx: number;
}

/** Computes world coordinates and clamped tail endpoint for one bird. */
export function birdGeometry(
  p: SwarmParticle,
  toX: (x: number) => number,
  toY: (y: number) => number,
): BirdGeometry {
  const x = toX(p.x);
  const y = toY(p.y);
  const speed = Math.hypot(p.vx, p.vy);
  const clamped = Math.min(speed, PSO_MAX_SPEED);
  const tailPx = (clamped / PSO_MAX_SPEED) * MAX_TAIL_PX;

  const dx = toX(p.x + p.vx) - x;
  const dy = toY(p.y + p.vy) - y;
  const dLen = Math.hypot(dx, dy);

  if (dLen > 1e-9 && tailPx > 0) {
    return {
      x,
      y,
      tailX: x - (dx / dLen) * tailPx,
      tailY: y - (dy / dLen) * tailPx,
      speed,
      tailPx,
    };
  }
  return { x, y, tailX: x, tailY: y, speed, tailPx: 0 };
}

/** Builds a B.Ink containing all 24 birds (winged body + swelling tail stroke) and the top speed rule
 *  bar of exact length MAX_TAIL_PX. */
export function buildBirdsInk(
  particles: readonly SwarmParticle[],
  toX: (x: number) => number,
  toY: (y: number) => number,
  speedRuleRect: readonly [number, number, number, number],
  activeBirdIndex: number | null,
): B.Ink {
  const ink = new B.Ink();

  // Top speed rule bar of exact length MAX_TAIL_PX
  const [rx0, ry0, , ry1] = speedRuleRect;
  const ruleY = (ry0 + ry1) * 0.5;
  const ruleEnd = rx0 + MAX_TAIL_PX;
  B.stroke(
    ink,
    [
      [rx0, ruleY],
      [ruleEnd, ruleY],
    ],
    1.5,
    { taper: 0, swell: false },
  );
  // End ticks and midpoint tick
  for (const tx of [rx0, rx0 + MAX_TAIL_PX * 0.5, ruleEnd]) {
    const h = tx === rx0 + MAX_TAIL_PX * 0.5 ? 4 : 6;
    B.stroke(
      ink,
      [
        [tx, ruleY - h],
        [tx, ruleY + h],
      ],
      1.1,
      { taper: 0, swell: false },
    );
  }

  // Twenty-four birds with flight-line tails
  particles.forEach((p, idx) => {
    const g = birdGeometry(p, toX, toY);
    const isActive = activeBirdIndex === idx;
    const baseW = isActive ? 2.6 : 1.6;
    const speedRatio = Math.min(1, g.speed / PSO_MAX_SPEED);

    // Swelling flight-line tail pointing behind velocity
    if (g.tailPx > 1.2) {
      const mx = (g.tailX + g.x) * 0.5;
      const my = (g.tailY + g.y) * 0.5;
      B.stroke(
        ink,
        [
          [g.tailX, g.tailY],
          [mx, my],
          [g.x, g.y],
        ],
        Math.max(0.65, baseW * (0.45 + 0.55 * speedRatio)),
        { taper: 2.2, swell: true },
      );
    }

    // Heading unit vector (screen space)
    const dx = g.x - g.tailX;
    const dy = g.y - g.tailY;
    const len = Math.hypot(dx, dy);
    const ux = len > 1e-6 ? dx / len : 1;
    const uy = len > 1e-6 ? dy / len : 0;
    const nx = -uy;
    const ny = ux;

    const span = isActive ? 11.5 : 8.5;
    const back = span * 0.55;
    const tipX = g.x + ux * (span * 0.35);
    const tipY = g.y + uy * (span * 0.35);

    // Swept left & right wings
    B.stroke(
      ink,
      [
        [g.x - ux * back + nx * span, g.y - uy * back + ny * span],
        [g.x + ux * 1.5 + nx * (span * 0.45), g.y + uy * 1.5 + ny * (span * 0.45)],
        [tipX, tipY],
      ],
      baseW,
      { taper: 1.4, swell: true },
    );
    B.stroke(
      ink,
      [
        [tipX, tipY],
        [g.x + ux * 1.5 - nx * (span * 0.45), g.y + uy * 1.5 - ny * (span * 0.45)],
        [g.x - ux * back - nx * span, g.y - uy * back - ny * span],
      ],
      baseW,
      { taper: 1.4, swell: true },
    );

    // Small body core
    const body = B.ellipsePts(g.x, g.y, isActive ? 2.6 : 1.9, isActive ? 2.6 : 1.9, 0, 10);
    B.outline(ink, body, { w: isActive ? 1.5 : 1.0, vary: 0.08, grain: 0.02, step: 3 });
  });

  ink.instant("main");
  return ink;
}
