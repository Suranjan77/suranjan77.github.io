import { B } from "@/viz/plate/engine/index.js";

export interface ControlsDrawInput {
  readonly leverRect: readonly [number, number, number, number]; // [1510, 420, 1510, 620]
  readonly hornDial: readonly [number, number, number];          // [1680, 520, 64]
  readonly c1Rect: readonly [number, number, number, number];    // [1580, 640, 1740, 678]
  readonly w: number;   // [0.2, 1.2]
  readonly c2: number;  // [0.5, 2.8]
}

export interface ControlsDrawResult {
  readonly ink: B.Ink;
  readonly leverHandleY: number;
  readonly hornAngle: number;
}

/** Computes lever handle y along [620 -> 420] for w in [0.2 -> 1.2]. */
export function leverYFor(w: number, yTop = 420, yBot = 620): number {
  const u = Math.max(0, Math.min(1, (w - 0.2) / 1.0));
  return yBot - u * (yBot - yTop);
}

/** Computes horn dial pointer angle in [-3π/4, 3π/4] for c2 in [0.5, 2.8]. */
export function hornAngleFor(c2: number): number {
  const u = Math.max(0, Math.min(1, (c2 - 0.5) / 2.3));
  return (-3 * Math.PI) / 4 + u * (1.5 * Math.PI);
}

/** Builds B.Ink for the slotted momentum lever, brass call horn dial & bellows, and fixed c1 tablet. */
export function buildControlsInk(input: ControlsDrawInput): ControlsDrawResult {
  const ink = new B.Ink();
  const [lx, lyTop, , lyBot] = input.leverRect;
  const [hcx, hcy, hr] = input.hornDial;
  const [tx0, ty0, tx1, ty1] = input.c1Rect;

  const leverHandleY = leverYFor(input.w, lyTop, lyBot);
  const hornAngle = hornAngleFor(input.c2);

  // 1. Slotted momentum lever
  const slotHalfW = 7;
  B.outline(
    ink,
    [
      [lx - slotHalfW, lyTop - 8],
      [lx + slotHalfW, lyTop - 8],
      [lx + slotHalfW, lyBot + 8],
      [lx - slotHalfW, lyBot + 8],
    ],
    { w: 1.4, vary: 0.1, grain: 0.03, step: 3 },
  );
  // Central guide rail
  B.stroke(
    ink,
    [
      [lx, lyTop],
      [lx, lyBot],
    ],
    1.1,
    { taper: 0, swell: false },
  );
  // Scale ticks along the lever slot
  for (let i = 0; i <= 5; i++) {
    const ty = lyBot - (i / 5) * (lyBot - lyTop);
    const tickLen = i === 0 || i === 5 ? 11 : 6;
    B.stroke(
      ink,
      [
        [lx + slotHalfW + 2, ty],
        [lx + slotHalfW + 2 + tickLen, ty],
      ],
      1.0,
      { taper: 0, swell: false },
    );
  }
  // Lever handle knob + crossbar
  B.stroke(
    ink,
    [
      [lx - 18, leverHandleY],
      [lx + 18, leverHandleY],
    ],
    2.4,
    { taper: 1.2, swell: true },
  );
  const knob = B.ellipsePts(lx, leverHandleY, 10, 10, 0, 20);
  B.outline(ink, knob, { w: 1.8, vary: 0.08, grain: 0.02, step: 2 });
  const knobInner = B.ellipsePts(lx, leverHandleY, 4.5, 4.5, 0, 14);
  B.outline(ink, knobInner, { w: 1.0, vary: 0.05, grain: 0.01, step: 2 });

  // 2. Brass call horn dial & bellows
  const outerRing = B.ellipsePts(hcx, hcy, hr, hr, 0, 44);
  B.outline(ink, outerRing, { w: 1.7, vary: 0.12, grain: 0.03, step: 3 });
  const innerRing = B.ellipsePts(hcx, hcy, hr - 9, hr - 9, 0, 36);
  B.outline(ink, innerRing, { w: 0.9, vary: 0.08, grain: 0.02, step: 3 });

  // Dial ticks across [-3π/4, +3π/4]
  for (let i = 0; i <= 8; i++) {
    const a = (-3 * Math.PI) / 4 + (i / 8) * (1.5 * Math.PI);
    const r0 = i === 0 || i === 4 || i === 8 ? hr - 17 : hr - 13;
    const r1 = hr - 9;
    B.stroke(
      ink,
      [
        [hcx + Math.cos(a) * r0, hcy + Math.sin(a) * r0],
        [hcx + Math.cos(a) * r1, hcy + Math.sin(a) * r1],
      ],
      1.0,
      { taper: 0, swell: false },
    );
  }

  // Stylized coiled horn & bellows motif at dial hub
  const hub = B.ellipsePts(hcx, hcy, 12, 12, 0, 18);
  B.outline(ink, hub, { w: 1.3, vary: 0.08, grain: 0.02, step: 2 });
  B.outline(
    ink,
    [
      [hcx - 10, hcy + 14],
      [hcx + 10, hcy + 14],
      [hcx + 16, hcy + 26],
      [hcx - 16, hcy + 26],
    ],
    { w: 1.0, vary: 0.08, grain: 0.02, step: 2 },
  );

  // Pointer needle and handle on the horn dial rim
  const hx = hcx + Math.cos(hornAngle) * hr;
  const hy = hcy + Math.sin(hornAngle) * hr;
  B.stroke(
    ink,
    [
      [hcx, hcy],
      [hcx + Math.cos(hornAngle) * (hr - 12), hcy + Math.sin(hornAngle) * (hr - 12)],
    ],
    2.1,
    { taper: 1.5, swell: true },
  );
  const dialKnob = B.ellipsePts(hx, hy, 8.5, 8.5, 0, 18);
  B.outline(ink, dialKnob, { w: 1.8, vary: 0.08, grain: 0.02, step: 2 });

  // 3. Fixed cognitive pull c1 tablet (double-ruled engraved plaque, no handle)
  B.outline(
    ink,
    [
      [tx0, ty0],
      [tx1, ty0],
      [tx1, ty1],
      [tx0, ty1],
    ],
    { w: 1.5, vary: 0.1, grain: 0.03, step: 3 },
  );
  B.outline(
    ink,
    [
      [tx0 + 4, ty0 + 4],
      [tx1 - 4, ty0 + 4],
      [tx1 - 4, ty1 - 4],
      [tx0 + 4, ty1 - 4],
    ],
    { w: 0.75, vary: 0.08, grain: 0.02, step: 3 },
  );

  ink.instant("main");
  return { ink, leverHandleY, hornAngle };
}
