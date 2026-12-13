# Card P67: the transfer wheel — pour the truth into the belief

Owner: qwen. Depends on: P66.

## Goal

Add the brass transfer wheel at the layout's frozen anchor (1500, 760) r 80: a `createDial`
from the top of the rim to its bottom, a cut brass picture with its feed-chute beneath, and
the pour itself — at the stop of the arc the truth row lands in the belief row whole and
the wheel springs home. This raises P61's `poured`, the wheel's own fact, and never touches
`qMoved` or `pNudged`. The card creates `draw-wheel.ts` (pure cuts and constants), makes six
exact changes to the Scene, and extends `Scene.test.tsx` with the wheel's two tests. This is
the last picture card: P68 finishes the slice.

## Read

- `docs/lessons/probability.md` lines 319–322 — the wheel: centre (1500, 760), radius 80,
  "a brass wheel with a feed-chute drawn beneath it; value 0…1, at 1 the wheel pours p's
  shares into q … and springs back to 0. `draw: false`"; the caption anchor (done by P63).
  Lines 324–335 — the Control block: "Turn the transfer wheel to copy the truth row into the
  belief row"; Tab walks ten sacks then the wheel; the wheel announces "pour the truth into
  the belief". Lines 348–352 — step three's challenge: "Pour the truth into the belief with
  the wheel, then nudge one belief sack away." But P61's gate for this step is `poured &&
  pNudged`, and the lesson's own check line says nudge *the truth* ("swaps which row leads
  (nudge p while q follows nothing)"); pNudged is a truth-row fact, wired already by P63's
  truth watcher. This card wires `poured`; the pair meets the step.
- `src/viz/plate/controls/dial.js` in full — the contract this card leans on: keys End → max,
  Home → min, arrows ±step (lines 71–81); the spring emits every frame while moving and snaps
  *silently* below 1e-4 with no emit (lines 84–92); `set(v, instant = true)` defaults to
  **instant** (line 105) — so `set(0, false)` is the spring home; `onChange(fn)` fires once at
  registration (line 106); `aria-valuenow` is `round(v·100)/100`, `valueText(v)` when given
  (lines 57–63); `draw: false` no-ops the built-in mark (lines 110–112) — the scene draws its
  own grip. Validation: `to > from` and `to − from ≤ 2π` — this card's arc spans exactly π.
- `src/viz/plate/controls/point.js` line 91 — `set` also defaults to instant: P63's arrivals
  land whole, and the pour lands the same way. Springs emit every frame while moving; under
  reduced motion every set snaps (line 52).
- `docs/build/cards/p61-entropy-checks.md` — `poured`: "The transfer wheel turned to its stop
  (1) at least once"; step 2's gate is `poured && pNudged`; the pour must never raise a drag
  fact.
- `docs/build/cards/p64-entropy-granary-picture.md` — the static Wash rule: items added at
  mount, painted once and cached, drawn multiply under the ink; the `wash.draw(ctx, Infinity)`
  anchor line this card extends. `docs/build/cards/p66-entropy-chalk-slats.md` — the separate
  `Wash` instance precedent (a new region gets its own instance so pinned items stay untouched)
  and the `gapWash?.draw` anchor.

## Files

- Create: `src/viz/probability/entropy-cross-entropy-kl/draw-wheel.ts`
- Create: `src/viz/probability/entropy-cross-entropy-kl/draw-wheel.test.ts`
- Modify: `src/viz/probability/entropy-cross-entropy-kl/Scene.tsx` (six exact changes below)
- Modify: `src/viz/probability/entropy-cross-entropy-kl/Scene.test.tsx` (one edit, two tests)

## The pinned design decisions

- **The arc runs top to bottom.** `from = −π/2`, `to = π/2`: the grip starts at the top of
  the rim (1500, 680) and ends at its bottom (1500, 840) — sitting *in the chute's mouth* at
  the stop. The pour points where the grain goes; the span is exactly π, inside dial.js's 2π.
- **The pour is a crossing, not a latch.** Crossing 0.99 upward is "turned to its stop":
  the spring approaches 1 asymptotically and dial.js snaps silently below 1e-4 with *no emit*
  at the snap frame — so the crossing must sit just under the stop, where emits still arrive.
  `lastV` moves **before** `pour()` runs: the set-home emit re-enters the watcher mid-pour and
  must not see a stale low value and pour twice.
- **The pour lands whole; the wheel springs home.** The truth row copies into the belief row
  and the q handles move with point.js's default instant `set` — every programmatic write on
  this plate lands whole (P63's arrivals do), and the spring belongs to the reader's hand.
  The guard (`auto`) goes up and down inside one synchronous block, so no frame can count as
  a hand and the jsdom tests prove it: under reduced motion springs are skipped entirely, so
  an animated q row would be an animation window no test can witness. The wheel itself keeps
  its design motion — `set(0, false)` returns it on the spring ("springs back to 0"), snapping
  whole under reduced motion (dial.js line 68).
- **`poured` is raised by the pour itself, before any write** — P61's wheel fact. The guard
  keeps `watchBelief` and `watchTruth` from touching `qMoved` or `pNudged`, and `rowsQ` is
  written by the pour directly (the guarded watchers only feed).
- **Brass is Wash-only** — one static item on its own `Wash` instance (P64's ten-item cloth
  stays pinned and untouched; P66's gap fill set the precedent), the face disc r 73 tucked two
  px inside the inner rim's line at 75, added at mount, never rebuilt, drawn multiply under
  the ink beside the sacks' cloth.
- **The grip is canvas, not ink.** It follows the dial's spring each frame: a ring r 11, a dot
  r 2.5, and a tick from r 14 to r 21 along the radius outward — the crank's grip. Direct ctx
  strokes like dial.js's own mark; no taper trap, because it is not burin work.
- **The chute hangs from the rim's lower arc.** Two open polylines whose top corners land on
  the arc exactly — at y 830, 70 px below centre, the rim spans 1500 ± √1500 ≈ ±38.73, so the
  corners sit at x ≈ 1461.3 and 1538.7 — widening to a flared mouth at y 922: clear of the
  engraved label's baseline (962) and the caption's top (1000). Each wall is ~92 px long, so
  `B.stroke`'s default taper thins both ends cleanly; only strokes shorter than the 16 px
  default would vanish whole — P65's trap.
- **Tab order is the overlay's DOM order**: the wheel is added after the ten sacks, so it is
  the eleventh slider (design lines 330–331), labelled "pour the truth into the belief"
  (line 333) with valuetext "N per cent poured".
### `draw-wheel.ts`, in full

```ts
// draw-wheel.ts — the transfer wheel's picture: a brass handwheel with its feed-chute, cut
// in the engraver's lines. Pure: strokes into a B.Ink and plain geometry — no canvas, no DOM,
// no clock, no spring. The grip that rides the dial is drawn by the scene each frame (it
// follows the spring); the brass face is the scene's Wash under these lines.

import { B } from "@/viz/plate/engine/index.js";

export type Pt = [number, number];

/** The frozen anchor — LAYOUT.wheel: centre and radius, world units. Pinned here too so the
 *  picture and the layout cannot drift apart unnoticed (the test below holds the pair). */
export const WHEEL_C: readonly [number, number] = [1500, 760];
export const WHEEL_R = 80;

/** The rim reads as a band between two circles; the brass face tucks inside the inner rim. */
export const RIM_OUTER = 84;
export const RIM_INNER = 75;
export const FACE_R = RIM_INNER - 2; // the Wash disc: 73, a hair inside the inner rim's line
export const HUB_R = 9;
export const SPOKES = 6;

/** Brass — aged, a shade under the sacks' straw cloth (`#d9a94e`) so the two never read alike. */
export const BRASS = "#ab8a33";

/** The feed-chute hangs from the handle's circle and widens to its mouth below: top corners
 *  computed ON r = WHEEL_R (so they sit on it exactly), the mouth 8 px wider each side. The
 *  mouth at y 922 clears the engraved label's baseline (962) and the caption's top (1000). */
export const CHUTE_TOP_Y = 830;
export const CHUTE_MOUTH_Y = 922;
const MOUTH_FLARE = 8;

/** The engraved label under the wheel, centred on the chute's axis. */
export const LABEL_POS: readonly [number, number] = [1500, 962];

/** A full circle's points — n = 64, the engine's default resolution. */
const circle = (cx: number, cy: number, r: number): Pt[] => B.ellipsePts(cx, cy, r, r);

/** The chute's two walls: each an open polyline from its corner on the handle's circle down
 *  to a flared mouth. ~92 px long — the default taper (16) thins both ends cleanly. */
export function chuteWalls(): [Pt[], Pt[]] {
  const dy = CHUTE_TOP_Y - WHEEL_C[1];                  // 70 below centre
  const dx = Math.sqrt(WHEEL_R * WHEEL_R - dy * dy);    // √(80² − 70²) = √1500 ≈ 38.73
  return [
    [[WHEEL_C[0] - dx, CHUTE_TOP_Y], [WHEEL_C[0] - dx - MOUTH_FLARE, CHUTE_MOUTH_Y]],
    [[WHEEL_C[0] + dx, CHUTE_TOP_Y], [WHEEL_C[0] + dx + MOUTH_FLARE, CHUTE_MOUTH_Y]],
  ];
}

/** The whole wheel picture: chute first so the rim's lines cut over its tops (the chute tucks
 *  under the wheel), then rim band, six spokes, hub and axle. World units, cut once, refit-safe. */
export function drawWheel(ink: B.Ink): void {
  const [cx, cy] = WHEEL_C;
  const [left, right] = chuteWalls();
  B.stroke(ink, left, 1.5);
  B.stroke(ink, right, 1.5);
  B.outline(ink, circle(cx, cy, RIM_OUTER), { w: 1.8, run: 0 });
  B.outline(ink, circle(cx, cy, RIM_INNER), { w: 1.4, run: 0 });
  for (let i = 0; i < SPOKES; i++) {
    const a = (i * Math.PI * 2) / SPOKES;
    B.stroke(ink, [[cx + Math.cos(a) * HUB_R, cy + Math.sin(a) * HUB_R],
                   [cx + Math.cos(a) * RIM_INNER, cy + Math.sin(a) * RIM_INNER]], 1.3);
  }
  B.outline(ink, circle(cx, cy, HUB_R), { w: 1.4, run: 0 });
  ink.dot(cx, cy, 2.4); // the axle
}
```

## The scene — six exact changes to the Scene, nothing else touched

**1.** The imports gain the dial, the palette, and the wheel picture:

```tsx
import { createPoint, createDial } from "@/viz/plate/controls/index.js";
```

```tsx
import { BRASS, FACE_R, LABEL_POS, WHEEL_C, drawWheel } from "./draw-wheel";
import { B, borderInk, engraveText, FONTS, PAL, Wash } from "@/viz/plate/engine/index.js";
```

(`PAL` colours the grip's raw ctx strokes the engine's own ink; `FACE_R`/`WHEEL_C` build the
brass Wash at mount.)

**2.** The inverse of `shareFromY`, at module level right after the `pct` line — the pour needs
it to place a share's y in the belief band:

```tsx
/** Where a share stands in its band — shareFromY turned around. The bands are linear, so the
 *  round trip is exact algebra; float dust lands far under any threshold on this plate. */
const yForShare = (s: number, b: readonly [number, number]) =>
  b[1] - ((s - FLOOR) / (1 - 5 * FLOOR)) * (b[1] - b[0]);
```

**3.** The brass face — inserted after the `recutGap` block, before `feed`. One static item on
its own `Wash` instance (P64's ten-item cloth and P66's gap fill keep theirs): added once at
mount, painted once, never rebuilt.

```tsx
    // The wheel's brass face: one tinted disc tucked inside the inner rim's line, added once,
    // drawn multiply under the ink. Colour is the wheel's metal; the cuts are its picture.
    const brassWash = new Wash({ scale: 1 });
    const face = B.ellipsePts(WHEEL_C[0], WHEEL_C[1], FACE_R, FACE_R);
    brassWash.add({ path: polyPath(face), polys: [face], color: BRASS, alpha: 0.42 });
```

**4.** The wheel and the pour — inserted after the tab-order block (the two `forEach` lines
that add the sacks), before `host.onStep`:

```tsx
    // The transfer wheel: the eleventh slider, after the ten sacks — Tab walks the sacks
    // first, then the wheel (probability.md 330–331). Its arc runs from the top of the rim to
    // its bottom, so at the stop the grip sits in the chute's mouth; the span is exactly π,
    // inside dial.js's 2π. The scene draws its own grip (draw: false) — a crank on the spring.
    const wheel = createDial(host.sheet, {
      centre: [LAYOUT.wheel[0], LAYOUT.wheel[1]],
      radius: LAYOUT.wheel[2],
      min: 0,
      max: 1,
      from: -Math.PI / 2,
      to: Math.PI / 2,
      label: "pour the truth into the belief",
      valueText: (v: number) => `${Math.round(v * 100)} per cent poured`,
      init: 0,
      draw: false,
    });

    // The pour is a RISING crossing of POUR_AT, not a latch. dial.js snaps silently below
    // 1e-4 with no emit at the settle frame, so a crossing at exactly 1 would never be seen —
    // POUR_AT sits just under the stop, where emits still arrive on the spring's approach.
    // lastWheel moves BEFORE pour(), so the set-home re-entry mid-pour cannot see a stale low
    // value and pour twice; the spring-down after reset passes POUR_AT downward and never
    // crosses upward, so it never pours again.
    const POUR_AT = 0.99;
    let lastWheel = 0;
    const pour = () => {
      seen.poured = true;      // the wheel's own fact — raised by the pour itself (P61)
      auto = true;             // hold the guard over every write below: no frame counts a hand
      rowsQ = [...rowsP]; // the truth row lands in the belief row whole — instant, like every
                          // programmatic write on this plate: P63's arrivals land the same way
      for (let i = 0; i < CROPS.length; i++) qHandles[i].set([XS[i], yForShare(rowsP[i], QBAND)]);
      auto = false;            // guard down inside one synchronous block
      wheel.set(0, false);     // the wheel springs home — its design motion (probability.md 321)
      feed();                  // report once: poured true, rows copied, no drag fact raised
    };
    const watchWheel = (v: number) => {
      const crossed = lastWheel < POUR_AT && v >= POUR_AT;
      lastWheel = v;
      if (crossed) pour();
    };
    host.controls.add(wheel);
    wheel.onChange(watchWheel);
```

**5.** `cut` gains the wheel after the gallery slates — world units, cut once, refit-safe:

```tsx
      drawWheel(ink); // the brass transfer wheel and its feed-chute, under the rim's own lines
```

**6.** `draw` gains the brass under the ink, the grip riding the spring, and the label — the
grip after the lettering block, the wash beside the other washes:

```tsx
        brassWash.draw(ctx, Infinity); // the wheel's metal under its cuts — multiply, painted whole
```

```tsx
        engraveText(ctx, "the transfer wheel", LABEL_POS[0], LABEL_POS[1], { font: FONTS.roman, size: 14, track: 0.1 });
        // The crank grip rides the dial's spring — direct ctx strokes like dial.js's own mark,
        // drawn whole each frame; no burin work, so no taper trap.
        const [gx, gy] = wheel.position();
        const ga = Math.atan2(gy - LAYOUT.wheel[1], gx - LAYOUT.wheel[0]);
        ctx.save();
        ctx.strokeStyle = PAL.ink; ctx.fillStyle = PAL.ink; ctx.lineCap = "round";
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(gx, gy, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(gx, gy, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(ga) * 14, gy + Math.sin(ga) * 14);
        ctx.lineTo(gx + Math.cos(ga) * 21, gy + Math.sin(ga) * 21);
        ctx.stroke();
        ctx.restore();
```


## Tests

### `draw-wheel.test.ts`, in full

Create `src/viz/probability/entropy-cross-entropy-kl/draw-wheel.test.ts` — no jsdom pragma:
`drawWheel` is pure maths and `count()` reads the store without building, so the suite runs in
the default node environment (P64's precedent).

```ts
/**
 * draw-wheel — the transfer wheel's picture and its frozen anchor: chute corners exactly on
 * the handle's circle, mouth clear of label and caption, brass a shade under the sacks'
 * cloth, and the whole picture's cut count. Pure: no canvas, no DOM, no clock.
 */
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CLOTH } from "./draw-granary";
import {
  BRASS, CHUTE_MOUTH_Y, CHUTE_TOP_Y, FACE_R, LABEL_POS,
  RIM_INNER, RIM_OUTER, SPOKES, WHEEL_C, WHEEL_R, chuteWalls, drawWheel,
} from "./draw-wheel";

describe("draw-wheel", () => {
  it("anchors to the layout's frozen wheel entry: centre (1500, 760), radius 80", () => {
    // LAYOUT.wheel = [1500, 760, 80] (p63). The picture and the layout are pinned together —
    // if either drifts, this test fails before the plate can show it.
    expect(WHEEL_C).toEqual([1500, 760]);
    expect(WHEEL_R).toBe(80);
    expect(RIM_OUTER).toBeGreaterThan(WHEEL_R); // the rim band straddles the handle's circle
    expect(RIM_INNER).toBeLessThan(WHEEL_R);
    expect(FACE_R).toBeLessThan(RIM_INNER);     // the brass disc tucks inside the inner rim
  });

  it("the chute hangs from the rim and its mouth clears label and caption", () => {
    const [left, right] = chuteWalls();
    for (const wall of [left, right]) {
      const [x, y] = wall[0];
      expect(y).toBe(CHUTE_TOP_Y);
      // the corner lands ON the handle's circle: (x − cx)² + (y − cy)² = r²
      expect(Math.hypot(x - WHEEL_C[0], y - WHEEL_C[1])).toBeCloseTo(WHEEL_R, 9);
    }
    expect(left[0][0]).toBeLessThan(right[0][0]); // the left wall is on the left …
    expect(left[1][0]).toBeLessThan(right[1][0]); // … and flares outward below
    expect(CHUTE_MOUTH_Y).toBeGreaterThan(CHUTE_TOP_Y);  // the chute runs downward
    expect(LABEL_POS[1]).toBeGreaterThan(CHUTE_MOUTH_Y); // the label sits under the mouth
    expect(LABEL_POS[1]).toBeLessThan(1000);             // the caption's top is 1000 (p63)
  });

  it("brass is a shade under the sacks' straw cloth — the two never read alike", () => {
    expect(BRASS).not.toBe(CLOTH);
  });

  it("cuts the whole picture in order: chute, rims, spokes, hub, axle — twelve entries", () => {
    const ink = new B.Ink();
    drawWheel(ink);
    // Two chute walls, two rim outlines, six spokes, the hub outline and the axle dot (dots
    // count — add() takes them like any stroke). Nothing else: the brass face is the scene's
    // Wash, and the grip rides the spring on canvas.
    expect(ink.count()).toBe(2 + 2 + SPOKES + 1 + 1);
  });
});
```

### `Scene.test.tsx` — one edit and two tests

The slider-count line in the first test — `expect(sacks).toHaveLength(10); // no wheel yet — p67 adds it` — becomes:

```tsx
    expect(sacks).toHaveLength(11); // ten sacks, then the transfer wheel (p67)
```

Then two new tests after "a belief sack needs two presses before step one is met":

```tsx
  it("the wheel is the eleventh slider, after the belief row", async () => {
    await render();
    const wheel = sliders()[10];
    expect(wheel.getAttribute("role")).toBe("slider");
    expect(wheel.getAttribute("aria-label")).toBe("pour the truth into the belief");
    expect(wheel.getAttribute("aria-valuemin")).toBe("0");
    expect(wheel.getAttribute("aria-valuemax")).toBe("1");
    expect(wheel.getAttribute("aria-valuenow")).toBe("0");
    expect(wheel.getAttribute("aria-valuetext")).toBe("0 per cent poured");
  });

  it("End pours the truth into the belief whole — and step zero stays unmet", async () => {
    await render();
    // End turns the dial to its stop. Under the reduced-motion mock the spring is skipped, so
    // cur lands at 1 inside this dispatch, and the rising crossing of 0.99 fires the pour
    // synchronously — no animation window a test would have to wait through.
    turn(sliders()[10], "End");
    // The truth row landed in the belief row whole: the five belief valuetexts read the
    // truth row's shares back (the same printer-verified round trips as the first test).
    expect(sliders().slice(5, 10).map((s) => s.getAttribute("aria-valuetext"))).toEqual([
      "wheat, belief: 45 per cent",
      "barley, belief: 25 per cent",
      "oats, belief: 20 per cent",
      "rye, belief: 7 per cent",
      "beans, belief: 3 per cent",
    ]);
    // The wheel springs home inside the pour; its own text returns to zero.
    expect(sliders()[10].getAttribute("aria-valuetext")).toBe("0 per cent poured");
    // The guard holds: step zero's gate is qMoved — a hand on the belief row — and the pour
    // raises no drag fact, so the step stays unmet even with the rows identical.
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });
```

The pour test is the guard's proof: under the reduced-motion mock every set snaps, so End →
cur = 1 → the rising crossing fires inside one `act()` — and if the `auto` guard were missing,
the five handle writes would raise `qMoved` and the step would report met. It must not.


## Why these numbers

- **The arc −π/2 → π/2, exactly π.** The design (lines 319–320) pins centre (1500, 760) and
  radius 80; a top-to-bottom arc puts the grip at (1500, 680) at rest and (1500, 840) at the
  stop — inside the chute's mouth. dial.js validates `to > from` and `to − from ≤ 2π`
  (line 18); π spends half that budget.
- **POUR_AT = 0.99.** The spring approaches its target asymptotically, and dial.js snaps below
  1e-4 *silently* — no emit on the settle frame (lines 89–90). A crossing test at exactly 1
  would never fire on the approach; 0.99 sits under the stop, where emits still arrive. The
  arrow step is 0.04 ((max − min) / 25), so a keyboard reader reaches it by End (max) or
  thirteen presses — either road is "turned to its stop".
- **`lastWheel` moves before `pour()`.** pour calls `wheel.set(0, false)`, which re-enters the
  watcher mid-pour with v = 0; a stale low `lastWheel` would read as a fresh rising crossing
  and pour twice. Updated first, the re-entry sees 1 ≥ POUR_AT and passes through. The
  spring-home after reset crosses POUR_AT downward — a rising-only test never fires on it.
- **FACE_R = RIM_INNER − 2 = 73.** The inner rim's stroke (w 1.4) centres on r 75, covering
  74.3–75.7; the disc ends at 73, leaving a sliver of paper that reads as an engraved groove —
  and the brass paints multiply *under* the ink, so the wheel's cuts always sit on its metal.
- **BRASS `#ab8a33`, a shade under CLOTH `#d9a94e`.** Metal and straw share a hue family; the
  value gap keeps them from reading alike — pinned by the test above.
- **The chute's corners are computed on the circle, not eyeballed.** At y 830 (70 below
  centre), dx = √(80² − 70²) = √1500 ≈ 38.73 → x ≈ 1461.3 / 1538.7: the walls meet the rim's
  arc to a sub-pixel, so no gap or overhang shows at any zoom. The mouth at 922 plus an 8 px
  flare lands above the label's baseline (962 — letters sit above their baseline) and the
  caption's top (1000, LAYOUT.captionBox).
- **The grip is canvas, not ink.** It rides the spring every frame; burin strokes are cut once.
  Direct ctx strokes (ring r 11, dot r 2.5, tick r 14 → 21 along the outward radius) dodge the
  taper trap entirely — this is not engraving work.
- **`draw: false`.** dial.js's own mark (double ring plus four ticks) would fight the cut rim
  and the grip; the design says `draw: false` (line 322), and the scene draws the crank.

## Behaviour checklist

- **The pour never counts a hand.** `auto` goes up over every programmatic write — the rowsQ
  copy and the five `pt.set` calls — and comes down inside one synchronous block. The guarded
  watchers still `feed()`, but raise no flags: step zero stays unmet after a pour (the test
  proves it), and step two needs a real truth-row nudge on top of `poured`.
- **One pour per turn.** Rising crossing only; the set-home re-entry cannot double-pour;
  Home and downward arrows pass POUR_AT going down without firing.
- **`poured` is raised by the pour itself, before any write** — P61's wheel fact; feed() inside
  pour reports it at once.
- **The pour lands whole.** Instant `pt.set` under the guard — the same landing P63's arrivals
  use; the wheel alone keeps its design motion (the spring home, `set(0, false)`).
- **Brass is static.** One item on its own `Wash` instance, added at mount, drawn multiply
  under the ink beside the cloth; P64's ten-item cloth and P66's gap fill stay untouched.
- **The grip follows the spring.** draw() strokes it at `wheel.position()` every frame;
  dial.js invalidates on every setTarget, so the canvas repaints while the wheel moves.
- **Tab order is DOM order:** the wheel is added after the ten sacks — the eleventh slider
  (design lines 330–331), labelled "pour the truth into the belief".
- **Refit:** world units throughout; `cut()` cuts the wheel once per build; nothing reads
  screen pixels.
- The scene never reads `host.pull`; no new listeners in the scene — the dial's keys and
  pointer live inside dial.js.

## Steps

1. Create `draw-wheel.test.ts` exactly as above. Run it: the suite is red — `./draw-wheel`
   does not exist yet.
2. Create `draw-wheel.ts` with the source above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/draw-wheel.test.ts` until green.
3. Apply the six scene changes to `Scene.tsx`.
4. Apply the one edit and two tests to `Scene.test.tsx`. Then run the folder check below —
   every suite green (P60's model, P61's checks, P63's frame, P64's granary, P65's walls,
   P66's slats, P67's wheel).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl

COMMIT: feat(entropy): the transfer wheel — brass dial over its chute; the pour lands the truth row whole into the belief

