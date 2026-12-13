# Card C7: the climb ledger — plumb depth for steepness, a signed staff for the climb

Owner: qwen. Depends on: C4, C5, C6.

## Goal

The right-hand board is the climb ledger: two gauges that read the pin's country aloud to
the eye. A plumb hanging from its pivot reads steepness by depth — the deeper the hang, the
steeper the ground — and beside it a signed staff reads the climb along the sighting arm as
a sliding mark, ±12 units at ten pixels each, with a small brass rule beneath saying what the
two readings mean: along the contour 0, across it the steepness. This card creates
`draw-ledger.ts` (the pure derivation and cuts) and wires the board into the scene — recut on
every pin move and every arm swing, its letters engraved live (calculus.md 59–62).

## Read

- `docs/lessons/calculus.md` lines 59–62 — the ledger: rect (1300, 150)–(1880, 640); the
  steepness |∇f| engraved as a pendulum-depth scale (deeper plumb = steeper), the climb along
  the sighting arm as a signed column of chalk figures; the brass rule beneath. Lines 74–78 —
  the screen-reader voice: "both strips and the ledger are live text", and the pin and arm are
  the kit's primitives while the ledger is the scene's.
- `docs/build/cards/c4-gradient-scene-frame.md` lines 131–142 (the frozen `LAYOUT` —
  `ledger: [1300, 150, 1880, 640]`), 183–200 (the arm dial: degrees grow clockwise on the
  sheet, and the climb formula `climb(x, y, [cos a, −sin a])` with `a = value·π/180` that the
  ledger repeats exactly), 216–244 (the watching — `watchArm`'s flat-ground gate, where C7's
  recut must go), and 246–294 (`feed`, the every-arrival rewrite, `cut()`, the `draw` tail).
- `docs/build/cards/c6-gradient-slice-strips.md` lines 166–270 (the scene edits C7 stacks
  onto — the import block, the strips block, `watchPin`'s recut line, the `draw` tail) and
  271–357 (the test pattern: rect literals from the frozen layout, exact integers `toBe`,
  six-decimal pins `toBeCloseTo`, `ink.count()`/`ink.groups()`).
- `docs/build/cards/c1-gradient-model.md` lines 49–91 — `WINDOW`, `grad`, `climb`: the climb
  is ∇f · û with u normalised inside, so the ledger's mark is bounded by |∇f| wherever the
  arm points.
- `src/viz/plate/engine/plate.js` lines 66–70 (`borderInk` — exactly two strokes: a heavy
  ruled line and a hairline at gap 9) and 80–112 (`engraveText` with `align`, and
  `writeScript` in one stroke with its wet edge; both default to `align: 'center'`).

## Files

- Create: `src/viz/calculus/gradients/draw-ledger.ts`
- Create: `src/viz/calculus/gradients/draw-ledger.test.ts`
- Modify: `src/viz/calculus/gradients/Scene.tsx` (five exact edits below)
- Modify: `src/viz/calculus/gradients/Scene.test.tsx` (one added test, shown in full)

## Interface

### The pinned design decisions

Every number below is a pin. The board is C4's frozen `LAYOUT.ledger`, `[1300, 150, 1880,
640]` — written here relative to its corners `[x0, y0]`:

- **The frame.** `borderInk(ink, rect)` — the plate house's ruled board: a heavy line at
  width 2.4 and a hairline nine units inside it. Two strokes, like every other board.
- **The plumb — steepness read as depth.** The pivot is a dot (r = 3) at `(x0 + 120, y0 + 60)`
  = (1420, 210); the line hangs straight down from it at width 1.0 — a surveyor's plumb always
  hangs true, and the reading is in its length, not its tilt. The bob (r = 5) sits at depth
  `d = 18 + 13·m`, where m = |∇f| at the pin: each unit of steepness deepens the hang by 13 px,
  and the 18-unit offset keeps a visible hanging line at the benchmarks where m = 0. At the
  steepest ground in the window — the corners, m ≈ 11.985 — the depth is ≈ 173.8 px, so the
  bob's centre reaches ≈ 383.8 and its bottom ≈ 388.8: inside the board's foot at 640 with
  room to spare, at every pin position. The steepness is engraved beside the bob, `toFixed(2)`
  — ASCII hyphen for a negative, the house form — `FONTS.roman` size 16 weight 500 track 0.06,
  align left at `(bob.x + 14, bob.y + 5)`.
- **The staff — the climb read as a signed column.** A vertical stroke at `x0 + 340` = 1640,
  from `y0 + 90` = 240 down to `y0 + 330` = 480, width 0.9, `swell: false`. Zero stands at the
  staff's middle, `y0 + 210` = 360 — positive climb above, negative below, the signed column
  the design asks for. Seven ticks every four units, v ∈ {−12, −8, −4, 0, 4, 8, 12}, at
  `y = 360 − 10·v` — exact integers: 480, 440, 400, 360, 320, 280, 240. Each tick is a stroke
  from (1640, y) to (1652, y), width 0.8, `swell: false`, and its figure stands beside it in
  chalk script — `writeScript` size 14, align left at (1660, y + 5); Pinyon Script covers the
  digits and the ASCII hyphen (its cmap tables were checked), so `-12` writes whole.
- **The mark.** A dot (r = 3.5) at `(1640, 360 − 10·climb)` — the climb along the sighting arm
  mapped at ten pixels per unit, sliding as the arm swings or the pin walks. The range ±12 is
  chosen just above the steepest |∇f| in the window, ≈ 11.985 at the corners (2.2, ±1.45) and
  (−2.2, ±1.45): since |climb| ≤ |∇f| for any arm direction, the mark can never leave the
  staff — there is no clamp anywhere in this card.
- **The brass rule.** Engraved at (1590, 615) — the board's centre, near its foot — `FONTS.roman`
  size 16 weight 500 track 0.06, centred: *along the contour: 0 · across it: the steepness*.
  The design's literal was *|∇f|*, but Bodoni Moda's cmap has no U+2207 (its tables carry √,
  ∂ and · but not ∇ or σ) — a fallback glyph mid-plate would break the engraved brass look —
  so the rule speaks the house word C4's pin voice already uses: *steepness*. Every glyph is
  ASCII plus the middle dot, all covered.
- **No voice div of its own.** The design says the ledger "is live text" (calculus.md 76);
  that is satisfied by C4's two `aria-valuetext`s — steepness rides the pin's voice, the climb
  rides the arm's — so the scene adds no third live region. One more div would announce every
  keypress twice. A guard test in `Scene.test.tsx` pins that no ledger node ever joins the
  overlay.
- **Recut timing.** Both watchers recut: the pin move changes the plumb (and the mark's value
  with it), and the arm swing moves the mark even where the pin stands still. The strips never
  recut on a swing — their cuts depend on the pin alone — but the ledger's do. `watchArm`
  recuts *before* its flat-ground gate (`if (Math.hypot(g[0], g[1]) < 1e-9) return`): the mark
  tracks the swing everywhere, though on flat ground ∇f = 0 and nothing visibly moves.
- **The ink.** Thirteen strokes, all in the default group "main": frame 2 (`borderInk`), plumb
  line 1, pivot dot 1, bob dot 1, staff 1, ticks 7, mark dot 1. The scene passes
  `LAYOUT.ledger` straight in — `as const`, so the readonly tuple assigns; one source of truth,
  as P9 passed its tally rect and C6 passed its strip rects.

### `draw-ledger.ts`, in full

```ts
// draw-ledger.ts — the climb ledger: two gauges on one board. A plumb hung from its pivot
// reads steepness by its depth; a signed staff reads the climb along the sighting arm as a
// sliding mark. Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no clock. The scene
// recuts this on every pin move and every arm swing — the mark rides the arm even where
// watchArm's flat-ground gate would skip it — and engraves the letters beside bob, staff and
// rule on canvas every frame.

import { B, borderInk } from "@/viz/plate/engine/index.js";
import { climb, grad, type Pt } from "./model";

/** The staff carries ±12 units of climb at ten pixels each: the steepest |∇f| in the window
 *  is ≈ 11.985 (at the corners), and |climb| ≤ |∇f| for any arm direction, so the mark never
 *  leaves the staff — there is nothing here to clamp. */
const GAUGE_RANGE = 12;
const GAUGE_PX_PER_CLIMB = 10;
/** The plumb hangs PLUMB_BASE px below its pivot even on flat ground — a hanging line stays
 *  visible at the benchmarks where m = 0 — and deepens by PLUMB_PER_STEEP px for each unit of
 *  steepness. At the steepest corner the depth is ≈ 173.8 px: bob centre ≈ 383.8, inside the
 *  board's foot at 640 with room to spare. */
const PLUMB_BASE = 18;
const PLUMB_PER_STEEP = 13;
/** The plumb's pivot and the staff stand off the board's left edge by these amounts, and the
 *  staff's ends sit this far below the top edge — zero stands at their middle. */
const PLUMB_DX = 120, PLUMB_DY = 60;
const STAFF_DX = 340, STAFF_TOP = 90, STAFF_BOTTOM = 330;
/** Each tick reaches this far right of the staff. */
const TICK_LEN = 12;

type Rect = readonly [number, number, number, number];

/** The ledger's geometry for a pin at p and the arm at thetaDeg degrees: where the plumb hangs
 *  from and to, where the staff stands, the seven ticks of its scale, and where the mark rides.
 *  All doubles — the tick ys alone are exact integers by construction (360 − 10·v). */
export interface LedgerCut {
  /** The steepness |∇f| at p — what the plumb's depth reads. */
  m: number;
  /** The signed climb along the arm at thetaDeg — what the mark reads. */
  climb: number;
  pivot: [number, number];
  bob: [number, number];
  staff: [[number, number], [number, number]];
  ticks: { v: number; y: number }[];
  mark: [number, number];
}

/** One ledger's geometry: the same climb formula C4's arm voice uses — a = degrees·π/180,
 *  direction [cos a, −sin a] on a sheet whose y runs down — so the engraved figure, the spoken
 *  figure and the sliding mark can never disagree. */
export function ledgerCut(rect: Rect, p: Pt, thetaDeg: number): LedgerCut {
  const g = grad(p.x, p.y);
  const m = Math.hypot(g[0], g[1]);
  const a = (thetaDeg * Math.PI) / 180;
  const up = climb(p.x, p.y, [Math.cos(a), -Math.sin(a)]);
  const zeroY = rect[1] + (STAFF_TOP + STAFF_BOTTOM) / 2; // y0 + 210 = 360 — the staff's middle
  const sx = rect[0] + STAFF_DX;
  const ticks: { v: number; y: number }[] = [];
  for (let v = -GAUGE_RANGE; v <= GAUGE_RANGE; v += 4) {
    ticks.push({ v, y: zeroY - v * GAUGE_PX_PER_CLIMB });
  }
  return {
    m,
    climb: up,
    pivot: [rect[0] + PLUMB_DX, rect[1] + PLUMB_DY],
    bob: [rect[0] + PLUMB_DX, rect[1] + PLUMB_DY + PLUMB_BASE + PLUMB_PER_STEEP * m],
    staff: [[sx, rect[1] + STAFF_TOP], [sx, rect[1] + STAFF_BOTTOM]],
    ticks,
    mark: [sx, zeroY - up * GAUGE_PX_PER_CLIMB],
  };
}

/** The whole ledger into one ink — thirteen strokes in the order the eye reads them: the ruled
 *  frame (borderInk's heavy line and hairline), the plumb with its pivot and bob, the staff,
 *  seven ticks from −12 at the foot up to +12 at the head, and the mark between them. All in
 *  the default group "main". */
export function drawLedger(ink: B.Ink, rect: Rect, p: Pt, thetaDeg: number): void {
  const c = ledgerCut(rect, p, thetaDeg);
  borderInk(ink, [rect[0], rect[1], rect[2], rect[3]]);
  B.stroke(ink, [c.pivot, c.bob], 1.0);
  ink.dot(c.pivot[0], c.pivot[1], 3);
  ink.dot(c.bob[0], c.bob[1], 5);
  B.stroke(ink, c.staff, 0.9, { swell: false });
  const sx = c.staff[0][0];
  for (const t of c.ticks) {
    B.stroke(ink, [[sx, t.y], [sx + TICK_LEN, t.y]], 0.8, { swell: false });
  }
  ink.dot(c.mark[0], c.mark[1], 3.5);
}
```

## The scene — five exact changes to C6's `Scene.tsx`, nothing else touched

**1.** The imports gain the ledger's drawing and the script font — one new line between the
`./model` and `./draw-map` lines, and `writeScript` joins the engine import:

```tsx
import { REACH, START, checkMet, type Seen } from "./checks";
import { WINDOW, climb, contourLevels, f, grad, type Pt } from "./model";
import { drawLedger, ledgerCut } from "./draw-ledger";
import { CONTOUR_STEP, drawBenchmarks, drawContours, drawHachures, PIT, SUMMIT } from "./draw-map";
import { drawStrips } from "./draw-strips";
import { SHEET, fromSheet, toSheet } from "./sheet";
import { B, borderInk, engraveText, FONTS, writeScript } from "@/viz/plate/engine/index.js";
```

(`LAYOUT` is `as const`, so `ledger` is a readonly tuple — it passes straight into
`drawLedger`'s rect parameter. `ledgerCut` joins the import for the draw tail's letters; every
other name was already there from C4/C5/C6.)

**2.** The ledger — inserted directly after C6's strips block (its last line is
`host.overlay.appendChild(stripsLive);`) and before the watching's comment block. Everything
here precedes its first use: both watchers run `recutLedger` below them, registered later:

```tsx
    // The climb ledger: a plumb whose depth reads steepness, and a signed staff whose sliding
    // mark reads the climb along the sighting arm. Every pin move and every arm swing recuts
    // it — the mark rides the arm even on flat ground, where watchArm's gate would skip it —
    // so it lives outside cut(), like the map and strips ink, untouched by an orientation flip.
    // No voice div of its own: C4's two aria-valuetexts already speak steepness (the pin) and
    // the climb (the arm); a third live region would say every keypress twice.
    let ledger = new B.Ink();
    const recutLedger = () => {
      ledger = new B.Ink();
      drawLedger(ledger, LAYOUT.ledger, fromSheet(pin.value), arm.value);
      ledger.build();
    };
```

**3.** One line into `watchPin`, right after C6's `recutStrips(p);` — the pin's move changes
the plumb and the mark's value with it:

```tsx
      const p = fromSheet(w);
      recutStrips(p); // the strips are the pin's own cross-sections — every move redraws them
      recutLedger();  // the plumb and the mark ride the pin too — the arm holds its angle
```

**4.** One line into `watchArm`, before the flat-ground gate — the mark tracks the swing
everywhere, even where nothing visibly moves:

```tsx
    const watchArm = () => {
      recutLedger(); // the mark rides the swing even on flat ground — before the gate below
      const p = fromSheet(pin.value);
      const g = grad(p.x, p.y);
      if (Math.hypot(g[0], g[1]) < 1e-9) return; // flat ground: nothing to swing toward
```

**5.** In `draw`, the ledger joins after C6's partials, and its three sets of letters are
engraved — recomputed from one fresh `ledgerCut` per frame, so every letter stands exactly
where its stroke stands:

```tsx
        ledger.draw(ctx, Infinity); // recut with every pin move and arm swing — whole, never grown
        // The ledger's letters: steepness beside the bob, the staff's scale in chalk script,
        // and the brass rule under it all. One fresh ledgerCut per frame — recomputed like
        // C6's partials, never stale against the ink.
        const lc = ledgerCut(LAYOUT.ledger, fromSheet(pin.value), arm.value);
        engraveText(ctx, lc.m.toFixed(2), lc.bob[0] + 14, lc.bob[1] + 5, { font: FONTS.roman, size: 16, weight: 500, track: 0.06, align: "left" });
        for (const t of lc.ticks) writeScript(ctx, String(t.v), 1660, t.y + 5, { size: 14, align: "left" });
        engraveText(ctx, "along the contour: 0 · across it: the steepness", 1590, 615, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
```

Behaviour checklist:

- **Refit (window resize):** everything above is world units — the board's ink is rebuilt on
  every recut, `borderInk` and all, so an orientation flip leaves the ledger untouched, like
  the map and the strips. C4's caption arithmetic is untouched.
- **Focus leaving mid-gesture:** no gesture is added — the scene's controls remain C4's pin
  and arm. A cut is rebuilt when a value arrives, so a gesture abandoned mid-flight leaves the
  last completed ledger standing; nothing stays held or running.
- **Redraws (`sheet.invalidate()`):** none new from the scene — a pin or arm key-press already
  asks for one inside the control (point.js's `setTarget` emits and invalidates), and the
  spring's frame loop re-emits while it moves, so both watchers hear every change. An arm swing
  now recuts the ledger where C6's strips never did — the mark depends on the arm, the cuts do
  not — and `watchArm`'s recut precedes its gate, so even a flat-ground swing rebuilds.
- The scene never reads `host.pull`, so the stage carries no ruler — unchanged from C4.

C4's five tests and C6's two stay green untouched: no new slider, no new overlay node, the
report keeps its `{ met, notes: [] }` shape, and nothing here moves the pin or the arm. The
ledger's own shape is pinned by `draw-ledger.test.ts`; its composition on the sheet — the
letters against their strokes, the brass rule against the foot — is Part D's eye.

## Tests (copy exactly)

Create `draw-ledger.test.ts` — no jsdom pragma: the engine store builds no Path2D until
`build()`, and nothing here calls it (`count()` and `groups()` never do), so the suite runs in
the default node environment exactly as C6's does. The rect literal is C4's frozen `ledger`;
every reading is the model's own value at a design point, mapped at the pinned geometry.

```ts
// draw-ledger.test.ts — the climb ledger's geometry, pinned against the frozen board and the
// model itself: the plumb hangs where the design hangs it and deepens with steepness, the mark
// rides the signed climb exactly where the arithmetic is exact, the staff's scale reads −12 to
// +12 with zero in the middle, and no arm direction can push the mark off the staff. The
// scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawLedger, ledgerCut } from "./draw-ledger";

const LEDGER: [number, number, number, number] = [1300, 150, 1880, 640]; // C4's frozen LAYOUT.ledger

describe("the climb ledger", () => {
  it("the plumb's pivot and the staff stand where the design places them — exact", () => {
    const c = ledgerCut(LEDGER, { x: -1, y: -0.8 }, 0);
    expect(c.pivot).toEqual([1420, 210]);            // 120 right of the edge, 60 below the top
    expect(c.staff).toEqual([[1640, 240], [1640, 480]]); // x0 + 340; y0 + 90 down to y0 + 330
  });

  it("the plumb hangs deeper with steepness — √18 at the origin, 1.08 on the shoulder", () => {
    const steep = ledgerCut(LEDGER, { x: 0, y: 0 }, 0); // ∇f = [3, −3]: m = √18 ≈ 4.2426…
    expect(steep.m).toBeCloseTo(4.242640687119285, 12);
    expect(steep.bob[0]).toBe(1420);                    // the plumb hangs straight down
    expect(steep.bob[1]).toBeCloseTo(283.154329, 6);    // 210 + 18 + 13·√18
    const flat = ledgerCut(LEDGER, { x: -1, y: -0.8 }, 0); // ∇f = [0, −1.08]: m = 1.08
    expect(flat.m).toBeCloseTo(1.08, 12);
    expect(flat.bob[1]).toBeCloseTo(242.04, 6);         // 210 + 32.04 — the offset keeps a line at m = 0
  });

  it("the mark rides the climb — signed, ten pixels a unit, zero at the staff's middle", () => {
    const east = ledgerCut(LEDGER, { x: 0, y: 0 }, 0); // arm east: climb = ∇f·[1, 0] = 3
    expect(east.climb).toBe(3);                        // exact: axis-aligned against exact doubles
    expect(east.mark).toEqual([1640, 330]);            // 360 − 10·3 — thirty above zero
    const across = ledgerCut(LEDGER, { x: -1, y: -0.8 }, 0); // the arm runs across the needle there
    expect(across.climb).toBe(0);
    expect(across.mark).toEqual([1640, 360]);          // zero — the staff's middle
  });

  it("at (1, 0) the needle points south — θ = ±90 swings the mark to exactly ±3", () => {
    // grad(1, 0) = [0, −3]: gx is an exact zero in doubles, so cos(π/2)'s 6.1e-17 multiplies
    // nothing and −sin(±π/2) = ∓1 exactly — the climb is exact at both quarter turns.
    const up = ledgerCut(LEDGER, { x: 1, y: 0 }, 90);
    expect(up.climb).toBe(3);
    expect(up.mark[1]).toBe(330);
    const down = ledgerCut(LEDGER, { x: 1, y: 0 }, -90);
    expect(down.climb).toBe(-3);
    expect(down.mark[1]).toBe(390);
  });

  it("the staff's scale reads signed — seven ticks, zero in the middle", () => {
    const c = ledgerCut(LEDGER, { x: -1, y: -0.8 }, 0);
    expect(c.ticks.map(t => t.v)).toEqual([-12, -8, -4, 0, 4, 8, 12]);
    expect(c.ticks.map(t => t.y)).toEqual([480, 440, 400, 360, 320, 280, 240]); // 360 − 10·v, exact
  });

  it("the mark never leaves the staff — at any pin and any turn of the arm", () => {
    // The steepest |∇f| in the window is ≈ 11.985 at the corners, inside the ±12 range: the
    // gauge needs no clamp because nothing can overflow it.
    for (const x of [-2.2, -1, 0, 1, 2.2]) {
      for (const y of [-1.45, -1, 0, 1, 1.45]) {
        for (const theta of [0, 90, -90, 180, 45]) {
          const c = ledgerCut(LEDGER, { x, y }, theta);
          expect(Math.abs(c.climb)).toBeLessThanOrEqual(12);
          expect(c.mark[1]).toBeGreaterThanOrEqual(240);
          expect(c.mark[1]).toBeLessThanOrEqual(480);
        }
      }
    }
  });

  it("the whole ledger goes into one ink — thirteen strokes, all in the main group", () => {
    const ink = new B.Ink();
    drawLedger(ink, LEDGER, { x: -1, y: -0.8 }, 0);
    expect(ink.count()).toBe(13); // frame 2, plumb 1, pivot 1, bob 1, staff 1, ticks 7, mark 1
    expect(ink.groups()).toEqual(["main"]);
  });
});
```

Add this one test to `Scene.test.tsx`, inside the describe block, after C6's two strips tests —
the harness (stub context, Path2D stub, reduced motion, `render`, `sliders`, `turn`) is C4's
and is not touched:

```tsx
  it("the ledger adds no voice of its own — C4's two valuetexts are its whole speech", async () => {
    await render();
    turn(sliders()[1], "ArrowRight"); // a swing recuts the ledger behind the scenes, saying nothing aloud
    expect(document.querySelectorAll('[role="slider"]')).toHaveLength(2); // still C4's two controls
    expect(document.querySelector('[class*="ledger"]')).toBeNull();      // no region or figure node of its own
  });
```

Why these numbers: at the origin ∇f = [−3·0² + 3, 3·0² − 3] = [3, −3], so m = √18 ≈
4.242640687119285 and the bob hangs at 210 + (18 + 13√18) = 283.154329; on the shoulder
(−1, −0.8), ∇f = [0, −1.08] — gx exact zero in doubles — so m = 1.08 and the bob stands at
210 + 32.04 = 242.04. The six-decimal pins carry only the truncation of their own literals:
`ledgerCut` returns doubles, and the ink store's float32 noise lives downstream of everything
asserted here. At (1, 0), grad = [−3·1² + 3, 3·0² − 3] = [0, −3] with gx an exact zero — so
cos(π/2) ≈ 6.1e-17 multiplies nothing and −sin(±π/2) = ∓1 exactly; whatever normalisation
`climb` does inside, the climb lands on exactly ±3 over a length that rounds to exactly 1,
which is why those assertions are equalities and not closenesses. The tick heights are exact
integers by construction: zero sits at y0 + (90 + 330)/2 = 360 and ten pixels stand for one
unit of climb, so 360 − 10·v is an integer for every integer v. The ±12 range is the window's
own steepest ground: at the corner (2.2, 1.45), ∇f = [−11.52, 3.3075] and m ≈ 11.985 < 12 —
the deepest bob, 18 + 13·11.985 ≈ 173.8 px below its pivot, centres at ≈ 383.8, far above the
board's foot. Thirteen is the inventory itself: `borderInk` adds exactly two (a heavy ruled
line and a hairline at gap 9), and every line, dot and tick adds one.

## Steps

1. Create `draw-ledger.test.ts` exactly as above. Run it: the suite is red — `./draw-ledger`
   does not exist yet.
2. Create `draw-ledger.ts` with the source above. Run
   `npx vitest run src/viz/calculus/gradients/draw-ledger.test.ts` until green.
3. Apply the five scene edits to `Scene.tsx` — the import lines, the ledger block after the
   strips block, `watchPin`'s one line, `watchArm`'s one line before its gate, and the `draw`
   tail. Run `npx vitest run src/viz/calculus/gradients/Scene.test.tsx` — C4's five tests and
   C6's two are still green untouched: no new slider, no new overlay node, and the report keeps
   its shape.
4. Add the guard test to `Scene.test.tsx` (shown in full above). Run the folder check below —
   every suite green.
5. Then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients

COMMIT: feat(gradients): the climb ledger — plumb depth for steepness, a signed staff for the climb