# Card P25: the hopper and slide gate — funnel mouth, live gate handle and n readout

Owner: qwen. Depends on: P24.

## Goal

Draw the hopper funnel at `(300, 120)–(560, 260)` and the picture-native slide gate
across its throat at `(430, 255)` (the `createHold` control has `draw: false` at
`(430, 258)`, `r = 90`). While held, the gate slides open by 42 px (remaining strictly
inside the `r = 90` hit circle) and a stream of falling grains pours from the throat
toward the ramp board; beneath the gate, the scene engraves the live readout `n = 0` …
`n = 2,000`. Create `draw-hopper-gate.ts` and `draw-hopper-gate.test.ts`, and wire them
into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 140–143, 177 — funnel mouth `(300, 120)–(560, 260)`,
  slide gate across throat at `(430, 255)`, `createHold` at `(430, 258)` `r = 90`
  `draw: false`, `n` readout engraved under the gate.
- `docs/build/cards/p23-dist-scene-frame.md` — `LAYOUT.hopper`, `LAYOUT.gate`, `gate`.
- `docs/build/cards/p89-mle-bellows.md` lines 61–96 — containment inside the press circle
  for a `draw: false` hold control.

## Files

- Create: `src/viz/probability/distributions-and-sampling/draw-hopper-gate.ts`
- Create: `src/viz/probability/distributions-and-sampling/draw-hopper-gate.test.ts`
- Modify: `src/viz/probability/distributions-and-sampling/Scene.tsx`

## Interface — `draw-hopper-gate.ts`

```ts
// draw-hopper-gate.ts — the grain hopper funnel, slide gate (draw: false hold handle),
// pouring stream and live n readout. Pure: strokes into a B.Ink, no DOM, no clock.
import { B, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { PILE_N } from "./model";

export const HOPPER = {
  x0: 300,
  y0: 120,
  x1: 560,
  y1: 260,
  throatLeft: 395,
  throatRight: 465,
  throatY: 250,
  gateCx: 430,
  gateCy: 258,
  gateR: 90,
  gateTop: 249,
  gateBot: 261,
  gateHalfW: 45,
  slideOpenDx: 42,
  streamDots: 14,
  readoutX: 430,
  readoutY: 304,
} as const;

/** Horizontal span [left, right] of the slide gate: closed [385, 475], open [427, 517]. */
export function gateSpan(held: boolean): readonly [number, number] {
  const dx = held ? HOPPER.slideOpenDx : 0;
  return [HOPPER.gateCx - HOPPER.gateHalfW + dx, HOPPER.gateCx + HOPPER.gateHalfW + dx];
}

/** Cuts the static funnel walls and bevel shading (hatched hopper body). */
export function drawHopper(ink: B.Ink): void {
  const { x0, y0, x1, throatLeft, throatRight, throatY, y1 } = HOPPER;
  const funnelPoly: [number, number][] = [
    [x0, y0],
    [x1, y0],
    [throatRight, throatY],
    [throatLeft, throatY],
  ];
  B.hatch(ink, [funnelPoly], { angle: -0.7, spacing: 9, wMax: 0.7, seed: 3 });
  B.outline(ink, funnelPoly, { w: 1.8 });
  // Throat collar
  B.stroke(ink, [[throatLeft, throatY], [throatLeft, y1]], 1.6, { taper: 2 });
  B.stroke(ink, [[throatRight, throatY], [throatRight, y1]], 1.6, { taper: 2 });
}

/** Cuts the slide gate (3 entries: bar outline, pull handle, grip dot) plus 14 stream dots while pouring. */
export function drawGate(ink: B.Ink, held: boolean, n: number): void {
  const [gx0, gx1] = gateSpan(held);
  const { gateTop, gateBot, throatLeft, throatRight, y1, streamDots } = HOPPER;
  const midY = (gateTop + gateBot) / 2;

  B.outline(
    ink,
    [
      [gx0, gateTop],
      [gx1, gateTop],
      [gx1, gateBot],
      [gx0, gateBot],
    ],
    { w: 1.6 },
  );
  B.stroke(ink, [[gx1, midY], [gx1 + 10, midY]], 1.5, { taper: 2 });
  ink.dot(gx1 + 12, midY, 3.0);

  if (held && n < PILE_N) {
    const cx = (throatLeft + throatRight) / 2;
    for (let i = 0; i < streamDots; i++) {
      const t = (i + 0.5) / streamDots;
      const dx = ((i % 3) - 1) * 7;
      ink.dot(cx + dx, y1 + 4 + t * 64, 1.4);
    }
  }
}

/** Engraves the live count readout under the gate: "n = 0" … "n = 2,000". */
export function labelGateReadout(ctx: CanvasRenderingContext2D, n: number): void {
  const text = `n = ${Math.round(n).toLocaleString("en-US")}`;
  engraveText(ctx, text, HOPPER.readoutX, HOPPER.readoutY, {
    font: FONTS.roman,
    size: 18,
  });
}
```

## Scene.tsx edits (4 exact changes)

1. Add import after `./draw-u-rule`:
   ```tsx
   import { drawGate, drawHopper, labelGateReadout } from "./draw-hopper-gate";
   ```
2. Inside `mount`, add `hopperInk` (built inside `cutBorder` / `build`) and `gateInk`
   (rebuilt whenever `gate.dragging` or pouring state changes):
   ```tsx
   let hopperInk: B.Ink | null = null;
   let gateInk: B.Ink | null = null;
   let gateKey = "";
   const cutHopper = () => {
     hopperInk = new B.Ink();
     drawHopper(hopperInk);
     hopperInk.instant("main");
     hopperInk.build();
   };
   const cutGate = () => {
     const pouring = gate.dragging && n < PILE_N;
     const k = `${gate.dragging ? 1 : 0}:${pouring ? 1 : 0}`;
     if (k === gateKey && gateInk) return;
     gateKey = k;
     gateInk = new B.Ink();
     drawGate(gateInk, gate.dragging, n);
     gateInk.instant("main");
     gateInk.build();
   };
   ```
3. Call `cutHopper()` and `cutGate()` on mount and in `build()` (resetting `gateKey = ""`),
   and call `cutGate()` inside `watchGate`, `host.onStep`, and the `onFrame` settled poll
   when `s !== settled`.
4. Inside `draw(ctx)`, after `labelURule(ctx)`, add:
   ```tsx
   hopperInk?.draw(ctx, Infinity);
   gateInk?.draw(ctx, Infinity);
   labelGateReadout(ctx, n);
   ```

## Behaviour checklist

- **Refit on resize:** `build()` recuts `hopperInk` and `gateInk`; `labelGateReadout`
  renders in world coordinates inside `draw(ctx)`.
- **Focus-leave mid-gesture:** `createHold`'s `blur` sets `held = false` and invalidates;
  the `onFrame` poll sees `settled` flip to `true`, calls `cutGate()`, and slides the gate
  shut immediately.
- **`sheet.invalidate()` triggers:** press/release/Space/blur inside `hold.js`, `gate.set`
  and `host.sheet.invalidate()` in `host.onStep`, and frame ticks while pouring.

## Tests (copy exactly)

Create `src/viz/probability/distributions-and-sampling/draw-hopper-gate.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { PILE_N } from "./model";
import { HOPPER, drawGate, drawHopper, gateSpan } from "./draw-hopper-gate";

describe("draw-hopper-gate", () => {
  it("anchors on the design's hopper and gate coordinates", () => {
    expect([HOPPER.x0, HOPPER.y0, HOPPER.x1, HOPPER.y1]).toEqual([300, 120, 560, 260]);
    expect([HOPPER.gateCx, HOPPER.gateCy, HOPPER.gateR]).toEqual([430, 258, 90]);
  });

  it("keeps every gate corner strictly inside the r = 90 hit circle both closed and open", () => {
    const dist = (x: number, y: number) => Math.hypot(x - HOPPER.gateCx, y - HOPPER.gateCy);
    expect(gateSpan(false)).toEqual([385, 475]);
    expect(gateSpan(true)).toEqual([427, 517]);
    for (const held of [false, true]) {
      const [gx0, gx1] = gateSpan(held);
      for (const x of [gx0, gx1]) {
        for (const y of [HOPPER.gateTop, HOPPER.gateBot]) {
          expect(dist(x, y)).toBeLessThan(HOPPER.gateR);
        }
      }
    }
    expect(dist(475, 249)).toBeCloseTo(45.89, 2);
    expect(dist(517, 249)).toBeCloseTo(87.46, 2);
  });

  it("cuts the hatched hopper body and throat collar", () => {
    const ink = new B.Ink();
    drawHopper(ink);
    expect(ink.count()).toBeGreaterThan(5);
  });

  it("cuts 3 gate entries when closed or full, and adds 14 pouring grain dots while held", () => {
    const closed = new B.Ink();
    drawGate(closed, false, 0);
    expect(closed.count()).toBe(3);

    const pouring = new B.Ink();
    drawGate(pouring, true, 500);
    expect(pouring.count()).toBe(3 + 14);

    const heldAtFull = new B.Ink();
    drawGate(heldAtFull, true, PILE_N);
    expect(heldAtFull.count()).toBe(3);
  });
});
```

## Steps

1. Create `draw-hopper-gate.test.ts` exactly as above. Run it — red.
2. Create `draw-hopper-gate.ts` with the source in Interface. Run
   `draw-hopper-gate.test.ts` — green.
3. Apply the four `Scene.tsx` edits and run the CHECK below.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling
COMMIT: feat(viz): draw the grain hopper, live slide gate and n readout
