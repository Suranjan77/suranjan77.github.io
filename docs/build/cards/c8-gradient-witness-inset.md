# Card C8: the contour-crossing witness — a magnifier that squares the right angle

Owner: qwen. Depends on: C4, C5, C6, C7.

## Goal

The lower-right board is the crossing witness: an inset magnifying the map four times round
the pin, where the contour and the needle are drawn large and their right angle is marked with
a carved square, exactly as a surveyor squares a corner (calculus.md 63–65). This card creates
`draw-witness.ts` — the pure cut and draw of the board — and wires it into the scene: recut on
every pin move (the arm never touches it, for the needle is ∇f and not the arm), with the
contour loops computed once at mount and shared by the map and the witness.

## Read

- `docs/lessons/calculus.md` lines 63–65 — the witness: rect (1300, 680)–(1880, 1035); a
  magnified inset of the map round the pin, contour and needle drawn large, the right angle
  between them marked with a carved square. Lines 74–78 — the screen-reader voice names the
  strips and the ledger as live text; the witness is not in that list, and the pin and arm are
  the kit's primitives with `draw: false` while "map, strips, ledger and witness are the
  scene's". Lines 91–94 — step 3: walking the pin along a contour, then across it; the check
  is that "the witness inset's squared corner shows needle and contour at 90°".
- `docs/build/cards/c4-gradient-scene-frame.md` lines 131–142 (the frozen `LAYOUT` —
  `witness: [1300, 680, 1880, 1035]`) and 144–148 (SHEET and the sheet's convention: math y
  runs up, screen y runs down — a math direction (dx, dy) draws as [dx, −dy]).
- `docs/build/cards/c5-gradient-map-sheet.md` lines 73–76 and 198–209 — the contours: cut from
  `contourLevels(CONTOUR_STEP)` with `CONTOUR_STEP = 0.5`, weight `CONTOUR_W = 0.7` with
  `swell: false`, group `"contour"`; each loop is a list of `[x, y]` math pairs
  (`loop.map(([x, y]) => …)`). CONTOUR_W is module-private in `draw-map.ts`, so the witness
  mirrors the number with a comment rather than importing it.
- `docs/build/cards/c1-gradient-model.md` lines 72–86 — `Level { id, height, loops }` and
  `contourLevels(step)`: marching squares over the pinned 200 × 132 grid of WINDOW, levels the
  multiples of step strictly inside (−4, 4), ascending. Height 0 is one of them — and f(0, 0)
  is exactly 0, so at the origin the witness always straddles a contour: the step-3 state by
  construction.
- `docs/build/cards/c7-gradient-climb-ledger.md` lines 190–281 — the scene edits C8 stacks
  onto: the ledger block's last line, `watchPin`'s recut chain, and the `draw` tail; plus its
  reasoning for keeping recuts outside `cut()` and adding no third live region.
- `src/viz/plate/engine/burin.js` lines 160–175 and 243 — `Ink`: `group(name)` is a sticky,
  re-enterable setter and `groups()` reports first-appearance order; strokes of width ≤ 0.16
  are skipped by `add()`; `count()`/`groups()` read the store without building, so the tests
  need no jsdom.

## Files

- Create: `src/viz/calculus/gradients/draw-witness.ts`
- Create: `src/viz/calculus/gradients/draw-witness.test.ts`
- Modify: `src/viz/calculus/gradients/Scene.tsx` (five exact edits below)

## Interface

### The pinned design decisions

Every number below is a pin. The board is C4's frozen `LAYOUT.witness`, `[1300, 680, 1880,
1035]` — 580 wide by 355 tall:

- **The frame.** `borderInk(ink, rect)` — the plate house's ruled board: a heavy line at width
  2.4 and a hairline nine units inside it. Two strokes, like every other board, group "main".
- **The magnification.** Four times the map's scale: `SHEET.scale × 4 ≈ 979.31` px per math
  unit — an exact double, since four is a power of two. The patch therefore shows ≈ 0.592 ×
  0.362 units round the pin: mid-slope contour spacing (≈ 0.13 units where |∇f| ≈ 3.75) fits
  with room to spare, and several contours cross at once — at the origin, levels 0, ±0.5 all
  reach into the patch, so the needle is seen crossing more than one line at the same right
  angle. The magnification ties to the sheet's own scale: the inset is literally the map,
  larger — one source of truth, as C7 tied its staff to the frozen rect.
- **The centre.** The patch centres on the board's middle every recut:
  `((rect[0]+rect[2])/2, (rect[1]+rect[3])/2)` = (1590, 857.5), exact in doubles. Wherever the
  pin walks, the crossing it stands on sits at the centre of the glass.
- **The needle — fixed lengths, capped by design.** Head 90 px along ∇f and tail 45 px down the
  fall line, one stroke of width 2.0 through the centre: math direction (gx, gy) draws in
  screen coordinates as [gx/m, −gy/m] under the sheet's y-flip. Fixed lengths because the
  witness's job is the right angle, not magnitude — steepness lives on the map's hachures and
  the ledger's plumb, and the compass's capped needle (C9) is the map's story. At the benchmarks
  the direction is exact: at the origin ∇f = [3, −3], so the screen direction is [3, 3]/m —
  the same double in both components, which is why the tests can pin symmetries as equalities.
- **The carved square.** A surveyor's corner mark straddling the crossing: side 26 px, one
  polyline stroke of width 1.0 `swell: false` through the corners `centre + a·û`,
  `centre + a·(û + t)`, `centre + a·t` — two sides meeting at the far corner, with `t = [ûy,
  −ux]` the needle turned a quarter turn (the contour's tangent direction). The rule is
  deterministic at every pin: the same quadrant relative to the needle everywhere. At the
  origin û and t are equal-and-opposite in y, so the far corner sits at exactly the centre's
  height — an exact-double pin the tests hold.
- **The contours.** The same static loops the map draws — `contourLevels(CONTOUR_STEP)` computed
  once at mount, never recomputed: each `[x, y]` pair transforms under the magnification about
  the pin and each segment is clipped to the board (Liangarsky–Barsky, per axis, parallel-and-
  outside rejected). The weight mirrors C5's `CONTOUR_W = 0.7` with `swell: false`, and the
  strokes take the map's group `"contour"` — the inset's lines are the map's lines, only larger.
- **Flat ground draws no needle.** Where m < 1e-9 there is no uphill direction to point at —
  at the summit (1, −1) and pit (−1, 1) ∇f is exactly [0, 0] in doubles — so `needle` and
  `square` are null and only the frame and any crossing contours are drawn. A zero-direction
  stroke would be a lie; the board stays honest about flat country.
- **No voice div of its own.** The design's screen-reader list (calculus.md 74–76) names the
  strips and the ledger as live text — the witness is not in it, and its speech is the square
  itself: C4's two `aria-valuetext`s already carry every figure aloud, and C7's guard test
  pins that no third node ever joins the overlay. The scene adds nothing here but ink.
- **The ink.** Frame 2 ("main"), then the clipped contour strokes (group "contour"), then the
  needle and the square back in "main" — `groups()` is therefore `["main", "contour"]`, in
  first-appearance order. The contour count varies with the ground — marching squares' own
  output, not hand-computable — so the tests pin the four fixed strokes' geometry exactly and
  the ink's shape structurally (≥ 5 strokes at the origin), as C5 pinned the hachure set but
  never the contour total.

### `draw-witness.ts`, in full

```ts
// draw-witness.ts — the contour-crossing witness: an inset magnifying the map four times round
// the pin, contour and needle drawn large, their right angle squared with a carved corner mark
// exactly as a surveyor squares a corner. Pure: maths in, strokes into a B.Ink; no canvas, no
// DOM, no clock. The scene recuts it on every pin move — the arm never touches this board, for
// the needle is ∇f and not the arm — clipping the map's own static contour loops, never
// recomputing them.

import { B, borderInk } from "@/viz/plate/engine/index.js";
import { grad, type Level, type Pt } from "./model";
import { SHEET } from "./sheet";

/** Four times the map's scale — an exact double, four being a power of two. The patch shows
 *  ≈ 0.592 × 0.362 units round the pin: mid-slope contour spacing (≈ 0.13 units where
 *  |∇f| ≈ 3.75) fits with room to spare, and at the origin levels 0 and ±0.5 all cross. */
const WIT_MAG = 4;
/** The needle's fixed lengths in pixels — head uphill along ∇f, tail down the fall line. Fixed
 *  by design: the witness's job is the right angle, not magnitude; steepness lives on the
 *  map's hachures and the ledger's plumb. */
const HEAD_LEN = 90;
const TAIL_LEN = 45;
/** The square's side in pixels — the surveyor's corner mark straddling the crossing. */
const SIDE = 26;
/** Mirrors C5's contour weight (CONTOUR_W = 0.7, swell false) so the inset's lines are the
 *  map's lines, only larger. CONTOUR_W is module-private in draw-map.ts, hence mirrored. */
const CONTOUR_W = 0.7;
/** Below this steepness there is no uphill direction to point at: on flat ground — where ∇f is
 *  exactly [0, 0] at the summit and pit — the needle and its square are not drawn. */
const FLAT = 1e-9;

type Rect = readonly [number, number, number, number];

/** The witness's geometry for a pin at p: the patch's centre and scale, the needle's tail and
 *  head in screen coordinates (null on flat ground), the square's three corners (likewise),
 *  and every contour segment clipped to the board. All doubles — the centre alone is exact by
 *  construction (1590, 857.5 for the frozen rect). */
export interface WitnessCut {
  center: [number, number];
  /** Pixels per math unit — SHEET.scale × WIT_MAG, exactly. */
  scale: number;
  /** Tail first, head second; null where there is no uphill to point at. */
  needle: [[number, number], [number, number]] | null;
  /** Three corners: near-along-needle, far corner, near-along-tangent. Null with the needle. */
  square: [[number, number], [number, number], [number, number]] | null;
  /** Clipped segments of the map's contour loops, screen coordinates. */
  contours: [number, number][][];
}

/** Clip one segment to the rect (Liangarsky–Barsky): per-axis slab in, t-range narrowed,
 *  parallel-and-outside rejected. Endpoints land on the boundary within float noise — the
 *  tests allow a micron of slack, never more. */
function clipSeg(a: readonly [number, number], b: readonly [number, number], r: Rect): [number, number][] | null {
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  for (let axis = 0; axis < 2; axis++) {
    const p0 = axis === 0 ? a[0] : a[1];
    const d = axis === 0 ? dx : dy;
    const lo = axis === 0 ? r[0] : r[1];
    const hi = axis === 0 ? r[2] : r[3];
    if (d === 0) {
      if (p0 < lo || p0 > hi) return null; // parallel to this slab and outside it
      continue;
    }
    let tA = (lo - p0) / d;
    let tB = (hi - p0) / d;
    if (tA > tB) [tA, tB] = [tB, tA];
    t0 = Math.max(t0, tA);
    t1 = Math.min(t1, tB);
    if (t0 > t1) return null;
  }
  return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]];
}

/** One witness: the patch centres on the board's middle, the needle runs through it along
 *  ∇f's screen direction (the sheet's y-flip: [gx, −gy]/m), the square straddles the crossing
 *  with its tangent t = [ûy, −ûx] a deterministic quarter-turn from the needle, and the map's
 *  static contour loops are transformed about the pin and clipped to the board. */
export function witnessCut(rect: Rect, p: Pt, levels: Level[]): WitnessCut {
  const g = grad(p.x, p.y);
  const m = Math.hypot(g[0], g[1]);
  const center: [number, number] = [(rect[0] + rect[2]) / 2, (rect[1] + rect[3]) / 2];
  const scale = SHEET.scale * WIT_MAG;
  let needle: WitnessCut["needle"] = null;
  let square: WitnessCut["square"] = null;
  if (m >= FLAT) {
    const ux = g[0] / m;
    const uy = -g[1] / m; // the sheet's convention: math y up, screen y down
    needle = [
      [center[0] - TAIL_LEN * ux, center[1] - TAIL_LEN * uy],
      [center[0] + HEAD_LEN * ux, center[1] + HEAD_LEN * uy],
    ];
    const tx = uy;
    const ty = -ux;
    square = [
      [center[0] + SIDE * ux, center[1] + SIDE * uy],
      [center[0] + SIDE * (ux + tx), center[1] + SIDE * (uy + ty)],
      [center[0] + SIDE * tx, center[1] + SIDE * ty],
    ];
  }
  const contours: [number, number][][] = [];
  for (const level of levels) {
    for (const loop of level.loops) {
      for (let i = 0; i + 1 < loop.length; i++) {
        const a: [number, number] = [center[0] + (loop[i][0] - p.x) * scale, center[1] - (loop[i][1] - p.y) * scale];
        const b: [number, number] = [center[0] + (loop[i + 1][0] - p.x) * scale, center[1] - (loop[i + 1][1] - p.y) * scale];
        const seg = clipSeg(a, b, rect);
        if (seg) contours.push(seg);
      }
    }
  }
  return { center, scale, needle, square, contours };
}

/** The whole witness into one ink: the ruled frame, the clipped contours at the map's own
 *  weight in the map's own group, then the needle and the square back in "main" — the square
 *  last so its mark sits crisp on the crossing. groups() is ["main", "contour"], in
 *  first-appearance order; the contour count varies with the ground, the other four strokes
 *  are the fixed ones (frame 2, needle 1, square 1). */
export function drawWitness(ink: B.Ink, rect: Rect, p: Pt, levels: Level[]): void {
  const c = witnessCut(rect, p, levels);
  borderInk(ink, [rect[0], rect[1], rect[2], rect[3]]);
  ink.group("contour");
  for (const seg of c.contours) B.stroke(ink, seg, CONTOUR_W, { swell: false });
  ink.group("main");
  if (c.needle) B.stroke(ink, c.needle, 2.0);
  if (c.square) B.stroke(ink, c.square, 1.0, { swell: false });
}
```

## The scene — five exact changes to C7's `Scene.tsx`, nothing else touched

**1.** The imports gain the witness's drawing — one new line between `draw-strips` and `sheet`:

```tsx
import { REACH, START, checkMet, type Seen } from "./checks";
import { WINDOW, climb, contourLevels, f, grad, type Pt } from "./model";
import { drawLedger, ledgerCut } from "./draw-ledger";
import { CONTOUR_STEP, drawBenchmarks, drawContours, drawHachures, PIT, SUMMIT } from "./draw-map";
import { drawStrips } from "./draw-strips";
import { drawWitness } from "./draw-witness";
import { SHEET, fromSheet, toSheet } from "./sheet";
import { B, borderInk, engraveText, FONTS, writeScript } from "@/viz/plate/engine/index.js";
```

(`contourLevels` and `CONTOUR_STEP` were already there from C5; every other name stands as C7
left it. `LAYOUT.witness` is an `as const` readonly tuple — it passes straight into
`drawWitness`'s rect parameter, one source of truth as everywhere else.)

**2.** The contours hoisted and the witness — inserted directly after C7's ledger block (its
last line is the closing `};` of `recutLedger`) and before the watching's comment block.
Everything here precedes its first use: `watchPin` runs `recutWitness` below it, and the
mapInk block further down draws from the same `levels`. The hoist matters — marching squares
over the whole window is ~400k evaluations of f per call; computing it once at mount keeps
every pin-move recut to transform-and-clip:

```tsx
    // The hill country's contours, computed once: the map below draws them whole at mount and
    // the witness clips from these same static loops on every pin move. Ground does not change
    // under a walk — one computation feeds both boards.
    const levels = contourLevels(CONTOUR_STEP);

    // The contour-crossing witness: a magnified inset round the pin, contour and needle drawn
    // large, their right angle squared like a surveyor's corner mark. Only the pin recuts it —
    // the arm swings change nothing here, for the needle is ∇f and not the arm — so it lives
    // outside cut(), like the map, strips and ledger ink. No voice div: the design's live-text
    // list names the strips and the ledger (calculus.md 76), and C4's two valuetexts already
    // speak every figure aloud.
    let witness = new B.Ink();
    const recutWitness = () => {
      witness = new B.Ink();
      drawWitness(witness, LAYOUT.witness, fromSheet(pin.value), levels);
      witness.build();
    };
```

**3.** The mapInk block's contour line draws from the hoisted loops — C5's call loses its
inline `contourLevels(CONTOUR_STEP)`:

```tsx
    const mapInk = new B.Ink();
    drawHachures(mapInk);
    drawContours(mapInk, levels); // the same static loops the witness clips from
    drawBenchmarks(mapInk);
    mapInk.build();
```

**4.** One line into `watchPin`, right after C7's `recutLedger();` — the magnifier follows the
pin, its patch centring on it:

```tsx
      const p = fromSheet(w);
      recutStrips(p); // the strips are the pin's own cross-sections — every move redraws them
      recutLedger();  // the plumb and the mark ride the pin too — the arm holds its angle
      recutWitness(); // the magnifier centres on the pin — the crossing it stands on comes to glass
```

**5.** In `draw`, the witness joins after C7's brass rule, with its title engraved inside the
frame's head — letters on canvas, static text at a fixed world point:

```tsx
        witness.draw(ctx, Infinity); // recut with every pin move — the magnifier follows the pin
        engraveText(ctx, "The right angle", 1590, 715, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
```

Behaviour checklist:

- **Refit (window resize):** everything above is world units — the board's ink is rebuilt on
  every recut, `borderInk` and the clipped contours alike, so an orientation flip leaves the
  witness untouched, like the map, strips and ledger. C4's caption arithmetic is untouched.
- **Focus leaving mid-gesture:** no gesture is added — the scene's controls remain C4's pin and
  arm. A cut is rebuilt when a value arrives, so a gesture abandoned mid-flight leaves the last
  completed witness standing; nothing stays held or running.
- **Redraws (`sheet.invalidate()`):** none new from the scene — the pin's key-press already asks
  for one inside the control and the spring's frame loop re-emits while it moves, so
  `watchPin` — and with it `recutWitness` — hears every position. An arm swing redraws through
  the kit but never recuts the witness: the needle is ∇f, not the arm, and `watchArm` is not
  touched by this card at all.
- The scene never reads `host.pull`, so the stage carries no ruler — unchanged from C4.

C4's five tests, C6's two and C7's guard stay green untouched: no new slider, no new overlay
node, the report keeps its `{ met, notes: [] }` shape, and nothing here moves the pin or the
arm. `Scene.test.tsx` gains no test — the witness adds no node and no control, and C7's guard
already pins that the overlay carries exactly C4's live region and C6's strips div. The
witness's own shape is pinned by `draw-witness.test.ts`; its composition on the sheet — the
square against the crossing, the title against the frame's head — is Part D's eye.

## Tests (copy exactly)

Create `draw-witness.test.ts` — no jsdom pragma: `witnessCut` is pure maths and `count()`/
`groups()` read the ink store without building it, so the suite runs in the default node
environment exactly as C6's and C7's do. The rect literal is C4's frozen `witness`; the levels
are the model's own static contours, computed once for the suite; every reading is the
geometry at a design point where the arithmetic is exact or near-exact.

```ts
// draw-witness.test.ts — the witness inset's geometry, pinned against the frozen board and the
// model itself: the patch centres on the board's middle at four times the map's scale, the
// needle runs its fixed lengths exactly where ∇f is exact, the square stands dead true at the
// crossing, flat ground draws no needle, and every clipped contour stroke stays on the board.
// The scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet — the title
// against the frame's head, the square against the crossing — is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CONTOUR_STEP } from "./draw-map";
import { contourLevels } from "./model";
import { SHEET } from "./sheet";
import { drawWitness, witnessCut } from "./draw-witness";

const WITNESS: [number, number, number, number] = [1300, 680, 1880, 1035]; // C4's frozen LAYOUT.witness
const LEVELS = contourLevels(CONTOUR_STEP); // the static hill country — the map's own loops

describe("the contour-crossing witness", () => {
  it("the patch centres on the board's middle, magnified four times the map", () => {
    const c = witnessCut(WITNESS, { x: -1, y: -0.8 }, LEVELS);
    expect(c.center).toEqual([1590, 857.5]); // exact in doubles for the frozen rect
    expect(c.scale).toBe(SHEET.scale * 4);   // four is a power of two — the double is exact
  });

  it("at the origin the needle points uphill exactly — head 90, tail 45", () => {
    const c = witnessCut(WITNESS, { x: 0, y: 0 }, LEVELS); // ∇f = [3, −3]: screen direction [3, 3]/m
    const [tail, head] = c.needle!;
    // The two components of the screen direction are the same double (∇f's components are
    // equal and opposite), so the head's offsets from the centre are equal to within the
    // float noise of the centre subtraction — closeness at nine decimals, not equality.
    expect((head[0] - c.center[0]) - (head[1] - c.center[1])).toBeCloseTo(0, 9);
    expect(Math.hypot(head[0] - c.center[0], head[1] - c.center[1])).toBeCloseTo(90, 9);
    expect(Math.hypot(c.center[0] - tail[0], c.center[1] - tail[1])).toBeCloseTo(45, 9);
    // The literals: 90/√2 = 63.639610307…, 45/√2 = 31.819805153…
    expect(head[0]).toBeCloseTo(1653.639610307, 6);
    expect(head[1]).toBeCloseTo(921.139610307, 6);
    expect(tail[0]).toBeCloseTo(1558.180194847, 6);
    expect(tail[1]).toBeCloseTo(825.680194847, 6);
  });

  it("the square straddles the crossing — sides of 26, the corner dead true", () => {
    const c = witnessCut(WITNESS, { x: 0, y: 0 }, LEVELS);
    const [q1, q2, q3] = c.square!;
    expect(q1[0]).toBeCloseTo(1608.384776311, 6); // centre + 26·û — 26/√2 = 18.3847763109…
    expect(q1[1]).toBeCloseTo(875.884776311, 6);
    expect(q2[0]).toBeCloseTo(1626.769552622, 6); // centre + 26·(û + t) — the far corner
    // The one true equality: at the origin û and t are equal and opposite in y, so the far
    // corner's offset is SIDE · 0 exactly and its height is the centre's height exactly.
    expect(q2[1]).toBe(857.5);
    expect(q3[1]).toBeCloseTo(839.115223689, 6);
    // Dead square: the two sides from the centre are perpendicular — their dot product
    // cancels to the float noise of the centre subtraction (~4e-12), never more.
    expect((q1[0] - c.center[0]) * (q3[0] - c.center[0]) + (q1[1] - c.center[1]) * (q3[1] - c.center[1])).toBeCloseTo(0, 9);
    expect(Math.hypot(q1[0] - c.center[0], q1[1] - c.center[1])).toBeCloseTo(26, 9);
    expect(Math.hypot(q2[0] - q1[0], q2[1] - q1[1])).toBeCloseTo(26, 9);
  });

  it("flat ground has no uphill — the needle and its square are not drawn", () => {
    const c = witnessCut(WITNESS, { x: 1, y: -1 }, LEVELS); // the summit: ∇f = [0, 0] exactly
    expect(c.needle).toBeNull();
    expect(c.square).toBeNull();
    expect(c.center).toEqual([1590, 857.5]); // the glass still centres — on nothing in particular
  });

  it("every contour stroke stays on the board — and at the origin some cross", () => {
    const c = witnessCut(WITNESS, { x: 0, y: 0 }, LEVELS); // f(0, 0) = 0 exactly: level 0 crosses
    expect(c.contours.length).toBeGreaterThan(0);
    for (const seg of c.contours) {
      expect(seg).toHaveLength(2);
      for (const [x, y] of seg) {
        // Clipped endpoints ride the boundary within float noise — a micron of slack, never more.
        expect(x).toBeGreaterThanOrEqual(1300 - 1e-6);
        expect(x).toBeLessThanOrEqual(1880 + 1e-6);
        expect(y).toBeGreaterThanOrEqual(680 - 1e-6);
        expect(y).toBeLessThanOrEqual(1035 + 1e-6);
      }
    }
  });

  it("the ink carries frame, contours, needle and square — groups in first-appearance order", () => {
    const ink = new B.Ink();
    drawWitness(ink, WITNESS, { x: 0, y: 0 }, LEVELS);
    expect(ink.groups()).toEqual(["main", "contour"]); // frame first; contours take the map's group
    expect(ink.count()).toBeGreaterThanOrEqual(5);     // frame 2 + needle 1 + square 1 + ≥ 1 contour
  });
});
```

Why these numbers: at the origin ∇f = [−3·0² + 3, 3·0² − 3] = [3, −3] exactly, so the screen
direction under the sheet's y-flip is [3, 3]/m — both components computed by the same
expression, hence the same double; the head's and tail's offsets from the centre are then equal
to within the rounding of subtracting the centre back off (≤ ~1e-13), which is why the symmetry
is a nine-decimal closeness and the literals carry seven decimals of 90/√2 = 63.639610307… and
45/√2 = 31.819805153…. The square's side offsets are 26/√2 = 18.3847763109…; its far corner's
height is the one exact equality on the board — at the origin the tangent t = [ûy, −ûx] cancels
û's y exactly (the same double added to its own negation), so `SIDE · 0` is exact zero and the
corner sits at exactly 857.5. The dead-square dot product cancels mathematically but carries the
centre-subtraction noise (~4e-12), hence nine decimals; the side lengths carry û's own unit-ness
to within 1e-16 plus that noise, far inside nine decimals. At the summit (1, −1) the gradient is
[−3 + 3, 3 − 3] = [0, 0] in exact doubles — the flat gate fires with room to spare — and no
contour reaches the patch there: level 3.5 stands ≈ 0.41 units from the summit (f ≈ 4 − 3r²
near the peak), beyond the patch's ≈ 0.35 half-diagonal, so the board draws only its frame. At
the origin f(0, 0) = 0 exactly and 0 is a multiple of 0.5 strictly inside (−4, 4), so level 0
exists; its loop passes within half a grid cell (≈ 0.016 units ≈ 15 px at ×4) of the pin —
inside the board whatever the chaining resolves to — so at least one clipped segment is
guaranteed; levels ±0.5 stand ≈ 0.13 units off along ∇f and also reach into the patch, which is
why the origin shows several crossings at once. The scale is `SHEET.scale × 4`: a power-of-two
multiplication is exact in doubles, so that pin is an equality. And `groups()` reports
first-appearance order from a Set: borderInk's two strokes open "main", the contour strokes
follow in "contour", and the needle and square return to "main" — two names, in that order, at
every pin where contours cross; the total stroke count is marching squares' own output and is
never hand-pinned (C5 pinned the hachure set but not the contour total either), hence the floor
of five rather than an exact number.

## Steps

1. Create `draw-witness.test.ts` exactly as above. Run it: the suite is red — `./draw-witness`
   does not exist yet.
2. Create `draw-witness.ts` with the source above. Run
   `npx vitest run src/viz/calculus/gradients/draw-witness.test.ts` until green.
3. Apply the five scene edits to `Scene.tsx` — the import line, the hoisted `levels` and the
   witness block after the ledger block, the mapInk contour line, `watchPin`'s one line, and
   the `draw` tail with its title. Run `npx vitest run src/viz/calculus/gradients/Scene.test.tsx`
   — C4's five tests, C6's two and C7's guard are still green untouched: no new slider, no new
   overlay node, and the report keeps its shape.
4. Run the folder check below — every suite green.
5. Then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients

COMMIT: feat(gradients): the contour-crossing witness — a magnifier that squares the right angle
