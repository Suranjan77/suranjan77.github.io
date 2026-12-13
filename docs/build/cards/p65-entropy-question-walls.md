# Card P65: the question walls — rubble between the sacks, cut by q's separations

Owner: qwen. Depends on: P64.

## Goal

Four low stone walls rise in the four gaps between the sack columns, reading as the
yes/no questions that divide the floor. Each wall is coursed rubble whose cut weight grows
with how strongly q separates its two neighbours — "the wall that separates a group q
believes in heavily from one it doubts is cut heavier". Walls appear from step three on
(index ≥ 2) and re-course whenever q moves. This card creates `draw-walls.ts` (pure cuts)
and makes five exact changes to the Scene. The walls are illustration; the separations are
the content (probability.md's honesty line, 362–363).

## Read

- `docs/lessons/probability.md` lines 309–312 — the walls: coursed rubble, courses hatched,
  heavier cut where q believes one side and doubts the other, "wall courses appear from step
  3 on" (the lesson's human step three = index 2); line 350 — at step three the walls
  "re-course to q's grouping"; lines 362–363 — the rubble is illustration.
- `docs/build/cards/p64-entropy-granary-picture.md` — the recut-memo pattern (`recutGrain`,
  keyed on ys at two decimals), the handle order, `feed`, `cut`, `draw`, and the floor's
  geometry (body lines 898/312, floor rect to y 940).
- `src/viz/plate/engine/burin.js` — **the taper trap**: an open stroke's ends thin over
  `max(taper, len·0.3)` px; a 2-point stroke shorter than its taper tapers to zero at both
  ends and `add()` skips it (width ≤ minW 0.16). Short ticks must pass a small explicit
  `taper`. Courses (52 px) and the front edge are safe at the defaults.

## Files

- Create: `src/viz/probability/entropy-cross-entropy-kl/draw-walls.ts`
- Create: `src/viz/probability/entropy-cross-entropy-kl/draw-walls.test.ts`
- Modify: `src/viz/probability/entropy-cross-entropy-kl/Scene.tsx` (five exact changes below)

## The pinned design decisions

- **Where the walls stand.** The four gaps between adjacent columns, centred at the
  midpoints of XS — 400, 600, 800, 1000. Each is a low rect: half-width 26, top 858, base
  930 — standing on the floor's front apron (below the sacks' body lines at 898), inside
  the floor rect (160,460)–(1240,940) with room to spare. Four adjacent-pair walls read as
  the sequential yes/no questions that separate neighbouring crops — a partition drawn in
  order, which is what the design's "wall layout is your questions" means on a row of five.
- **The coursing.** Six courses of 12 px (five course lines at y = 870…918, base at 930),
  each a full-width hairline (0.8, `swell: false`); joint ticks of length 12 staggered in
  running bond — even courses put ticks at ±13 from the centre, odd courses one at the
  centre. Joints are 12 px strokes: they carry `{ swell: false, taper: 3 }` explicitly, or
  the engine's default taper (16) would erase them (the trap above).
- **The weight.** `separation(q, i) = |q[i] − q[i+1]|` — the wall's own reason to be cut
  heavy. The outline width is `1.1 + 2.6·sep` (1.1 flat, up to ~3.4 at a hard separation),
  and the rubble stipple's tone darkens with it (`0.3 + 0.6·sep`, density 0.02, r 0.6, seed
  29 + i so the four walls' dot patterns never coincide). At Q50 the wheat–barley wall (sep
  0.3) runs visibly heavier than the three even ones (sep 0.05) — the design's sentence,
  made arithmetic.
- **The appearance gate.** Walls draw only when `stepNow ≥ 2`; the recut key uses the
  boolean `shown`, not the step number, so navigating two→three rebuilds nothing. The gate
  lives in `recutWalls`, and `feed` calls it — every emit (q drag, spring frame, arrival,
  registration) re-keys it; p moves leave the key untouched and skip for free.
- **The shares come off the q handles' own ys** through `shareFromY` — the same mapping the
  aria text uses, so wall weight and spoken share cannot disagree (P64's rule, extended).

### `draw-walls.ts`, in full

```ts
// draw-walls.ts — the question walls: low coursed-rubble walls in the four gaps between the
// sack columns, cut heavier where q separates its two neighbours. Pure: strokes into a
// B.Ink, no canvas, no DOM, no clock. The scene recuts on every q emit and gates on the
// step; the walls are illustration, the separations are the content.

import { B } from "@/viz/plate/engine/index.js";

export type Pt = [number, number];

/** The wall's place on the floor: low, standing on the front apron below the sacks'
 *  body lines (898 / 312), inside the floor rect with room to spare. */
export const WALL_TOP = 858;
export const WALL_BASE = 930;
export const WALL_HW = 26;
const COURSE_H = 12; // six courses of 12 px from top to base

/** Gap centres: midpoints between adjacent sack columns — 400, 600, 800, 1000 for XS. */
export function wallXs(xs: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < xs.length; i++) out.push((xs[i] + xs[i + 1]) / 2);
  return out;
}

/** How strongly q separates two neighbours — the wall's own reason to be cut heavy. */
export const separation = (q: readonly number[], i: number) => Math.abs(q[i] - q[i + 1]);

export interface WallCut {
  rect: Pt[];
  courses: [Pt, Pt][];
  joints: [Pt, Pt][];
}

/** One wall's geometry at gap centre cx: the rect, the course lines, the staggered joint
 *  ticks (running bond — even courses offset half a tick from the odd ones). */
export function wallCut(cx: number): WallCut {
  const rect: Pt[] = [
    [cx - WALL_HW, WALL_TOP], [cx + WALL_HW, WALL_TOP],
    [cx + WALL_HW, WALL_BASE], [cx - WALL_HW, WALL_BASE],
  ];
  const courses: [Pt, Pt][] = [];
  const joints: [Pt, Pt][] = [];
  for (let k = 1; k * COURSE_H < WALL_BASE - WALL_TOP; k++) {
    const y = WALL_TOP + k * COURSE_H;
    courses.push([[cx - WALL_HW, y], [cx + WALL_HW, y]]);
    const off = (k % 2) * (WALL_HW / 2); // running bond: odd courses step half a tick
    for (let x = cx - WALL_HW + WALL_HW / 2 + off; x < cx + WALL_HW - 2; x += WALL_HW) {
      joints.push([[x, y - COURSE_H], [x, y]]);
    }
  }
  return { rect, courses, joints };
}

/** All four walls into one ink: the outline scaled by the separation, the courses, the
 *  joints (short strokes — an explicit small taper or the engine's default erases them),
 *  and rubble stipple whose tone darkens with the separation. Default group "main". */
export function drawWalls(ink: B.Ink, xs: readonly number[], q: readonly number[]): void {
  const cxs = wallXs(xs);
  for (let i = 0; i < cxs.length; i++) {
    const sep = separation(q, i);
    const c = wallCut(cxs[i]);
    B.outline(ink, c.rect, { w: 1.1 + 2.6 * sep, run: 0 });
    for (const line of c.courses) B.stroke(ink, line, 0.8, { swell: false });
    for (const tick of c.joints) B.stroke(ink, tick, 0.7, { swell: false, taper: 3 });
    B.stipple(ink, [c.rect], { density: 0.02, r: 0.6, seed: 29 + i, tone: () => 0.3 + 0.6 * sep, thr: 0.2 });
  }
}
```

## The scene — five exact changes to the Scene, nothing else touched

**1.** The imports gain the walls, between the granary and engine lines:

```tsx
import { BELIEF_SACK, CLOTH, TRUTH_SACK, drawFloor, drawGallery, drawGrain, polyPath, sackBody, sackMouth } from "./draw-granary";
import { drawWalls } from "./draw-walls";
import { B, borderInk, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
```

**2.** The step, the wall ink and the recut — inserted after the `recutGrain` block, before
`feed`. `stepNow` precedes its first use (`onStep` below writes it; `recutWalls` reads it):

```tsx
    // The lesson's step, kept live for the picture: walls appear from step three on.
    let stepNow = 0;
    // The wall recut: four coursed rubble walls between the columns, keyed on the boolean
    // gate and the q handles' ys — p moves and two→three navigation skip for free; every
    // real q move re-courses them (probability.md line 350).
    let wInk: B.Ink | null = null;
    let wallKey = "";
    const recutWalls = () => {
      const shown = stepNow >= 2;
      const key = `${shown}|${qHandles.map((pt) => pt.value[1].toFixed(2)).join(",")}`;
      if (key === wallKey) return;
      wallKey = key;
      wInk = new B.Ink();
      if (shown) {
        const qShares = qHandles.map((pt) => shareFromY(pt.value[1], QBAND));
        drawWalls(wInk, XS, qShares);
      }
      wInk.build();
    };
```

**3.** `onStep` keeps the step live — one line after `auto = true;`:

```tsx
    host.onStep((step) => {
      seen = freshSeen();
      auto = true;
      stepNow = step; // the picture reads it: walls from step three on (index 2)
```

**4.** `feed` recuts the walls after the grain — the memo makes p-only moves free:

```tsx
    const feed = () => {
      recutGrain(); // the stipple reads the handles' own ys — picture and speech agree
      recutWalls(); // the walls read the q handles' ys and the step gate
      host.report({
        met: checkMet({ step: host.step, controls: { p: rowsP, q: rowsQ }, seen }),
        notes: [],
      });
    };
```

**5.** `draw` gains the walls over the grain, before the lettering:

```tsx
        wash.draw(ctx, Infinity); // the cloth tints under the ink — multiply
        ink.draw(ctx, Infinity);
        gInk?.draw(ctx, Infinity); // recut with every move — drawn whole, never grown
        wInk?.draw(ctx, Infinity); // the walls stand over the grain, under the letters
```

## Tests (copy exactly)

Create `draw-walls.test.ts` — no jsdom pragma, as P64's and C6's: pure maths, node
environment. The geometry pins are integer-exact arithmetic on the constants above; the
stipple is pinned by bounds and determinism, not exact counts.

```ts
// draw-walls.test.ts — the question walls' geometry, pinned against the constants and XS:
// gap centres are the column midpoints, the rect and coursing sit exactly where the design
// places them on the floor's apron, the separation is q's own arithmetic, and the stipple
// is deterministic. The scene's wiring stays pinned by Scene.test.tsx; the composition on
// the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { WALL_BASE, WALL_HW, WALL_TOP, drawWalls, separation, wallCut, wallXs } from "./draw-walls";

const XS = [300, 500, 700, 900, 1100];
const Q50 = [0.5, 0.2, 0.15, 0.1, 0.05];

describe("the question walls", () => {
  it("the four walls stand in the gaps — the column midpoints, exact", () => {
    expect(wallXs(XS)).toEqual([400, 600, 800, 1000]);
  });

  it("the rect sits on the floor's apron — half-width 26, top 858, base 930", () => {
    expect(wallCut(400).rect).toEqual([[374, 858], [426, 858], [426, 930], [374, 930]]);
    // Inside the floor rect (160,460)–(1240,940) and below the sacks' body line 898.
    expect(WALL_TOP).toBeGreaterThan(460);
    expect(WALL_BASE).toBeLessThan(940);
    expect(WALL_BASE - WALL_TOP).toBe(72);
    expect(WALL_HW).toBe(26);
  });

  it("six courses of 12 px, joints in running bond — every line exact", () => {
    const c = wallCut(400);
    expect(c.courses).toEqual([
      [[374, 870], [426, 870]], [[374, 882], [426, 882]], [[374, 894], [426, 894]],
      [[374, 906], [426, 906]], [[374, 918], [426, 918]],
    ]);
    // Odd courses (k = 1, 3, 5) put one tick at the centre; even (k = 2, 4) two at ±13.
    expect(c.joints).toEqual([
      [[400, 858], [400, 870]],
      [[387, 870], [387, 882]], [[413, 870], [413, 882]],
      [[400, 882], [400, 894]],
      [[387, 894], [387, 906]], [[413, 894], [413, 906]],
      [[400, 906], [400, 918]],
    ]);
  });

  it("the separation is q's own arithmetic — the wheat–barley wall runs heavy at Q50", () => {
    expect(separation(Q50, 0)).toBeCloseTo(0.3, 12); // |0.5 − 0.2|
    expect(separation(Q50, 1)).toBeCloseTo(0.05, 12);
    expect(separation(Q50, 3)).toBeCloseTo(0.05, 12);
    // The outline width the draw uses: 1.1 flat, up to ~3.4 at a hard separation.
    expect(1.1 + 2.6 * separation(Q50, 0)).toBeCloseTo(1.88, 12);
    expect(1.1 + 2.6 * 1).toBeCloseTo(3.7, 12); // the ceiling at a full separation
  });

  it("all four walls go into one ink — deterministic across rebuilds, bounded by design", () => {
    const a = new B.Ink(), b = new B.Ink();
    drawWalls(a, XS, Q50);
    drawWalls(b, XS, Q50);
    expect(a.count()).toBe(b.count()); // seeded stipple — same input, same dots
    // Per wall: outline + 5 courses + 7 joints + rubble dots. At Q50 the heavy wall's tone
    // is 0.48 (≈39% of ~74 candidates pass) and the three light ones 0.33 (≈18%) — the
    // total sits near 120; the bounds carry the RNG's spread, not its internals.
    expect(a.count()).toBeGreaterThan(80);
    expect(a.count()).toBeLessThan(300);
    expect(a.groups()).toEqual(["main"]);
  });

  it("a flat q still curses every wall — the rubble is illustration, the walls stand", () => {
    const ink = new B.Ink();
    drawWalls(ink, XS, [0.2, 0.2, 0.2, 0.2, 0.2]);
    expect(ink.count()).toBeGreaterThan(80); // four outlines + 20 courses + 28 joints at minimum
    expect(ink.groups()).toEqual(["main"]);
  });
});
```

`Scene.test.tsx` gains no test, as in P64: the walls add no DOM surface. The suite is the
wiring proof — `recutWalls` runs inside every `feed`, including the registration feed the
harness already exercises, so a throw would fail P63's four tests loudly. The step gate is
arithmetic on `stepNow`, pinned here by construction; its arrival behaviour (walls present
at steps three and four, absent at one and two) is Part D's eye with the screenshots.

Why these numbers: the gap centres are the column midpoints exactly — (300+500)/2 = 400 and
so on — so a wall always stands equidistant from its two sacks. The coursing is 72/12 = six
courses; the joint loop's bounds (`x < cx + 24`) give two ticks on even courses and one on
odd — running bond, seven joints per wall, all integer-exact above. The separation pins are
Q50's own differences, and the width formula's endpoints (1.1 flat, 3.7 at sep 1) are the
design's "cut heavier" made a range the outline can actually carry (above minW everywhere).
The stipple bounds exist because dot counts are the RNG's; determinism across rebuilds is
the pin that matters — holding q still must not shimmer the walls, and re-coursing on a q
move must be visible.

## Behaviour checklist

- **Refit:** world units throughout; `cut()` untouched; the wall recut reads handles, never
  screen pixels.
- **Appearance:** no walls at steps one and two (index 0–1); they rise at step three (index
  2) and stand through step four. The brim-full arrival writes only p — the wall key is
  untouched and the walls stand as the reader left q.
- **Re-coursing:** every q emit (drag, spring frame, arrival set) re-keys and recuts; p-only
  moves and two→three navigation skip via the memo. An abandoned drag leaves the last
  completed coursing standing.
- **The taper trap is pinned in the source:** joints carry `taper: 3` explicitly — without
  it the engine's default (16) would thin a 12 px tick to nothing and `add()` would skip it.
- The scene never reads `host.pull`; no new listeners; `poured` stays false until p67.
- Slats and their numbers are p66; the wheel is p67. LAYOUT is untouched — p66 extends it
  only by adding entries.

## Steps

1. Create `draw-walls.test.ts` exactly as above. Run it: the suite is red — `./draw-walls`
   does not exist yet.
2. Create `draw-walls.ts` with the source above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/draw-walls.test.ts` until green.
3. Apply the five scene edits. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/Scene.test.tsx` — P63's four
   tests are still green untouched: no DOM surface changed, and the wall recut runs inside
   the feeds the harness already exercises.
4. Run the folder check below — every suite green.
5. Then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl

COMMIT: feat(entropy): the question walls — coursed rubble cut by q's separations, from step three on