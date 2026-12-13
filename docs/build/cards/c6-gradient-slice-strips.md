# Card C6: the slice strips — the ground cut through the pin

Owner: qwen. Depends on: C4, C5.

## Goal

Under the map stand two strips side by side: the ground cut along the east–west line
through the pin, and the ground cut along the north–south. Each strip is a cross-section —
a datum at zero height, the ground profile above it, and a notch marking the pin's own place
on the cut, sliding as the pin walks. The slope of each cut at the pin — the two partials —
is engraved at its right end, live with every move. This card creates `draw-strips.ts` (the
pure derivation and cuts) and wires the strips, their slopes and a screen-reader line into
the scene (calculus.md 54–58, 76).

## Read

- `docs/lessons/calculus.md` lines 54–58 — the strips: rects (140, 885)–(670, 990) and
  (690, 885)–(1220, 990); the first cut east–west through the pin, the second north–south;
  each cut's slope at the pin engraved at its right end — the two partials; the pin's place
  marked by a notch that slides as the pin moves. Line 76: both strips are live text.
- `docs/lessons/calculus.md` lines 82–86 — step one: the reader names which strip is which
  axis *from the notches alone* — so no strip carries an axis label on its face; the east
  strip's notch slides when the pin walks east, the north strip's does not.
- `docs/build/cards/c4-gradient-scene-frame.md` lines 131–142 (the frozen `LAYOUT`,
  `as const` — `eastStrip`, `northStrip`), 216–244 (the watching, where C6 recuts) and
  246–294 (`feed`, the every-arrival rewrite, `cut()` and the `draw` tail).
- `docs/build/cards/p9-bayes-tally-board.md` lines 101–108 and 176–205 — the screen-reader
  pattern: one div appended to `host.overlay` at mount, `sr-only` plus a hook class,
  `aria-live="polite"`, text set only when it changes, announced from `feed`. (The kit's
  caption effect owns `notes[0]` — PlateStage.tsx 385–395 — so notes stay `[]`; C4 pinned
  that and this card keeps it.)
- `docs/build/cards/c1-gradient-model.md` lines 49–91 — `WINDOW`, `f`, `grad` the strips
  cut against.

## Files

- Create: `src/viz/calculus/gradients/draw-strips.ts`
- Create: `src/viz/calculus/gradients/draw-strips.test.ts`
- Modify: `src/viz/calculus/gradients/Scene.tsx` (five exact edits below)
- Modify: `src/viz/calculus/gradients/Scene.test.tsx` (two added tests, shown in full)

## Interface

### The pinned design decisions

Every number below is a pin. Both strips share one inner geometry, defined relative to
their rect `[x0, y0, x1, y1]` — east `[140, 885, 670, 990]`, north `[690, 885, 1220, 990]`,
each 530 × 105:

- **The plot area.** The profile spans `x0 + 18` to `x1 − 96` — 416 units wide; the right
  96 belong to the engraved slope. East plots x 158–574, north plots x 708–1124.
- **The datum and the height scale.** The zero-height line sits at the strip's vertical
  centre, `cy = (y0 + y1) / 2 = 937.5`, and heights map at `H_SCALE = 7` px per math unit:
  a cut's ground never leaves the band. Along any slice through the window |f| ≤ 6.048 (the
  east edge at (2.2, 1) reaches it), so profiles stay within ±42.34 px of the datum —
  y ∈ [895.16, 979.84] inside the frame's 885–990 with ten units to spare, at every pin
  position. The scale is fixed, not fitted: a shallow cut lies near-flat and a deep one
  runs tall, honestly.
- **The profile.** `SAMPLES = 121` points — the cut sampled at 120 equal steps across the
  window (east: `f(x, p.y)` for x from −2.2 to 2.2; north: `f(p.x, y)` for y from −1.45 to
  1.45), each mapped to its sheet point. One tapered stroke of width 1.3 — heavier than a
  contour's 0.7 because it is the subject of the strip; the engine's taper and swell give
  it the chisel's bitten middle. Each cut reads with its math coordinate growing left to
  right: west→east on the east strip, south→north on the north — the same orientation as
  the map's own axes.
- **The frame and datum.** A hairline frame around the rect (closed outline, width 1.1,
  `run: 0` so the run-pinch does not thin it) and the datum from plot edge to plot edge at
  width 0.9, `swell: false` — an even reference line under the ground.
- **The notch.** The pin's own place on the cut: a dot on the profile (`ink.dot`, r = 2.2)
  at the pin's coordinate mapped into the plot area, plus a hairline stem of width 0.8,
  `swell: false`, from the datum up to or down to the dot — the height read against zero.
  Both strips' notches sit at the same sheet height, `cy − f(p) · H_SCALE`, because both
  cuts pass through the pin and share its height exactly; the test pins that equality.
- **The engraved slopes.** At each strip's right end: the partial itself, `toFixed(2)` —
  ASCII hyphen for a negative, nothing for a positive, the house form C4's climb uses —
  `FONTS.roman` size 16 weight 500 track 0.06 (P9's annotation style), centred at
  `(x1 − 48, cy + 6)`: east at (622, 943.5), north at (1172, 943.5). Letters on canvas,
  engraved every frame — not cuts, so they are live with the pin. No axis labels: step one's
  check is the notch alone.
- **The voice.** One div appended to `host.overlay` at mount — `className = "sr-only
  plate-strips"`, `aria-live="polite"` — whose text is
  `east-west cut: slope <gx> at the pin; north-south cut: slope <gy> at the pin` with both
  partials `toFixed(2)`. Set only when the words change (P9's rule: identical text is never
  spoken twice), announced from `feed`, so an arm swing that leaves the pin still says
  nothing new.

### `draw-strips.ts`, in full

```ts
// draw-strips.ts — the slice strips: the ground cut along each axis through the pin.
// Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no clock. The scene recuts this
// on every pin move — the strips are the pin's own cross-sections — and engraves the two
// partials at their right ends on canvas every frame.

import { B } from "@/viz/plate/engine/index.js";
import { WINDOW, f, type Pt } from "./model";

/** Heights map at this many sheet pixels per math unit — fixed, never fitted: a shallow cut
 *  lies near-flat. Along any slice through the window |f| ≤ 6.048, so a profile stays
 *  within ±42.34 px of the datum inside the strip's 105-unit band at every pin position. */
export const H_SCALE = 7;
/** The profile spans x0 + 18 to x1 − 96 — 416 units wide; the right 96 hold the slope. */
const INSET_L = 18, INSET_R = 96;
/** The cut sampled at this many points — 120 equal steps across the window. */
const SAMPLES = 121;

type Rect = readonly [number, number, number, number];

/** Where a strip's ground sits in sheet pixels: frame corners, datum ends, profile points,
 *  the notch (the pin's own place) and its stem to the datum. All doubles, all exact — the
 *  engine resamples what it is given, so nothing here leans on landing corners precisely. */
export interface StripCut {
  frame: [number, number][];
  datum: [[number, number], [number, number]];
  profile: [number, number][];
  notch: [number, number];
  stem: [[number, number], [number, number]];
}

/** The plot area of a strip rect: left and right edges of the profile, datum height. */
export function stripPlot(rect: Rect): { x0: number; x1: number; cy: number } {
  return { x0: rect[0] + INSET_L, x1: rect[2] - INSET_R, cy: (rect[1] + rect[3]) / 2 };
}

/** One strip's geometry for a pin at p: axis "x" cuts f(x, p.y) — west to east; axis "y"
 *  cuts f(p.x, y) — south to north. The notch rides the pin's own coordinate at the pin's
 *  own height, so both strips' notches share one sheet y for any p. */
export function stripCut(rect: Rect, p: Pt, axis: "x" | "y"): StripCut {
  const { x0, x1, cy } = stripPlot(rect);
  const span = axis === "x" ? WINDOW.x1 - WINDOW.x0 : WINDOW.y1 - WINDOW.y0;
  const lo = axis === "x" ? WINDOW.x0 : WINDOW.y0;
  const profile: [number, number][] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = lo + span * (i / (SAMPLES - 1));
    const h = axis === "x" ? f(t, p.y) : f(p.x, t);
    profile.push([x0 + (x1 - x0) * (i / (SAMPLES - 1)), cy - h * H_SCALE]);
  }
  const u = axis === "x" ? (p.x - WINDOW.x0) / span : (p.y - WINDOW.y0) / span;
  const notch: [number, number] = [x0 + (x1 - x0) * u, cy - f(p.x, p.y) * H_SCALE];
  return {
    frame: [[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]],
    datum: [[x0, cy], [x1, cy]],
    profile,
    notch,
    stem: [[notch[0], cy], notch],
  };
}

/** Both strips into one ink — five strokes each (frame, datum, profile, stem, dot), added
 *  in that order, east first, all in the default group "main". The scene passes
 *  LAYOUT.eastStrip and LAYOUT.northStrip, as P9 passed LAYOUT.tally to its plank: one
 *  source of truth, no constant written down twice. */
export function drawStrips(ink: B.Ink, p: Pt, east: Rect, north: Rect): void {
  const cuts: [Rect, "x" | "y"][] = [[east, "x"], [north, "y"]];
  for (const [rect, axis] of cuts) {
    const c = stripCut(rect, p, axis);
    B.outline(ink, c.frame, { closed: true, w: 1.1, run: 0 });
    B.stroke(ink, c.datum, 0.9, { swell: false });
    B.stroke(ink, c.profile, 1.3);
    B.stroke(ink, c.stem, 0.8, { swell: false });
    ink.dot(c.notch[0], c.notch[1], 2.2);
  }
}
```

## The scene — five exact changes to C5's `Scene.tsx`, nothing else touched

**1.** The imports gain the strips' drawing — one new line between `draw-map` and `sheet`:

```tsx
import { REACH, START, checkMet, type Seen } from "./checks";
import { WINDOW, climb, contourLevels, f, grad, type Pt } from "./model";
import { CONTOUR_STEP, drawBenchmarks, drawContours, drawHachures, PIT, SUMMIT } from "./draw-map";
import { drawStrips } from "./draw-strips";
import { SHEET, fromSheet, toSheet } from "./sheet";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";
```

(`LAYOUT` is `as const`, so `eastStrip` and `northStrip` are readonly tuples — they pass
straight into `drawStrips`'s rect parameters. No other import changes: `Pt`, `grad` and
`fromSheet` were already there from C4/C5.)

**2.** The strips and their voice — inserted between the bracket listeners' last line
(`arm.proxy.addEventListener("keydown", onBracket);`) and the watching's comment block.
Everything here precedes its first use: `watchPin` runs `recutStrips` below it, `feed`
speaks through `stripsLive` further below.

```tsx
    // The two slice strips and their voice: the ground cut through the pin along each axis.
    // Every pin move recuts them — they are the pin's own cross-sections — so they live
    // outside cut(), like the map ink, and an orientation flip leaves their world
    // coordinates untouched. The div mirrors the engraved slopes for a screen reader:
    // announced when the words change, never re-spoken (P9's rule).
    let strips = new B.Ink();
    const recutStrips = (p: Pt) => {
      strips = new B.Ink();
      drawStrips(strips, p, LAYOUT.eastStrip, LAYOUT.northStrip);
      strips.build();
    };
    const stripsLive = document.createElement("div");
    stripsLive.className = "sr-only plate-strips";
    stripsLive.setAttribute("aria-live", "polite");
    host.overlay.appendChild(stripsLive);
```

**3.** One line into `watchPin`, right after its `const p = fromSheet(w);` — the pin's own
move is the only thing that changes a cut, and the every-arrival rewrite drives the pin too:

```tsx
      const p = fromSheet(w);
      recutStrips(p); // the strips are the pin's own cross-sections — every move redraws them
      if (Math.hypot(p.x - 1, p.y + 1) <= REACH) seen.summit = true;
```

**4.** `feed` gains the voice — in full:

```tsx
    const feed = () => {
      host.report({
        met: checkMet({
          step: host.step,
          controls: { pin: fromSheet(pin.value), theta: arm.value },
          seen,
        }),
        notes: [],
      });
      // The strips' spoken slopes, recomputed on every feed and set only when the words
      // change — an arm swing that leaves the pin still says nothing new.
      const p = fromSheet(pin.value);
      const [gx, gy] = grad(p.x, p.y);
      const words = `east-west cut: slope ${gx.toFixed(2)} at the pin; north-south cut: slope ${gy.toFixed(2)} at the pin`;
      if (stripsLive.textContent !== words) stripsLive.textContent = words;
    };
```

**5.** In `draw`, the strips join after C5's heights, and the two partials are engraved at
the strips' right ends — letters on canvas, live with the pin:

```tsx
        const [px, py] = toSheet(PIT); // (435.17, 260.17) — the pit, upper left
        engraveText(ctx, "-4", px + 14, py + 6, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        strips.draw(ctx, Infinity); // recut with every pin move — drawn whole, never grown
        const wp = fromSheet(pin.value);
        const [gx, gy] = grad(wp.x, wp.y);
        // The partials at the strips' right ends: 48 units left of each strip's edge,
        // 6 below the datum — engraved every frame, so they are live with the pin.
        engraveText(ctx, gx.toFixed(2), 622, 943.5, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        engraveText(ctx, gy.toFixed(2), 1172, 943.5, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
```

Behaviour checklist:

- **Refit (window resize):** everything above is world units — the sheet's own fit carries
  it; the strips hold world coordinates and survive an orientation flip untouched, because
  `cut()` recuts only the border and nothing here places a screen pixel. C4's caption
  arithmetic is untouched.
- **Focus leaving mid-gesture:** no gesture is added — the scene's controls remain C4's pin
  and arm. A cut is rebuilt when a value arrives, so a gesture abandoned mid-flight leaves
  the last completed cut standing; nothing stays held or running.
- **Redraws (`sheet.invalidate()`):** none new from the scene — a pin key-press already asks
  for one inside the control (point.js's `setTarget` emits and invalidates), and the spring's
  frame loop re-emits while it moves, so `watchPin` — and with it `recutStrips` — hears every
  position. An arm swing redraws through the same kit path but never recuts: only `watchPin`
  cuts, and the engraved partials depend on the pin alone.
- The scene never reads `host.pull`, so the stage carries no ruler — unchanged from C4.

C4's five tests stay green untouched: the div is not a slider, the report keeps its
`{ met, notes: [] }` shape, and nothing here moves the pin or the arm. The strips' own shape
is pinned by `draw-strips.test.ts`; their composition on the sheet is Part D's eye.

## Tests (copy exactly)

Create `draw-strips.test.ts` — no jsdom pragma: the engine store builds no Path2D until
`build()`, and nothing here calls it (`count()` and `groups()` never do), so the suite runs in
the default node environment exactly as the engine's own draw tests and C5's do. The rect
literals are C4's frozen `eastStrip`/`northStrip`; every height is the model's own value at a
design point, mapped at the pinned scale of 7.

```ts
// draw-strips.test.ts — the slice strips' geometry, pinned against the frozen rects and the
// model itself: the plot area and datum sit exactly where the design places them, an east cut
// reads west to east across 121 samples, both notches ride the pin's own height, and no cut
// ever leaves its strip's band. The scene's wiring stays pinned by Scene.test.tsx; the
// composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawStrips, stripCut, stripPlot } from "./draw-strips";

const EAST: [number, number, number, number] = [140, 885, 670, 990];
const NORTH: [number, number, number, number] = [690, 885, 1220, 990];

describe("the slice strips", () => {
  it("the plot area and the datum sit where the design places them", () => {
    expect(stripPlot(EAST)).toEqual({ x0: 158, x1: 574, cy: 937.5 });
    expect(stripPlot(NORTH)).toEqual({ x0: 708, x1: 1124, cy: 937.5 });
  });

  it("the frame and the datum are exact — the rect's corners, edge to edge at the centre", () => {
    const e = stripCut(EAST, { x: -1, y: -0.8 }, "x");
    expect(e.frame).toEqual([[140, 885], [670, 885], [670, 990], [140, 990]]);
    expect(e.datum).toEqual([[158, 937.5], [574, 937.5]]);
    const n = stripCut(NORTH, { x: -1, y: -0.8 }, "y");
    expect(n.frame).toEqual([[690, 885], [1220, 885], [1220, 990], [690, 990]]);
    expect(n.datum).toEqual([[708, 937.5], [1124, 937.5]]);
  });

  it("the east cut at the origin reads west to east — 121 samples, ends on the model", () => {
    const c = stripCut(EAST, { x: 0, y: 0 }, "x");
    expect(c.profile).toHaveLength(121);
    // f(−2.2, 0) = 4.048 above the datum; f(2.2, 0) = −4.048 below it; the middle sits on
    // zero height — exactly at the datum's centre of the plot area, to the last bit.
    expect(c.profile[0][0]).toBe(158);
    expect(c.profile[0][1]).toBeCloseTo(909.164, 6);
    expect(c.profile[60]).toEqual([366, 937.5]);
    expect(c.profile[120][0]).toBe(574);
    expect(c.profile[120][1]).toBeCloseTo(965.836, 6);
  });

  it("both notches ride the pin's own height — one sheet y for both strips", () => {
    const p = { x: -1, y: -0.8 }; // step one's shoulder, where f = −0.112
    const e = stripCut(EAST, p, "x"), n = stripCut(NORTH, p, "y");
    expect(e.notch[1]).toBe(n.notch[1]); // the same expression on the same doubles — exact
    expect(e.notch[1]).toBeCloseTo(938.284, 6);
    expect(e.notch[0]).toBeCloseTo(271.454545, 6); // 1.2 of the 4.4 window, from the plot's left
    expect(n.notch[0]).toBeCloseTo(801.241379, 6); // 0.65 of the 2.9 window, from the plot's left
    expect(e.stem).toEqual([[e.notch[0], 937.5], e.notch]); // the stem stands on the datum
  });

  it("no cut ever leaves its strip's band, at any pin in the window", () => {
    for (const x of [-2.2, -1, 0, 1, 2.2]) {
      for (const y of [-1.45, -1, 0, 1, 1.45]) {
        for (const rect of [EAST, NORTH]) {
          const c = stripCut(rect, { x, y }, rect === EAST ? "x" : "y");
          for (const pt of c.profile) {
            expect(pt[1]).toBeGreaterThan(885);
            expect(pt[1]).toBeLessThan(990);
          }
        }
      }
    }
  });

  it("the deepest slices run to the band's honest edge — |f| reaches 6.048", () => {
    const deep = stripCut(EAST, { x: 0, y: 1 }, "x"); // f(x, 1) falls to −6.048 at the east edge
    expect(deep.profile[120][1]).toBeCloseTo(979.836, 6); // 937.5 + 6.048 × 7 — ten units of spare
    const high = stripCut(EAST, { x: 0, y: -1 }, "x"); // f(x, −1) rises to +6.048 at the west edge
    expect(high.profile[0][1]).toBeCloseTo(895.164, 6); // 937.5 − 6.048 × 7
  });

  it("both strips go into one ink — five strokes each, east first, all in the main group", () => {
    const ink = new B.Ink();
    drawStrips(ink, { x: -1, y: -0.8 }, EAST, NORTH);
    expect(ink.count()).toBe(10);
    expect(ink.groups()).toEqual(["main"]);
  });
});
```

Add these two tests to `Scene.test.tsx`, inside the describe block, after the caption test —
the harness (stub context, Path2D stub, reduced motion, `render`, `sliders`, `turn`) is C4's
and is not touched:

```tsx
  it("the strips speak the two partials from their own place under the map", async () => {
    await render();
    const live = document.querySelector<HTMLElement>('[data-layer="overlay"] .plate-strips')!;
    expect(live.getAttribute("aria-live")).toBe("polite");
    // At step one's shoulder (−1, −0.8), ∇f = [0, −1.08]: the east cut runs flat there and
    // the north cut falls at 1.08 — C1's model, spoken.
    expect(live.textContent).toBe("east-west cut: slope 0.00 at the pin; north-south cut: slope -1.08 at the pin");
  });

  it("an arrival rewrites the strips' words; an arm swing does not", async () => {
    await render();
    await render({ step: 2 });
    // One voice, mounted once — arrivals speak through it, they do not add to it.
    expect(document.querySelectorAll(".plate-strips")).toHaveLength(1);
    const live = document.querySelector<HTMLElement>('[data-layer="overlay"] .plate-strips')!;
    // C2's step-3 start stands at (0, −1), where ∇f = [3, 0].
    expect(live.textContent).toBe("east-west cut: slope 3.00 at the pin; north-south cut: slope 0.00 at the pin");
    turn(sliders()[1], "ArrowRight"); // a swing leaves the pin still — nothing new is said
    expect(live.textContent).toBe("east-west cut: slope 3.00 at the pin; north-south cut: slope 0.00 at the pin");
  });
```

Why these numbers: the two spoken partials are C1's ∇f at the design's own start points — at
(−1, −0.8), ∇f = [−3(−1)² + 3, 3(−0.8)² − 3] = [0, −1.08], and at (0, −1), ∇f = [3, 0] — so a
wrong transform or a stale pin shows up as a wrong string, not a vague diff. The profile ends
are the model's own heights at the window's edges mapped at the pinned scale: f(±2.2, 0) =
±4.048 → 937.5 ∓ 28.336. The band's edge is |f|'s true maximum over any slice, 6.048, reached
at the corners (2.2, 1) and (−2.2, −1) → 937.5 ± 42.336, ten units of margin inside the frame
at every pin position — which is why the scale can be fixed and never fitted. The notch-height
identity holds exactly because both strips compute cy − f(p) · H_SCALE from the same doubles;
the six-decimal pins carry only the truncation of their own literals, far below the float32
noise the ink store would introduce downstream.

## Steps

1. Create `draw-strips.test.ts` exactly as above. Run it: the suite is red — `./draw-strips`
   does not exist yet.
2. Create `draw-strips.ts` with the source above. Run
   `npx vitest run src/viz/calculus/gradients/draw-strips.test.ts` until green.
3. Apply the five scene edits to `Scene.tsx` — the import line, the strips block after the
   bracket listeners, `watchPin`'s one line, `feed` in full, and the `draw` tail. Run
   `npx vitest run src/viz/calculus/gradients/Scene.test.tsx` — C4's five tests are still
   green untouched: the div is not a slider, and the report keeps its shape.
4. Add the two tests to `Scene.test.tsx` (shown in full above). Run the folder check below —
   every suite green.
5. Then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients

COMMIT: feat(gradients): the slice strips under the map — cuts through the pin, live slopes