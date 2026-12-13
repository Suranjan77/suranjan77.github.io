# Card C5: the hachured hill country — marks, contours, benchmarks

Owner: qwen. Depends on: C4.

## Goal

The map sheet becomes the hill country itself: every foot of ground marked with a short
chisel stroke that points down the fall line and grows heavier where the ground is steep,
contours cut as fine lines joining equal heights at the 0.5 step the checks already walk,
the summit and pit carved as benchmarks with their heights engraved beside them, and the
title *The hill country* set above the sheet. This card creates `sheet.ts` (the one
math-to-sheet transform, moved out of C4's `Scene.tsx` so the figure cards can share it)
and `draw-map.ts` (the pure derivation and cuts), and wires both into the scene's build.
The hill is computed, never sketched — the marks *are* the gradient field drawn as land
(calculus.md 118–122).

## Read

- `docs/lessons/calculus.md` lines 39–45 — the map bullet: sheet (140, 150)–(1220, 860)
  bordered by `borderInk`, hachures aligned with −∇f with weight ∝ |∇f|, contours cut at
  fixed height steps by marching squares on the sampled grid, summit and pit marked with
  carved benchmarks and their heights engraved beside them, title at (680, 125).
- `docs/lessons/calculus.md` lines 106–116 — the honesty pin: smooth closed-form surface,
  exact gradients; contours waver by less than a grid cell where the ground bends hard.
- `docs/build/cards/c1-gradient-model.md` lines 49–91 — the model API C5 draws against:
  `WINDOW`, `f`, `grad`, `contourLevels(step)` (200 × 132 grid, levels strictly inside
  (−4, 4), ascending), `CAP`.
- `docs/build/cards/c4-gradient-scene-frame.md` — C4's `Scene.tsx`: the frozen `LAYOUT`
  (its `map` and `mapTitle` entries are what this card draws against), the inline
  `SHEET`/`toSheet`/`fromSheet` this card moves to `sheet.ts`, and the `cut()` block the
  map ink joins.
- `src/viz/plate/engine/burin.js` lines 159–173 (`Ink.add` — a width ≤ 0.16 breaks the
  line), 336–355 (`outline`/`stroke` — open strokes taper and swell at the ends; `swell:
  false` keeps the middle even), and `docs/build/cards/p9-bayes-tally-board.md` lines
  145–229 — the figure-card pattern: one static `B.Ink` cut once at mount, surviving
  orientation flips untouched.

## Files

- Create: `src/viz/calculus/gradients/sheet.ts`
- Create: `src/viz/calculus/gradients/draw-map.ts`
- Create: `src/viz/calculus/gradients/draw-map.test.ts`
- Modify: `src/viz/calculus/gradients/Scene.tsx` (five exact edits below)

## Interface

### The pinned design decisions

C4 froze the layout and the transform; C5 freezes what is drawn through it. Every number
below is a pin, not a suggestion:

- **The seed grid.** 45 columns by 30 rows: `x = WINDOW.x0 + (WINDOW.x1 − WINDOW.x0)·i/44`
  for i = 0…44, `y = WINDOW.y0 + (WINDOW.y1 − WINDOW.y0)·j/29` for j = 0…29 — a tenth of a
  math unit apart both ways (4.4/44 = 0.1, 2.9/29 = 0.1), endpoints exactly on the window
  edge. 1,350 seeds before any filtering.
- **The mark.** Length `MARK_LEN = 0.09` math units (≈ 22 px on the sheet) along the unit
  fall line −∇f/|∇f|; a segment clipped to the window — clipping only ever shortens it, so
  the direction stays exactly −∇f. A seed whose mark would run off the sheet with less than
  `0.3 · MARK_LEN` of itself left is unmarked.
- **Open country.** A seed with |∇f| ≤ `SKIP = 0.5` carries no mark — ground gentler than
  half a unit of steepness has no meaningful fall line; the four critical points stand in
  open country. On this grid exactly 8 seeds fall to it: x = ±1.0 (the only column with
  |∂f/∂x| ≤ 0.5) paired with y = ±0.95, ±1.05 (the only rows with |∂f/∂y| ≤ 0.5).
- **The weight.** `w = 0.3 + 1.3 · min(|∇f| / 4, 1)` — saturating at a heavy 1.6 where |∇f|
  reaches 4 (the window's steepest country runs past 12). The 0.3 floor belongs to |∇f| = 0,
  which is open country and carries no mark; the lightest mark this grid actually produces
  weighs ≈ 0.51, and even that tapers to a middle average of ≈ 0.24 — comfortably above the
  burin's 0.16 lift, so no mark is silently dropped.
- **The expected count.** 1,350 seeds − 8 open-country − 59 edge run-offs (the whole east
  column i = 44, where the fall line points off-sheet at every row, plus the whole south
  row j = 0, less their one shared corner) = **1,283 marks**. The test recomputes the set
  independently and pins this number; the derivation above is why it is exact.
- **The contours.** Cut from `contourLevels(CONTOUR_STEP)` with `CONTOUR_STEP = 0.5` — the
  same multiples of 0.5 the checks' contour-walk band uses, so what the reader sees is
  exactly what the gate counts: 15 levels, −3.5 … 3.5, each loop stroked as a fine line of
  width `CONTOUR_W = 0.7` with `swell: false` (an even hairline, ends gently feathered by
  the stroke's own taper).
- **The benchmarks.** Summit `{ x: 1, y: −1 }` and pit `{ x: −1, y: 1 }` — the model's own
  critical points, exported as `SUMMIT` and `PIT`. Each stands as a small carved triangle
  (apex 7 above centre, base corners 6 left/right at 5 below, outline width 1.4 with
  `run: 0` so the pinch does not thin it) with a dot at its centre (`ink.dot`, r = 1.6).
  Their heights are engraved beside them on canvas — letters are not cuts: `"4"` and
  `"-4"`, `FONTS.roman` size 16 weight 500 track 0.06, baseline at the glyph's centre
  plus 6 (a 16px line's visual centre rides about six units above its baseline, P9's rule)
  and x at the glyph's centre plus 14 — clear of the triangle's right corner with 8 units.
- **The title.** *The hill country* engraved at `LAYOUT.mapTitle` (680, 125), `FONTS.roman`
  size 20 track 0.06 — P9's house tracking for mixed case; the 0.14 display treatment is
  reserved for capitals like *A THOUSAND HOUSEHOLDS*. The size-30 running head keeps its own
  display treatment at 0.14, exactly as P9 set it ("Bayes' rule").

### `sheet.ts`, in full — the one transform, shared by every figure card

C4 declared `SHEET`, `toSheet` and `fromSheet` inside `Scene.tsx`; the figure modules
cannot import from it (that would pull PlateStage and React into a pure drawing module's
graph, and its node-environment tests with it). They move here unchanged:

```ts
// sheet.ts — the one transform between the math window and the sheet's pixels. The scene
// reads control values through fromSheet; every figure draws through toSheet. One uniform
// scale, height-exact (C1): 710 px over the window's 2.9 math units, centres at the
// sheet's middle — the width remainder (~1.4 px a side) is absorbed invisibly.
import { WINDOW, type Pt } from "./model";

export const SHEET = { cx: 680, cy: 505, scale: 710 / 2.9 } as const; // ≈ 244.83 px per unit

/** Math to sheet: y up in the math, down on the canvas. */
export const toSheet = (p: Pt): [number, number] => [SHEET.cx + p.x * SHEET.scale, SHEET.cy - p.y * SHEET.scale];

/** Sheet to math — the inverse of toSheet, exact for every point the transform produced. */
export const fromSheet = (w: readonly [number, number]): Pt => ({ x: (w[0] - SHEET.cx) / SHEET.scale, y: (SHEET.cy - w[1]) / SHEET.scale });
```

The window's sheet rectangle the clips and the pin's bounds both use: x from 680 − 2.2·scale
≈ 141.38 to 680 + 2.2·scale ≈ 1218.62, y exactly 150 to 860 — C4 already pinned the pin's
bounds to these; nothing here widens them.

### `draw-map.ts`, in full

```ts
// draw-map.ts — the hill country: chisel marks, contour cuts, carved benchmarks.
// Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no clock. The scene cuts this
// once at mount — the map depends on neither the pin, the arm nor the step, so it never
// changes and never recuts.

import { B } from "@/viz/plate/engine/index.js";
import { WINDOW, grad, type Level, type Pt } from "./model";
import { toSheet } from "./sheet";

/** One mark is this long in math units (~22 px on the sheet); clipping only shortens it. */
const MARK_LEN = 0.09;
/** Ground gentler than this steepness shows open country — no fall line worth marking. */
const SKIP = 0.5;

/** Contours are cut at multiples of this height — the same 0.5 band the checks walk, so
 *  what the reader sees is exactly what the gate counts. */
export const CONTOUR_STEP = 0.5;
/** A fine line, well above the burin's 0.16 lift. */
const CONTOUR_W = 0.7;

/** The two carved heights: the model's own critical points. */
export const SUMMIT: Pt = { x: 1, y: -1 };
export const PIT: Pt = { x: -1, y: 1 };

/** One chisel mark: its seed and clipped end in math coordinates, and its weight. */
export interface Hachure { p: Pt; q: Pt; w: number }

// The seed grid: 45 columns by 30 rows, a tenth of a unit apart across the window.
const COLS = 44, ROWS = 29;

/** How far along d from p a mark of length len stays inside the window. For a seed on the
 *  sheet's edge moving off it, this is 0 — the mark never begins. */
function clipLen(p: Pt, d: Pt, len: number): number {
  let t = len;
  const edge = (from: number, dir: number, lo: number, hi: number) => {
    if (Math.abs(dir) < 1e-12) return; // parallel to this axis: never crosses it
    const u = ((dir > 0 ? hi : lo) - from) / dir; // distance to the edge being approached
    if (u <= 0) t = 0;
    else if (u < t) t = u;
  };
  edge(p.x, d.x, WINDOW.x0, WINDOW.x1);
  edge(p.y, d.y, WINDOW.y0, WINDOW.y1);
  return t;
}

/** Every mark on the map, derived: seeds on the grid, direction −∇f exactly, weight with
 *  |∇f|; open country and marks that would run off the sheet are left unmarked. On this
 *  grid the kept count is 1,283 — 1,350 seeds less 8 open-country (x = ±1.0 against
 *  y = ±0.95, ±1.05) less 59 edge run-offs (the east column and the south row, less their
 *  shared corner); draw-map.test.ts pins both the set and the number. */
export function hachures(): Hachure[] {
  const out: Hachure[] = [];
  for (let i = 0; i <= COLS; i++) {
    const x = WINDOW.x0 + (WINDOW.x1 - WINDOW.x0) * (i / COLS);
    for (let j = 0; j <= ROWS; j++) {
      const y = WINDOW.y0 + (WINDOW.y1 - WINDOW.y0) * (j / ROWS);
      const g = grad(x, y);
      const m = Math.hypot(g[0], g[1]);
      if (m <= SKIP) continue; // open country around the four critical points
      const d = { x: -g[0] / m, y: -g[1] / m }; // the fall line, unit length
      const t = clipLen({ x, y }, d, MARK_LEN);
      if (t < 0.3 * MARK_LEN) continue; // the mark would run off the sheet at its seed
      out.push({ p: { x, y }, q: { x: x + d.x * t, y: y + d.y * t }, w: 0.3 + 1.3 * Math.min(m / 4, 1) });
    }
  }
  return out;
}

/** The marks as chisel cuts: one tapered stroke each, group "hill". The stroke's own taper
 *  and swell give every mark the burin's heavier middle and feathered ends. */
export function drawHachures(ink: B.Ink): void {
  ink.group("hill");
  for (const h of hachures()) {
    const [x0, y0] = toSheet(h.p), [x1, y1] = toSheet(h.q);
    B.stroke(ink, [[x0, y0], [x1, y1]], h.w);
  }
}

/** The contours as fine lines: one stroke per loop, group "contour". swell false keeps the
 *  hairline even along its length; only the first and last 16 units feather. */
export function drawContours(ink: B.Ink, levels: Level[]): void {
  ink.group("contour");
  for (const lv of levels) {
    for (const loop of lv.loops) {
      const pts = loop.map(([x, y]) => toSheet({ x, y }));
      if (pts.length < 2) continue;
      B.stroke(ink, pts, CONTOUR_W, { swell: false });
    }
  }
}

/** The benchmark glyph in sheet pixels: apex 7 above the centre, base corners 6 left and
 *  right at 5 below. Exported so the test pins the shape exactly, before the engine's
 *  resampling walks it at 2 px steps. */
export function benchTriangle(at: Pt): [number, number][] {
  const [cx, cy] = toSheet(at);
  return [[cx, cy - 7], [cx - 6, cy + 5], [cx + 6, cy + 5]];
}

/** The two benchmarks: a carved triangle and its centre dot each, group "bench". run 0
 *  switches the run-pinch off (it would thin the small outline); the dot is the engine's own stub. */
export function drawBenchmarks(ink: B.Ink): void {
  ink.group("bench");
  for (const at of [SUMMIT, PIT]) {
    B.outline(ink, benchTriangle(at), { closed: true, w: 1.4, run: 0 });
    const [cx, cy] = toSheet(at);
    ink.dot(cx, cy, 1.6);
  }
}
```

Three engine facts this leans on, all read above. First, an open stroke tapers and swells by
default — that is what makes a mark read as chisel rather than rule — and its ends fall to
near-zero width, where `Ink.add`'s lift (a stroke survives only while some adjacent pair
averages above 0.16) and `_runs`' own per-pair lift feather the ends into nothing. The
weights here clear that bar with room: the lightest mark on this grid weighs ≈ 0.51 and its
tapered middle averages ≈ 0.24; contours at 0.7 taper to ≈ 0.33; the closed triangle keeps
0.9–2.3 (run 0 switches off the run-pinch); the dot is added untapered. Second, `ink.dot(x, y,
r)` is a two-point stub of width 2r with no resampling, so its stored centre is exact to the
float32 the store keeps (≈ 1e-4 px at this size). Third, `outline` resamples at 2 px steps and
never lands every corner of a small shape — the triangle's exact geometry is therefore pinned
through `benchTriangle` in double precision, not through the engine's store.

## The scene — five exact changes to C4's `Scene.tsx`, nothing else touched

**1.** The imports gain the map's drawings and the shared transform, and the model line
gains `contourLevels`:

```tsx
import { REACH, START, checkMet, type Seen } from "./checks";
import { WINDOW, climb, contourLevels, f, grad, type Pt } from "./model";
import { CONTOUR_STEP, drawBenchmarks, drawContours, drawHachures, PIT, SUMMIT } from "./draw-map";
import { SHEET, fromSheet, toSheet } from "./sheet";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";
```

(`SHEET` stays imported — the pin's bounds are computed from it at mount. `Pt` stays
imported — `anchor: Pt | null` in the watching.)

**2.** `LAYOUT` gains `export` — the figure cards draw against it, as P5 established for
Bayes' LAYOUT:

```tsx
export const LAYOUT = {
```

**3.** The three transform declarations go away — they live in `sheet.ts`, unchanged
(C4's `SHEET`, `toSheet`, `fromSheet` block, comment and all, is deleted from the file):

```tsx
// deleted:
/** One uniform scale, height-exact (C1): 710 px over the window's 2.9 math units. */
const SHEET = { cx: 680, cy: 505, scale: 710 / 2.9 } as const; // ≈ 244.83 px per unit

const toSheet = (p: Pt): [number, number] => [SHEET.cx + p.x * SHEET.scale, SHEET.cy - p.y * SHEET.scale];
const fromSheet = (w: readonly [number, number]): Pt => ({ x: (w[0] - SHEET.cx) / SHEET.scale, y: (SHEET.cy - w[1]) / SHEET.scale });
```

**4.** The map ink — inserted between `cut();` and `host.captionBox(...)`. Built once at
mount, outside `cut`, because the map depends on neither the pin, the arm nor the step:
it survives orientation flips untouched, exactly as P9's plank did.

```tsx
    // The hill country: cut once at mount, never recut — the map does not depend on the
    // pin, the arm or the step, so orientation flips leave it untouched.
    const mapInk = new B.Ink();
    drawHachures(mapInk);
    drawContours(mapInk, contourLevels(CONTOUR_STEP));
    drawBenchmarks(mapInk);
    mapInk.build();
```

**5.** In `draw`, the hill country joins the still world after the border, and the title
and the two heights are engraved after the running head — letters on canvas, not cuts:

```tsx
        ink.draw(ctx, Infinity);
        mapInk.draw(ctx, Infinity); // the hill country stands still — cut once at mount
        engraveText(ctx, "Uphill", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        engraveText(ctx, "The hill country", LAYOUT.mapTitle[0], LAYOUT.mapTitle[1], { font: FONTS.roman, size: 20, track: 0.06 });
        const [sx, sy] = toSheet(SUMMIT); // (924.83, 749.83) — the summit, lower right of the sheet
        engraveText(ctx, "4", sx + 14, sy + 6, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        const [px, py] = toSheet(PIT); // (435.17, 260.17) — the pit, upper left
        engraveText(ctx, "-4", px + 14, py + 6, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
```

Behaviour checklist:

- **Refit (window resize):** everything above is world units — the sheet's own fit carries
  it; the map ink holds world coordinates and survives an orientation flip because it is
  built once at mount and `build()` recuts only the border. Nothing here places a screen
  pixel, and C4's caption arithmetic (its test uses its own local scale literal) is
  untouched by the transform moving to `sheet.ts`.
- **Focus leaving mid-gesture:** no gesture is added — the scene's controls remain C4's
  pin and arm, with their handling unchanged.
- **Redraws (`sheet.invalidate()`):** none new. The map depends on neither control value
  nor step, so every existing trigger stands as it was; `mapInk` is drawn at `Infinity`
  on every frame like the border before it.
- The scene never reads `host.pull`, so the stage carries no ruler — unchanged from C4.

C4's `Scene.test.tsx` must stay green untouched: it pins controls, caption and report,
none of which the map touches, and its Path2D stub absorbs the larger build (the marks
bucket into chunks of 160 like any other strokes). The map's own shape is pinned by
`draw-map.test.ts`; its composition on the sheet is Part D's eye.

## Tests (copy exactly)

Create `draw-map.test.ts` — no jsdom pragma: the engine store builds no Path2D until
`build()`, and nothing here calls it, so the suite runs in the default node environment
exactly as the engine's own draw tests do.

```ts
// draw-map.test.ts — the hill country's shape, pinned against the model itself: every mark
// falls downhill at its weight, the grid is complete to the seed, the contours are one fine
// line per loop inside the sheet, and the benchmarks stand on the model's critical points.
// The scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CONTOUR_STEP, SUMMIT, PIT, benchTriangle, drawBenchmarks, drawContours, drawHachures, hachures } from "./draw-map";
import { WINDOW, contourLevels, grad } from "./model";
import { toSheet } from "./sheet";

/** The engine is JS with no type declarations; the test reads the stroke store the way
 *  Ink.build itself does — points, widths and bounding boxes exactly as they were added. */
type StoredStroke = { xy: Float32Array; ws: Float32Array; n: number; bb: number[]; g: string };
const strokesOf = (ink: B.Ink): StoredStroke[] => (ink as unknown as { S: StoredStroke[] }).S;

// The seed grid, regenerated here exactly as draw-map pins it: 45 columns by 30 rows.
const seeds = (): { x: number; y: number; i: number; j: number }[] => {
  const out = [];
  for (let i = 0; i <= 44; i++) {
    const x = WINDOW.x0 + (WINDOW.x1 - WINDOW.x0) * (i / 44);
    for (let j = 0; j <= 29; j++) {
      out.push({ x, y: WINDOW.y0 + (WINDOW.y1 - WINDOW.y0) * (j / 29), i, j });
    }
  }
  return out;
};

describe("the hill country", () => {
  it("every mark falls downhill and weighs with the steepness", () => {
    const marks = hachures();
    for (const h of marks) {
      const g = grad(h.p.x, h.p.y);
      const m = Math.hypot(g[0], g[1]);
      expect(m).toBeGreaterThan(0.5); // open country carries no mark at all
      const ux = -g[0] / m, uy = -g[1] / m; // the unit fall line, −∇f
      const dx = h.q.x - h.p.x, dy = h.q.y - h.p.y;
      expect(Math.abs(ux * dy - uy * dx)).toBeLessThanOrEqual(1e-9); // collinear: clipping only shortens
      expect(dx * ux + dy * uy).toBeGreaterThanOrEqual(0); // and forward, never back
      const len = Math.hypot(dx, dy);
      expect(len).toBeLessThanOrEqual(0.09 + 1e-9); // MARK_LEN, never longer
      expect(len).toBeGreaterThanOrEqual(0.3 * 0.09 - 1e-9); // or skipped outright
      expect(h.w).toBeCloseTo(0.3 + 1.3 * Math.min(m / 4, 1), 12); // the weight formula, exactly
      for (const p of [h.p, h.q]) {
        expect(p.x).toBeGreaterThanOrEqual(WINDOW.x0 - 1e-9);
        expect(p.x).toBeLessThanOrEqual(WINDOW.x1 + 1e-9);
        expect(p.y).toBeGreaterThanOrEqual(WINDOW.y0 - 1e-9);
        expect(p.y).toBeLessThanOrEqual(WINDOW.y1 + 1e-9);
      }
    }
  });

  it("the grid is complete: every steep-enough seed off the runoff edges carries a mark", () => {
    const marks = hachures();
    expect(marks).toHaveLength(1283); // 1,350 seeds − 8 open-country − 59 edge run-offs
    const has = new Set(marks.map(h => `${h.p.x},${h.p.y}`));
    let expected = 0;
    for (const s of seeds()) {
      const g = grad(s.x, s.y);
      const m = Math.hypot(g[0], g[1]);
      // The east column (i = 44) has its fall line pointing off-sheet at every row, and the
      // south row (j = 0) likewise — those seeds' marks never begin. Everything else steep
      // enough keeps a full mark: the grid is 0.1 apart and the mark is 0.09 long, so an
      // interior seed can never reach an edge.
      const kept = m > 0.5 && s.i !== 44 && s.j !== 0;
      if (kept) expected++;
      expect(has.has(`${s.x},${s.y}`)).toBe(kept);
    }
    expect(expected).toBe(1283);
  });

  it("contours are cut as one fine line per loop, inside the sheet", () => {
    const levels = contourLevels(CONTOUR_STEP);
    expect(levels.map(lv => lv.height)).toEqual([-3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
    const ink = new B.Ink();
    drawContours(ink, levels);
    expect(ink.groups()).toEqual(["contour"]);
    const loops = levels.flatMap(lv => lv.loops).filter(l => l.length >= 2).length;
    expect(ink.count("contour")).toBe(loops);
    const s = 710 / 2.9; // the sheet's own scale: the window's sheet rect is 680 ± 2.2·s by 150..860
    for (const st of strokesOf(ink)) {
      // 0.01 of slack: the store keeps points as float32, ≈ 1e-4 px at this size
      expect(st.bb[0]).toBeGreaterThanOrEqual(680 - 2.2 * s - 0.01);
      expect(st.bb[2]).toBeLessThanOrEqual(680 + 2.2 * s + 0.01);
      expect(st.bb[1]).toBeGreaterThanOrEqual(150 - 0.01);
      expect(st.bb[3]).toBeLessThanOrEqual(860 + 0.01);
    }
  });

  it("the benchmarks stand on the summit and the pit", () => {
    expect(SUMMIT).toEqual({ x: 1, y: -1 });
    expect(PIT).toEqual({ x: -1, y: 1 });
    // The glyph's shape, pinned in double precision before the engine resamples it.
    const [sx, sy] = toSheet(SUMMIT), [px, py] = toSheet(PIT); // (924.83, 749.83) and (435.17, 260.17)
    expect(benchTriangle(SUMMIT)).toEqual([
      [expect.closeTo(sx, 9), expect.closeTo(sy - 7, 9)],
      [expect.closeTo(sx - 6, 9), expect.closeTo(sy + 5, 9)],
      [expect.closeTo(sx + 6, 9), expect.closeTo(sy + 5, 9)],
    ]);
    expect(benchTriangle(PIT)).toEqual([
      [expect.closeTo(px, 9), expect.closeTo(py - 7, 9)],
      [expect.closeTo(px - 6, 9), expect.closeTo(py + 5, 9)],
      [expect.closeTo(px + 6, 9), expect.closeTo(py + 5, 9)],
    ]);
    const ink = new B.Ink();
    drawBenchmarks(ink);
    expect(ink.groups()).toEqual(["bench"]);
    expect(ink.count("bench")).toBe(4); // a triangle and its dot at each benchmark
    const all = strokesOf(ink);
    const dots = all.filter(st => st.n === 2); // the stub: two points, no resampling, width 2r = 3.2
    expect(dots).toHaveLength(2);
    for (const d of dots) expect(d.ws[0]).toBeCloseTo(3.2, 9);
    // Float32 storage keeps ≈ 1e-4 px; three decimals is exact to the store.
    const centres = dots.map(st => [(st.xy[0] + st.xy[2]) / 2, st.xy[1]]);
    expect(centres).toContainEqual([expect.closeTo(px, 3), expect.closeTo(py, 3)]);
    expect(centres).toContainEqual([expect.closeTo(sx, 3), expect.closeTo(sy, 3)]);
    const tris = all.filter(st => st.n > 2); // resampled outlines: far more than two points each
    expect(tris).toHaveLength(2);
  });

  it("one ink carries the three groups in the order the scene cuts them", () => {
    const ink = new B.Ink();
    drawHachures(ink);
    drawContours(ink, contourLevels(CONTOUR_STEP));
    drawBenchmarks(ink);
    expect(ink.groups()).toEqual(["hill", "contour", "bench"]); // first-add order: the scene's call order
    expect(ink.count("hill")).toBe(1283);
    expect(ink.count("bench")).toBe(4);
  });
});
```

Why the tolerances sit where they do: the ink store keeps coordinates as float32 — ≈ 1e-4 px at
sheet size — and `outline` resamples shapes in 2 px steps without landing every corner, so the
benchmark centres pin to three decimals, the glyph shape pins exactly through `benchTriangle`
before any resampling, and the contour bounding boxes carry 0.01 of slack (their points are
mathematically inside the window's sheet rect either way).

Why these numbers: the 1,283 is derived, not measured — the east column's fall line points
off-sheet at every row (∂f/∂x = −11.52 there, so −∇f points east from the edge) and the
south row's likewise (∂f/∂y = +3.3075, so −∇f points south), giving 30 + 30 − 1 run-offs;
the open country is exactly the eight seeds where x = ±1.0 meets y = ±0.95, ±1.05, the only
grid points with both partials under 0.5. The benchmark centres are the transform itself —
a wrong `toSheet` or a swapped summit and pit shows up as a wrong coordinate, not a vague
diff. The group-order test pins what the scene's build order produces, so a later card that
schedules cuts against these groups finds them where the comment says.

## Steps

1. Create `sheet.ts` with the source above. In `Scene.tsx`: add the `sheet` import line
   (edit 1's fourth line only), give `LAYOUT` its `export` (edit 2), and delete the inline
   `SHEET`/`toSheet`/`fromSheet` block (edit 3). Run
   `npx vitest run src/viz/calculus/gradients/Scene.test.tsx` — still green: the transform
   moved, it did not change, and C4's caption test carries its own scale literal.
2. Create `draw-map.test.ts` exactly as above. Run it: the suite is red — `./draw-map` does
   not exist yet.
3. Create `draw-map.ts` with the source above. Run
   `npx vitest run src/viz/calculus/gradients/draw-map.test.ts` until green.
4. Finish the scene edits: `contourLevels` on the model import and the `draw-map` import
   line (edit 1), the `mapInk` block between `cut();` and `host.captionBox(...)` (edit 4),
   and the `draw` tail with the map, title and heights (edit 5). Run the full check.
5. Then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients

COMMIT: feat(gradients): the hachured hill country — marks, contours, benchmarks