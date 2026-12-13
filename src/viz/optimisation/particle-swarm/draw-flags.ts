import { B } from "@/viz/plate/engine/index.js";
import type { SwarmParticle, SwarmState } from "./model";

export interface FlagPin {
  readonly birdIndex: number;
  readonly flagX: number;
  readonly flagY: number;
  readonly birdX: number;
  readonly birdY: number;
  readonly tetherPx: number;
}

/** Projects every bird's personal best (px, py) and current position (x, y) to world pixels. */
export function flagPins(
  particles: readonly SwarmParticle[],
  toX: (x: number) => number,
  toY: (y: number) => number,
): FlagPin[] {
  return particles.map((p, idx) => {
    const flagX = toX(p.px);
    const flagY = toY(p.py);
    const birdX = toX(p.x);
    const birdY = toY(p.y);
    return {
      birdIndex: idx,
      flagX,
      flagY,
      birdX,
      birdY,
      tetherPx: Math.hypot(flagX - birdX, flagY - birdY),
    };
  });
}

/** Builds B.Ink for all 24 flags (staff + pennant), fine tether lines, and when activeBirdIndex
 *  is set, emphasizes that bird's tether and draws its last two flights from prevFrames. */
export function buildFlagsInk(
  current: SwarmState,
  prevFrames: readonly SwarmState[],
  toX: (x: number) => number,
  toY: (y: number) => number,
  activeBirdIndex: number | null,
): B.Ink {
  const ink = new B.Ink();
  const pins = flagPins(current.particles, toX, toY);

  for (const pin of pins) {
    const isActive = activeBirdIndex === pin.birdIndex;

    // Fine tether line from bird to its own personal flag
    if (pin.tetherPx > 0.8) {
      B.stroke(
        ink,
        [
          [pin.birdX, pin.birdY],
          [pin.flagX, pin.flagY],
        ],
        isActive ? 1.8 : 0.7,
        { taper: 1.2, swell: false },
      );
    }

    // 14 px vertical staff planted at (flagX, flagY)
    B.stroke(
      ink,
      [
        [pin.flagX, pin.flagY],
        [pin.flagX, pin.flagY - 14],
      ],
      isActive ? 1.9 : 1.0,
      { taper: 0, swell: false },
    );

    // 9 x 6 px triangular pennant at top of staff
    B.outline(
      ink,
      [
        [pin.flagX, pin.flagY - 14],
        [pin.flagX + 9, pin.flagY - 11],
        [pin.flagX, pin.flagY - 8],
      ],
      { w: isActive ? 1.6 : 0.9, vary: 0.08, grain: 0.02, step: 3 },
    );
  }

  // When a bird is inspected with the loupe, reveal its last two flights
  if (
    activeBirdIndex !== null &&
    activeBirdIndex >= 0 &&
    activeBirdIndex < current.particles.length
  ) {
    const recent = [...prevFrames.slice(-2), current];
    const pts: [number, number][] = [];
    for (const frame of recent) {
      const p = frame.particles[activeBirdIndex];
      if (p) pts.push([toX(p.x), toY(p.y)]);
    }
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.8) {
        B.stroke(ink, [a, b], 1.7, { taper: 1.8, swell: true });
      }
      const ring = B.ellipsePts(a[0], a[1], 4.5, 4.5, 0, 14);
      B.outline(ink, ring, { w: 1.0, vary: 0.06, grain: 0.02, step: 3 });
    }
  }

  ink.instant("main");
  return ink;
}
