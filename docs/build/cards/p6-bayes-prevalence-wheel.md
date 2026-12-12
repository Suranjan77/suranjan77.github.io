# Card P6: the prevalence wheel — cast iron, turning with the value

Owner: qwen. Depends on: P5.

## Goal

The dial's place becomes a real object: a cast-iron wheel at (1470, 265), radius 95 —
rim, six spokes with notches across the band, hub and pin, and the knob riding the
dial's handle at every value. The spokes turn with the rate so a turn reads as a turn
on the canvas, and beneath the rim the scene engraves the rate the wheel stands for.
The drawing is one pure function; the scene wiring is three small changes.

## Read

- `docs/lessons/probability.md` — find the composition by the heading "bayes-rule" and
  read the wheel bullet: centre (1470, 265), radius 95, cast iron with spoke notches,
  the rim engraved with the rate, `draw: false` on the dial.
- `docs/build/cards/p4-bayes-scene-frame.md` lines 97–137 (`LAYOUT`, the dial's options —
  the arc runs from −π/2 to 3π/2, a whole circle — and `valueText`) and lines 202–210
  (the mount's return: `draw(ctx)` where P5 engraves the plan title).
- `src/viz/plate/controls/dial.js` lines 26–30 (`position()`: the handle sits at
  centre + radius·(cos a, sin a) on the arc) and line 69 (`setTarget` emits, syncs and
  invalidates in one breath — every turn repaints by itself).
- `src/viz/plate/engine/plate.js` lines 80–96 (`engraveText` — horizontal lettering
  only, centred by default; no curved baseline exists in the kit).

## Files

- Create: `src/viz/probability/bayes-rule/draw-wheel.ts`
- Create: `src/viz/probability/bayes-rule/draw-wheel.test.ts`
- Modify: `src/viz/probability/bayes-rule/Scene.tsx`

`Scene.test.tsx` is not touched — see the Tests section for why.

## Interface

The wheel turns live with the value, so it is **not cut into ink**: canvas strokes every
painted frame, exactly as dial.js's own handle mark draws (`ctx.save`, `PAL.ink`, arcs
and lines, `ctx.restore`). The medium rule about swelling lines holds for the drawn
figures; a control's live mark — the wheel here, the sieve's shake in P7 — draws on ctx
by the kit's precedent, and the sheet repaints it whenever the dial emits (line 69), so
no scene wiring invalidates anything extra. Four points the design leaves open, pinned:

- **One sweep of travel is exactly one full turn.** P4 gave the arc a whole circle
  (−π/2 to 3π/2), so the spoke group rotates by `u · 2π` where u is the value's place
  between min and max — at rest (u = 0) spoke zero points up, under the knob; the knob
  rides spoke zero at every value. If P4's arc ever changes shape this invariant breaks
  with it, visibly.
- **The rate is engraved beneath the wheel, not on the rim.** `engraveText` is horizontal
  lettering only and the rim band is ten units wide — too narrow for legible type. The
  short form "N in 100" is engraved centred at (1470, 388): clear of the rim's bottom
  edge (360), of the knob at its lowest reach (~369), and of the sieve's top (470). The
  screen reader keeps P4's full sentence through `valueText`.
- **LAYOUT gains one entry**: `wheelRate: [1470, 388]`, right under `wheel`. No other
  frozen coordinate moves.
- **No new gates, no new feeds.** The wheel draws what the dial already reports; nothing
  here writes to `seen` or changes what the lesson is told.

`draw-wheel.ts`, in full:

```ts
// draw-wheel.ts — the prevalence wheel: a cast-iron rim, six spokes with notches across
// the band, hub and pin, and the knob at the dial's handle. Pure canvas strokes, called
// every painted frame: the wheel turns live with the value, so it is never cut into ink —
// dial.js's own handle mark draws on ctx the same way. No DOM state, no clock.
import { PAL } from "@/viz/plate/engine/index.js";

export interface WheelDraw {
  centre: readonly [number, number];
  radius: number;
}

const TWO_PI = Math.PI * 2;

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, w: number): void {
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TWO_PI);
  ctx.stroke();
}

/**
 * Draw the wheel at rest-plus-turn. `turn` is how far the spoke group has rotated from
 * rest, in radians — one sweep of the dial's travel is exactly one full turn (P4 gave
 * the arc a whole circle). `handle` is `dial.position()`'s world point; it rides spoke
 * zero at every value. `o.centre`/`o.radius` come straight from LAYOUT.wheel.
 */
export function drawWheel(ctx: CanvasRenderingContext2D, turn: number, handle: readonly [number, number], o: WheelDraw): void {
  const [cx, cy] = o.centre;
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.fillStyle = PAL.ink;
  ctx.lineCap = "round";

  ring(ctx, cx, cy, o.radius, 2.6);        // the outer rim
  ring(ctx, cx, cy, o.radius - 10, 1.1);   // the inner rim — the band between takes the notches
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 - Math.PI / 2 + turn;
    const cos = Math.cos(a), sin = Math.sin(a);
    ctx.lineWidth = 1.6;                   // spoke: the hub's edge to the inner rim
    ctx.beginPath();
    ctx.moveTo(cx + 17 * cos, cy + 17 * sin);
    ctx.lineTo(cx + (o.radius - 11) * cos, cy + (o.radius - 11) * sin);
    ctx.stroke();
    ctx.lineWidth = 1.3;                   // the notch across the band where the spoke meets the rim
    ctx.beginPath();
    ctx.moveTo(cx + (o.radius - 9) * cos, cy + (o.radius - 9) * sin);
    ctx.lineTo(cx + (o.radius - 3) * cos, cy + (o.radius - 3) * sin);
    ctx.stroke();
  }
  ring(ctx, cx, cy, 16, 1.8);              // the hub
  ctx.beginPath(); ctx.arc(cx, cy, 3, 0, TWO_PI); ctx.fill();       // its pin
  ring(ctx, handle[0], handle[1], 9, 2.4); // the knob at the dial's handle, straddling the rim
  ctx.beginPath(); ctx.arc(handle[0], handle[1], 2.4, 0, TWO_PI); ctx.fill();
  ctx.restore();
}
```

`Scene.tsx` — three exact changes to P5's file, nothing else touched:

1. The import block gains the wheel, after P5's draw-town line:

```tsx
import { drawWheel } from "./draw-wheel";
```

2. `LAYOUT` gains one entry, directly under `wheel`:

```tsx
  wheelRate: [1470, 388],                  // "N in 100", engraved beneath the rim (P6)
```

3. In `draw`, after P5's plan-title engraving line, the wheel rides every painted frame:

```tsx
        // The wheel turns live with the value — canvas strokes on every repaint, not ink
        // (dial.js's own handle mark draws the same way), so it costs the town's cut ink
        // nothing. One sweep of travel is one full turn (P4's arc is a whole circle), and
        // the knob rides spoke zero at every value. The dial invalidates itself on every
        // emit, so each turn — key, drag or spring tick — repaints without extra wiring.
        const [hx, hy] = dial.position();
        const u = (dial.value - LAYOUT.wheel.min) / (LAYOUT.wheel.max - LAYOUT.wheel.min);
        drawWheel(ctx, u * Math.PI * 2, [hx, hy], LAYOUT.wheel);
        engraveText(ctx, `${Math.round(dial.value * 100)} in 100`, LAYOUT.wheelRate[0], LAYOUT.wheelRate[1], { font: FONTS.roman, size: 16, track: 0.14 });
```

(`LAYOUT.wheel` carries `min`/`max` beyond `WheelDraw`'s fields — a variable with extra
properties is assignable, so no slicing. `dial.position()` is destructured into two
numbers and re-laid as a fresh tuple, which contextually types against the readonly
pair whatever the JS control infers.)

Behaviour checklist:

- **Refit (window resize):** the wheel is world-fixed under the camera transform; on an
  orientation flip the sheet refits and repaints — no state to rebuild, no pixels.
- **Focus leaving mid-gesture:** dragging stops inside dial.js (pointer capture and blur
  are its own); the knob stays wherever the value landed, and the engraving tracks it.
  The wheel has no gesture of its own beyond the dial's.
- **Redraws (`sheet.invalidate()`):** none added — the wheel is not ink, and dial.js
  invalidates on every emit (setTarget) and on release, so turns, drags and spring ticks
  always repaint. Every other trigger is unchanged from P5: the mount's first lay, the
  six step arrivals, fresh-rate wheel changes and `build()` flips all invalidate through
  `rebuild()`.

## Tests (copy exactly)

`draw-wheel.test.ts`, in full — node environment (no jsdom pragma), a recorder context
that counts arcs, strokes, fills and move points. `drawWheel` takes the context as an
argument, so no DOM and no canvas stub is needed:

```ts
import { describe, expect, it } from "vitest";
import { drawWheel } from "./draw-wheel";

/** A context that only counts: every arc radius in order, every stroke, fill and moveTo. */
function recorder() {
  const arcs: number[] = [];
  const moves: [number, number][] = [];
  let strokes = 0;
  let fills = 0;
  const ctx = {
    save() {}, restore() {}, beginPath() {}, lineTo() {},
    arc(_x: number, _y: number, r: number) { arcs.push(r); },
    moveTo(x: number, y: number) { moves.push([x, y]); },
    stroke() { strokes++; },
    fill() { fills++; },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, arcs, moves, counts: () => ({ strokes, fills }) };
}

// The wheel fields of Scene.tsx's frozen LAYOUT.
const WHEEL = { centre: [1470, 265] as const, radius: 95 };

describe("drawWheel", () => {
  it("at rest draws rim, six spokes and notches, hub, pin and knob — twenty-one marks, nothing more", () => {
    const r = recorder();
    drawWheel(r.ctx, 0, [1470, 170], WHEEL); // the handle at twelve o'clock: (1470, 265 − 95)
    expect(r.arcs).toEqual([95, 85, 16, 3, 9, 2.4]); // two rims, hub, pin, knob ring, knob pin
    expect(r.counts()).toEqual({ strokes: 16, fills: 2 }); // four rings + six spokes + six notches
    // Spoke zero points up from the hub's edge: (1470, 265 − 17).
    expect(r.moves[0][0]).toBeCloseTo(1470, 6);
    expect(r.moves[0][1]).toBeCloseTo(248, 6);
  });

  it("turns with the value — at half travel spoke zero points down and nothing is dropped", () => {
    const r = recorder();
    drawWheel(r.ctx, Math.PI, [1470, 360], WHEEL); // u = 0.5: one half turn from rest
    expect(r.counts()).toEqual({ strokes: 16, fills: 2 }); // the same twenty-one marks
    expect(r.moves[0][0]).toBeCloseTo(1470, 6);
    expect(r.moves[0][1]).toBeCloseTo(282, 6); // (1470, 265 + 17) — spoke zero under the knob
  });
});
```

`Scene.test.tsx` stays exactly as P5 left it. The wheel's scene wiring is glue — one
call and one engraving inside `draw`, whose repaint cadence is dial.js's own kit
behaviour — and the jsdom harness cannot observe canvas calls without hoisted module
mocks and frame timing that its report/aria assertions deliberately avoid. The drawing
itself carries all the exact numbers above, and the check chain keeps the glue honest:
if `draw` threw, every scene test's walk would still pass but the sheet's debug log
would fill — which is precisely why the pure function is tested to the mark instead.

## Steps

1. Create `draw-wheel.test.ts` exactly as above. Run the check: it fails —
   `draw-wheel.ts` does not exist yet.
2. Create `draw-wheel.ts` exactly as above. Run the check until both tests pass — the
   recorder pins twenty-one marks at rest and under a half turn, and spoke zero's place
   proves the rotation.
3. Make the three changes to `Scene.tsx`. Run the check until everything still passes:
   the wheel turns live with every value, its rate is engraved beneath it, and nothing
   the lesson is told has changed. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule
COMMIT: feat(bayes): the prevalence wheel — cast iron, turning with the value