# Card P88: the furrow map — the day's loss ploughed every half nat

Owner: qwen. Depends on: P83, P84, P85, P86, P87.

## Goal

Plough the lower-right inset: the day's loss surface as contour furrows every half nat around
the day's own best, mesh detents ticked in the margin strips, the maximum-likelihood point
carved into the field in dense hatch, and a handle star riding the control over both axes. This
card creates `draw-map.ts` (the pure cuts) and `draw-map.test.ts`, and makes six exact changes to
`Scene.tsx` — including the one edit to P83's frozen `LAYOUT`. No bellows picture (P89), no lever
plate (P90).

## Read

- `docs/lessons/probability.md` lines 403–406 — the map inset: "the loss surface ploughed as a
  field, furrows as contour lines every 0.5 nats, axes μ (left–right) and σ (bottom–top), the
  maximum-likelihood point marked with a carved star. A point handle on the map drives both
  carriage and mesh." The design's box (1290, 700)–(1880, 990) was moved by P83 to
  [1540, 590, 1870, 870]; the right edge is trimmed further below.
- `docs/lessons/probability.md` lines 446–449 — the honesty line this card performs at the map's
  foot: "σ̂ divides by n, not n − 1 — maximum likelihood is slightly biased towards small spreads,
  and the plate's number says so at the map's foot." Plain wording in the canvas; no Greek.
- `docs/build/cards/p82-mle-lesson-text.md` lines 94–106 — step 3's copy is pinned ("furrowed
  every half nat") and delegates: "P88 pins the drawn window that keeps it readable." This card
  pins it. The copy claims nothing about the valley narrowing, so the picture claims nothing either.
- `docs/build/cards/p83-mle-scene-frame.md` — `LAYOUT.map` (this card edits its right edge), the
  scene-local star maps `starX`/`starY` (μ −4…6 over x 1560…1800 @ 24 px/unit; σ 0.4…2.0 down
  y 820…630, fine at the bottom), `dataFor`, and the `feed`/`draw` order P87 extends.
- `docs/build/cards/p87-mle-scale.md` — the recut-key pattern (`recutScale`) this card's two
  recuts copy, and the draw tail (rInk → bInk → face label) the map inks follow.
- Printer `print-mle9.mjs` (run, output recorded below) — every pin: the furrow window, one closed
  chain per level on both days with exact point counts and bounding boxes, the ink counts
  (mInk 21 / hInk 2), the carved-star hatch (3 lines, deterministic), and the star clearances.
- `src/viz/plate/engine/burin.js` — engine semantics this card relies on: `outline` closes a loop
  and resamples it; a non-closed 2-point stroke renders zero-width at both ends; segments ≤ 0.5 px
  are dropped before `ink.add`; `Ink.add` skips strokes whose widths are all ≤ minW 0.16; closed
  outlines keep run/pinch widths above minW (worst case ≈ 0.23, no gaps); `hatch` is seed-
  deterministic; `dot` adds exactly one entry; `count()` is per-bucket and deterministic.

## Files

- Create: `src/viz/probability/maximum-likelihood/draw-map.ts`
- Create: `src/viz/probability/maximum-likelihood/draw-map.test.ts`
- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (six exact changes below)

One line of P83's frozen `LAYOUT` changes (`map` references the trimmed frame); everything else in
the scene is additive. The scene never reads `host.pull`. No new dependencies.

## Pinned decisions (all from the printer, none guessed)

- **The window.** Furrow levels are the absolute multiples of 0.5 nats inside
  `[ref − 4.5, ref − 1.5]`, where ref is the day's own best log-likelihood — so the rings always
  surround the star at readable depth, whatever the day. The printer's fixture refs: clean
  −18.8924 → levels **−23, −22.5, −22, −21.5, −21, −20.5**; dirty −38.7931 → **−43, −42.5, −42,
  −41.5, −41, −40.5**. Exactly six levels per day, both days. The variant that starts the window
  1 nat below ref was rejected: its innermost ring grazed the carved star's tip (printer).
- **Furrows are chained closed loops, one per level.** Marching squares on an 81×64 grid over the
  band (step 3 px; the band is 190 px tall, not divisible by 3 — the last row sits at y 819), the
  segments of each level chained by a deterministic walk: seed each chain from the first unused
  segment in row-major cell order, extend the tail then the head picking an unused candidate at
  the endpoint, strip the closing duplicate so `outline(closed: true)` closes it itself. Each loop
  is cut as ONE closed `outline(ink, loop, { w: 1.0 })` with the house run/pinch swell. The
  printer confirms exactly one chain per level on both days. Per-segment strokes were rejected on
  engine evidence: ≤ 0.5 px segments vanish before `ink.add`, and a 2-point stroke renders
  zero-width at both ends — per-segment stroking yields pinched beads with gaps, not lines.
  Endpoints on shared grid edges are identical floats (same interpolation inputs), so the
  `toFixed(6)` keys match exactly.
- **Two ink buckets.** `mInk` = furrows + ticks + carved star — all static per day, keyed on
  `${ctrl.outlier}` alone: within a day nothing moves, so dial and carriage drag never recut the
  field. `hInk` = handle star only, keyed on `${Math.round(starX(ctrl.mu))}|${Math.round(starY(ctrl.sigma))}`
  — one rebuild per pixel of travel, drawn at the exact floats beneath so the centre dot marks the
  control to the sub-pixel. Both recuts are called in `feed` after `recutScale`; draw order is
  `mInk`, then `hInk`, after `bInk`.
- **The carved star** sits at the day's own MLE: clean (1681.5867, 785.4229), dirty (1683.0372,
  758.0165). Outline `{ w: 1.2 }` plus hatch verbatim from the printer —
  `{ angle: -0.6, spacing: 2, wMax: 1.8, seed: 7, tone: () => 0.85 }` — deliberately darker than
  house shading because the star is a carve, not a shadow. Three hatch lines, verified
  deterministic 3/3 on both days across rebuilds. Star geometry: r 6, inner radius ratio 0.42,
  10 vertices, first vertex at (cx, cy − 6).
- **The handle star** rides the control: outline `{ w: 1.2 }` at r 9 plus `dot(hx, hy, 1.5)` —
  exactly 2 ink entries. On day one the handle (μ 1, σ 0.7 → (1680, 784.375)) sits ≈ 1.9 px from
  the clean carve (1.066, 0.691), so the carved figure shows inside the handle ring from the
  first frame and the dot marks the control exactly where it stands.
- **Star clearance — accepted and documented honestly.** The innermost ring's nearest chain point
  is 6.862 px (clean) / 7.433 px (dirty) from the carved-star centre; the star's reach is 6, so
  the gap is 0.862 / 1.433 centre-to-centreline. With ink half-widths (~0.55 furrow + ~0.6 star)
  there is a possible ≤ ~0.25 px ink-edge kiss at the tightest clean-day spot — it reads as the
  carved tip touching its first ring. The tests pin both distances.
- **The frame trim.** `MAP_INSET = [1540, 590, 1840, 870]` is owned by `draw-map.ts`; P83's
  `LAYOUT.map` references it (single source of truth). The design's right edge 1870 crossed
  `borderInk`'s hairline at x = 1841 and left the border's 1850 entirely; 1840 sits 1 px inside
  the hairline. Frame centre x = 1690; the footnote engraves centred there, baseline y 850, size
  10 — inside the margin strip below the band (band bottom 820), inside the frame (bottom 870).
  P83's `Scene.test.tsx` pins only controls/aria, so the trim is safe; recorded as a deviation.
- **Ticks in the margin strips.** μ ticks hang below the band bottom: `[x, 820] → [x, 827]` at
  x = 1560 / 1608 / 1656 / 1704 / 1752 / 1800. σ detent ticks sit left of the band:
  `[1553, y] → [1560, y]` at the MESHES detents' y values. Both `stroke(..., 0.9, { taper: 3 })` —
  11 strokes total; the strips keep them clear of every furrow. No engraved numbers; the footnote
  carries the honesty sentence in plain wording ("the spread divides by n, not n − 1"), U+2212
  minus like P84's axis labels, and no Greek letters enter the canvas.
- **The coordinate guard.** `draw-map.ts` exports its own band mappings with test pins on
  identical literals (`bandX(1) = 1680`, `bandY(0.7) ≈ 784.375`, band corners, round trips) — the
  same numbers P83's scene-local `starX`/`starY` use, cited in the test header. The scene keeps
  its local copies (frozen P83 code, untouched); any edit to either side that breaks agreement
  breaks this suite's pins loudly. The handle recut keys off the scene's own `starX`/`starY`, so
  the drawn handle and the draggable point can never disagree within the scene.
- **The grid costs one resample per day.** 81 × 64 nodes × n heaps ≈ 93k (clean) / 150k (dirty)
  log-density evaluations — once per `outlier` flip, inside `recutMap`. The handle bucket is two
  entries and rebuilds per pixel; trivial at 60 fps. Nothing reads `host.pull`; every lettering
  goes through `engraveText`; no new dependencies.

## The source — `src/viz/probability/maximum-likelihood/draw-map.ts` (full file)

```ts
// draw-map.ts — the furrow map's picture: the inset frame, the day's loss ploughed as contour
// furrows every half nat around the day's own best, mesh detents ticked in the margin strips, and
// the two stars — the day's carved maximum-likelihood point, and the handle that rides the
// control. Pure maths (outline/stroke/hatch/dot); nothing touches the DOM, nothing reads host.pull.

import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import { logLikelihood, mle } from "./model";

type Pt = readonly [number, number];

/** The inset frame, owned here so there is one source of truth — LAYOUT.map references this tuple.
 *  The design's right edge (1870) crossed borderInk's hairline at x 1841 and left the border
 *  (right 1850) entirely; trimmed to 1840, one px inside the hairline (printer). */
export const MAP_INSET = [1540, 590, 1840, 870] as const;

/** The band maps — the same literals P83's scene-local starX/starY/muForStarX/sigForY use; the
 *  test pins them identically so the two copies can never drift apart unnoticed. μ −4…6 spans
 *  x 1560…1800 (24 px per unit); σ MESHES[0]…MESHES[4] runs down y 820…630, fine at the bottom. */
const MU_LO = -4;
const MU_HI = 6;
export const bandX = (mu: number) => 1560 + ((mu - MU_LO) / (MU_HI - MU_LO)) * 240;
export const muAtX = (x: number) => MU_LO + ((x - 1560) / 240) * (MU_HI - MU_LO);
export const bandY = (sigma: number) =>
  820 - ((sigma - MESHES[0]) / (MESHES[MESHES.length - 1] - MESHES[0])) * 190;
export const sigmaAtY = (y: number) =>
  MESHES[0] + ((820 - y) / 190) * (MESHES[MESHES.length - 1] - MESHES[0]);

/** The furrow window: the absolute multiples of 0.5 nats inside [ref − 4.5, ref − 1.5], so the
 *  rings always surround the day's star at readable depth whatever the day — six levels on both
 *  fixture days (printer: clean −23…−20.5, dirty −43…−40.5). The 1-nat-start variant grazed the
 *  carved star's tip and was rejected by the printer. */
export const furrowLevels = (ref: number): readonly number[] => {
  const out: number[] = [];
  for (let k = Math.ceil((ref - 4.5) / 0.5); k * 0.5 <= ref - 1.5 + 1e-12; k++) out.push(k * 0.5);
  return out;
};

/** The star: five points, inner radius ratio 0.42, first vertex at (cx, cy − r). */
export const STAR_R = 6;    // the carved star, at the day's own best
export const HANDLE_R = 9;  // the handle riding the control
const INNER = 0.42;
export const starPts = (cx: number, cy: number, r: number): readonly Pt[] => {
  const pts: Pt[] = [];
  for (let k = 0; k < 5; k++) {
    const ao = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
    pts.push([cx + r * Math.cos(ao), cy + r * Math.sin(ao)]);
    const ai = ao + Math.PI / 5;
    pts.push([cx + r * INNER * Math.cos(ai), cy + r * INNER * Math.sin(ai)]);
  }
  return pts;
};

/** The carve's hatch — verbatim printer options, deliberately darker than house shading: the star
 *  is cut into the field, not shaded by it. Three lines, seed-deterministic across rebuilds. */
const HATCH_OPTS = { angle: -0.6, spacing: 2, wMax: 1.8, seed: 7, tone: () => 0.85 };

/** The band grid: 81 × 64 nodes at step 3 px — the band is 190 px tall, not divisible by 3, so
 *  the last row sits at y 819, one px inside the bottom. Each node holds the day's log-likelihood
 *  at that (μ, σ). One resample per day: ≈ 93k evaluations clean, 150k dirty. */
const STEP = 3;
const NX = Math.floor((1800 - 1560) / STEP) + 1; // 81
const NY = Math.floor((820 - 630) / STEP) + 1;   // 64

export const sampleGrid = (xs: readonly number[]): readonly (readonly number[])[] => {
  const g: number[][] = [];
  for (let j = 0; j < NY; j++) {
    const row: number[] = [];
    const sig = sigmaAtY(630 + j * STEP);
    for (let i = 0; i < NX; i++) row.push(logLikelihood(xs, muAtX(1560 + i * STEP), sig));
    g.push(row);
  }
  return g;
};

/** One cell's contour segments at level L. Corners TL, TR, BL, BR; the two saddle cases resolve
 *  by the cell-centre mean — the printer's validated resolutions, mapped through eP like every
 *  other case. (The printer emitted bare edge-index pairs there; no saddle cell occurs on either
 *  fixture day — its bounding boxes prove it — so behaviour is identical on the plate, but a
 *  branch that could leak raw indices into the geometry is a trap for any other field.) */
const cellSegs = (g: readonly (readonly number[])[], i: number, j: number, L: number): readonly (readonly [Pt, Pt])[] => {
  const v = [g[j][i], g[j][i + 1], g[j + 1][i], g[j + 1][i + 1]]; // TL, TR, BL, BR
  let idx = 0;
  for (let k = 0; k < 4; k++) if (v[k] > L) idx |= 1 << k;
  if (idx === 0 || idx === 15) return [];
  const interp = (a: number, b: number, pa: Pt, pb: Pt): Pt => {
    const t = (L - a) / (b - a);
    return [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t];
  };
  const cTL: Pt = [1560 + i * STEP, 630 + j * STEP];
  const cTR: Pt = [cTL[0] + STEP, cTL[1]];
  const cBR: Pt = [cTR[0], cTL[1] + STEP];
  const cBL: Pt = [cTL[0], cTL[1] + STEP];
  const eP: readonly Pt[] = [interp(v[0], v[1], cTL, cTR), interp(v[1], v[3], cTR, cBR),
                             interp(v[2], v[3], cBL, cBR), interp(v[0], v[2], cTL, cBL)];
  const table: Record<number, readonly [number, number]> = {
    1: [0, 3], 2: [0, 1], 3: [1, 3], 4: [2, 3], 5: [0, 2],
    7: [1, 2], 8: [1, 2], 10: [0, 2], 11: [2, 3], 12: [1, 3], 13: [0, 1], 14: [0, 3],
  };
  if (idx === 6 || idx === 9) {
    const centreAbove = (v[0] + v[1] + v[2] + v[3]) / 4 > L;
    const tlBr: readonly [number, number][] = [[0, 3], [1, 2]];
    const trBl: readonly [number, number][] = [[0, 1], [2, 3]];
    const pairs = idx === 6 ? (centreAbove ? tlBr : trBl) : (centreAbove ? trBl : tlBr);
    return pairs.map(([a, b]) => [eP[a], eP[b]] as [Pt, Pt]);
  }
  const ab = table[idx]; // idx ∈ 1…14 minus the saddles — every remaining case is in the table
  return [[eP[ab[0]], eP[ab[1]]]];
};

/** Chain one level's segments into closed loops by a deterministic walk: seed each chain from the
 *  first unused segment in row-major cell order, extend the tail then the head picking an unused
 *  candidate at the endpoint, strip the closing duplicate so outline(closed) closes it itself.
 *  Endpoints on shared grid edges are identical floats — the same interpolation inputs — so the
 *  keys match exactly. One closed chain per level on both fixture days (printer). */
export interface Furrows {
  segCount: number;
  chains: readonly (readonly Pt[])[];
}
export const furrowChains = (g: readonly (readonly number[])[], L: number): Furrows => {
  const segs: [Pt, Pt][] = [];
  for (let j = 0; j < NY - 1; j++)
    for (let i = 0; i < NX - 1; i++)
      for (const [p, q] of cellSegs(g, i, j, L)) segs.push([p, q]);
  const key = (p: Pt) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
  const at = new Map<string, number[]>();
  segs.forEach((s, i) => {
    for (const p of s) {
      const k = key(p);
      let a = at.get(k);
      if (!a) at.set(k, (a = []));
      a.push(i);
    }
  });
  const used: boolean[] = new Array(segs.length).fill(false);
  const chains: Pt[][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const pts: Pt[] = [segs[i][0], segs[i][1]];
    for (;;) { // extend the tail
      const kEnd = key(pts[pts.length - 1]);
      const cand = at.get(kEnd)?.find((m) => !used[m]);
      if (cand === undefined) break;
      used[cand] = true;
      const [a, b] = segs[cand];
      pts.push(key(a) === kEnd ? b : a);
    }
    for (;;) { // extend the head — closed loops find nothing here
      const kStart = key(pts[0]);
      const cand = at.get(kStart)?.find((m) => !used[m]);
      if (cand === undefined) break;
      used[cand] = true;
      const [a, b] = segs[cand];
      pts.unshift(key(a) === kStart ? b : a);
    }
    // strip the closing duplicate so outline(closed) does the closing itself
    if (pts.length > 2 && key(pts[0]) === key(pts[pts.length - 1])) pts.pop();
    chains.push(pts);
  }
  return { segCount: segs.length, chains };
};

/** Plough the day's field: one swelling closed outline per loop, house run/pinch at w 1.0 — the
 *  engine keeps closed-outline widths above minW (worst case ≈ 0.23 > 0.16), so no gaps. Six
 *  outlines on both fixture days (printer). */
export const drawFurrows = (ink: B.Ink, xs: readonly number[]) => {
  const g = sampleGrid(xs);
  const best = mle(xs);
  const ref = logLikelihood(xs, best.mu, best.sigma);
  for (const L of furrowLevels(ref)) {
    for (const c of furrowChains(g, L).chains) B.outline(ink, c, { w: 1.0 });
  }
};

/** The detent ticks — μ ticks hang below the band bottom, σ detents sit left of the band; both in
 *  the margin strips so they never overlap a furrow. Stroke ticks only; no engraved numbers. */
export const drawTicks = (ink: B.Ink) => {
  for (const mu of [-4, -2, 0, 2, 4, 6]) {
    const x = bandX(mu);
    B.stroke(ink, [[x, 820], [x, 827]], 0.9, { taper: 3 });
  }
  for (const sig of MESHES) {
    const y = bandY(sig);
    B.stroke(ink, [[1553, y], [1560, y]], 0.9, { taper: 3 });
  }
};

/** The inset frame — one closed outline of MAP_INSET's corners; static, cut once with the border. */
export const drawMapFrame = (ink: B.Ink) => {
  const [x0, y0, x1, y1] = MAP_INSET;
  B.outline(ink, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { w: 1.2 });
};

/** The day's carved maximum-likelihood point: swelling outline plus the dark hatch — a carve in
 *  the field, not shading. Four ink entries (1 outline + 3 hatch lines), deterministic. */
export const drawCarvedStar = (ink: B.Ink, cx: number, cy: number) => {
  B.outline(ink, starPts(cx, cy, STAR_R), { w: 1.2 });
  B.hatch(ink, [starPts(cx, cy, STAR_R)], HATCH_OPTS);
};

/** The handle star riding the control: ring plus centre dot — exactly two ink entries. Day one the
 *  handle sits ≈ 1.9 px from the clean carve, so the carved figure shows inside the ring at once,
 *  and the dot marks the control to the sub-pixel. */
export const drawHandleStar = (ink: B.Ink, cx: number, cy: number) => {
  B.outline(ink, starPts(cx, cy, HANDLE_R), { w: 1.2 });
  ink.dot(cx, cy, 1.5);
};

/** The honesty sentence at the map's foot (design lines 446–449): σ̂ divides by n, not n − 1 —
 *  plain wording, U+2212 minus like P84's axis labels, no Greek in the canvas. Centred under the
 *  frame at x 1690, baseline y 850 — the margin strip below the band (820), inside the frame. */
export const MAP_FOOTNOTE = "the spread divides by n, not n − 1";
export const MAP_FOOT_X = (MAP_INSET[0] + MAP_INSET[2]) / 2; // 1690 — the frame's centre
export const MAP_FOOT_Y = 850;
export const MAP_FOOT_SIZE = 10;
```

## The scene — six exact changes to P87's `Scene.tsx` (as it stands after P87), nothing else touched

(`starX`, `starY`, `dataFor`, `ctrl`, `mle` are already in the scene from P83/P87.)

**1.** The map joins the imports after the draw-scale line:

```tsx
import {
  MAP_FOOTNOTE, MAP_FOOT_X, MAP_FOOT_SIZE, MAP_FOOT_Y, MAP_INSET,
  drawCarvedStar, drawFurrows, drawHandleStar, drawMapFrame, drawTicks,
} from "./draw-map";
```

**2.** `LAYOUT.map` references the trimmed frame — the one edit to P83's frozen layout:

```tsx
  map: MAP_INSET,                      // furrow-map inset (P88) — right edge trimmed 1870 → 1840,
                                       // one px inside borderInk's hairline at x 1841; draw-map owns it
```

Nothing else reads `LAYOUT.map` yet — this card is its first consumer — and P84's sack pin
(1538 < 1540) and P86's rod pin (rods end 1490, left edge clears by 50) are untouched by a
right-edge trim.

**3.** `cut` gains the static frame — cut once with the border:

```tsx
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, LAYOUT.border);
      drawMapFrame(ink); // the map's frame is static geometry — cut once, like the border
      ink.instant("main");
      ink.build();
    };
```

**4.** The two keyed recuts — inserted immediately after P87's `recutScale` closing brace, before
`const feed`:

```tsx
    // The furrow field — ploughed once per day: contours every half nat around the day's own best,
    // mesh detents ticked in the margin strips, and the day's maximum-likelihood point carved into
    // the field. Keyed on the day alone: nothing inside a day moves, so dial and carriage drag never
    // recut it; the lever flip re-ploughs at the new day's own half-nat rungs from its own best.
    let mInk: B.Ink | null = null;
    let mapKey = "";
    const recutMap = () => {
      const xs = dataFor(ctrl.outlier);
      const key = ctrl.outlier ? "1" : "0";
      if (key === mapKey) return;
      mapKey = key;
      mInk = new B.Ink();
      drawFurrows(mInk, xs);
      drawTicks(mInk);
      const best = mle(xs);
      drawCarvedStar(mInk, starX(best.mu), starY(best.sigma));
      mInk.build();
    };

    // The handle star — rides the control over both axes at once. Keyed on the rounded position:
    // one rebuild per pixel of travel, drawn at the exact floats beneath so the centre dot marks
    // the control to the sub-pixel. Day one it stands ≈ 1.9 px from the clean carve (printer).
    let hInk: B.Ink | null = null;
    let handleKey = "";
    const recutHandle = () => {
      const hx = starX(ctrl.mu);
      const hy = starY(ctrl.sigma);
      const key = `${Math.round(hx)}|${Math.round(hy)}`;
      if (key === handleKey) return;
      handleKey = key;
      hInk = new B.Ink();
      drawHandleStar(hInk, hx, hy);
      hInk.build();
    };
```

**5.** `feed` recuts the map after the balance — every picture answers before the report leaves:

```tsx
    const feed = () => {
      recutYard();
      recutRack();
      recutStems();
      recutScale();
      recutMap();
      recutHandle();
      host.report({
        met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
        notes: [],
      });
    };
```

**6.** `draw` gains the field, the handle and the footnote — after P87's face label:

```tsx
        if (scaleLabel) engraveText(ctx, scaleLabel, FACE_X, FACE_Y, { font: FONTS.roman, size: 12 });
        mInk?.draw(ctx, Infinity); // the ploughed field stands over wash and rods
        hInk?.draw(ctx, Infinity); // the handle star rides above everything on the map
        engraveText(ctx, MAP_FOOTNOTE, MAP_FOOT_X, MAP_FOOT_Y, { font: FONTS.roman, size: MAP_FOOT_SIZE });
```

(The footnote string is a constant — engraving it every frame draws the same lettering, no state
to track; `engraveText` and `FONTS` are already imported from P83.)

## Tests (copy exactly)

Create `draw-map.test.ts` — no jsdom pragma: the module is pure (`outline`/`stroke`/`hatch`/`dot`
are maths; nothing calls `build()`), so it runs in the default node environment. Every decimal below
is the printer's, not a guess; float pins use `toBeCloseTo` at the printer's own printed precision,
integer pins are exact. The band-map block is the scene-literal guard: P83's `Scene.tsx` uses the
same numbers in its `starX`/`starY`/`muForStarX`/`sigForY` — reconcile any edit to either side
against this suite before committing.

```ts
// draw-map.test.ts — the furrow map's geometry and buckets, pinned against printer print-mle9.mjs:
// six half-nat rings per day on both fixture days, one closed chain per ring, 21 ink entries in the
// day bucket (6 furrows + 11 ticks + carve), 2 in the handle bucket, and the clearances the card
// accepted. The band maps pin the literals P83's scene copies use — the divergence guard.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import { logLikelihood, makeData, mle } from "./model";
import {
  HANDLE_R, MAP_FOOTNOTE, MAP_FOOT_X, MAP_FOOT_SIZE, MAP_FOOT_Y, MAP_INSET, STAR_R,
  bandX, bandY, drawCarvedStar, drawFurrows, drawHandleStar, drawMapFrame, drawTicks,
  furrowChains, furrowLevels, muAtX, sampleGrid, sigmaAtY,
} from "./draw-map";

const clean = makeData(18, 3);               // the plate's fixture: eighteen honest heaps
const dirty = makeData(28, 3, true);         // and the heavy day with the stray sack
const refOf = (xs: readonly number[]) => {
  const best = mle(xs);
  return logLikelihood(xs, best.mu, best.sigma);
};

describe("the frame and the foot", () => {
  it("the inset is trimmed inside the border's hairline", () => {
    expect(MAP_INSET).toEqual([1540, 590, 1840, 870]);
    // borderInk's hairline sits at gap 9 from the border [70, 44, 1850, 1036] — x 1841. The
    // design's right edge (1870) crossed it and left the border entirely; 1840 is one px inside.
    expect(MAP_INSET[2]).toBeLessThanOrEqual(1850 - 9);
  });

  it("the frame cuts as one stroke", () => {
    const ink = new B.Ink();
    drawMapFrame(ink);
    expect(ink.count()).toBe(1);
  });

  it("the footnote sits in the margin strip and speaks plainly", () => {
    expect(MAP_FOOT_X).toBe(1690);           // the frame's centre, (1540 + 1840) / 2
    expect(MAP_FOOT_Y).toBe(850);            // below the band bottom (820), inside the frame (870)
    expect(MAP_FOOT_SIZE).toBe(10);
    expect(MAP_FOOTNOTE).toBe("the spread divides by n, not n − 1");
    expect(MAP_FOOTNOTE).toContain("\u2212"); // U+2212 minus, like P84's axis labels; no Greek
  });
});

describe("the band maps — P83's scene literals, pinned identically", () => {
  it("μ −4…6 spans x 1560…1800 at 24 px per unit", () => {
    expect(bandX(-4)).toBe(1560);
    expect(bandX(6)).toBe(1800);
    expect(bandX(1)).toBe(1680);             // the day-one handle's x — printer
    expect([-4, -2, 0, 2, 4, 6].map(bandX)).toEqual([1560, 1608, 1656, 1704, 1752, 1800]);
  });

  it("σ fine-at-bottom runs down y 820…630", () => {
    expect(bandY(MESHES[0])).toBe(820);      // σ 0.4 — the band bottom
    expect(bandY(MESHES[MESHES.length - 1])).toBe(630); // σ 2.0 — the band top
    expect(bandY(0.7)).toBe(784.375);        // the day-one handle's y — printer, exact double
    expect(bandY(1.0)).toBe(748.75);
    expect(bandY(1.4)).toBe(701.25);
  });

  it("the inverses round-trip", () => {
    expect(muAtX(bandX(1))).toBeCloseTo(1, 12);
    expect(sigmaAtY(bandY(0.7))).toBeCloseTo(0.7, 12);
    expect(sigmaAtY(820)).toBeCloseTo(MESHES[0], 12);
    expect(muAtX(1560)).toBeCloseTo(-4, 12);
  });

  it("the grid is 81 × 64 — the band's 190 px is not divisible by 3", () => {
    const g = sampleGrid(clean);
    expect(g).toHaveLength(64);              // last row at y 819, one px inside the bottom
    expect(g[0]).toHaveLength(81);
  });
});

describe("the window — six half-nat rungs per day, from that day's own best", () => {
  it("the clean day ploughs −23 … −20.5", () => {
    expect(refOf(clean)).toBeCloseTo(-18.8924, 3);   // P87 pins the same ref
    expect(furrowLevels(refOf(clean))).toEqual([-23, -22.5, -22, -21.5, -21, -20.5]);
  });

  it("the dirty day ploughs −43 … −40.5", () => {
    expect(refOf(dirty)).toBeCloseTo(-38.7931, 3);
    expect(furrowLevels(refOf(dirty))).toEqual([-43, -42.5, -42, -41.5, -41, -40.5]);
  });
});

describe("the ploughed field", () => {
  const pointCounts = (xs: readonly number[]) => {
    const g = sampleGrid(xs);
    return furrowLevels(refOf(xs)).map((L) =>
      furrowChains(g, L).chains.reduce((s, c) => s + c.length, 0));
  };

  it("one closed chain per ring, on both days", () => {
    for (const xs of [clean, dirty]) {
      const g = sampleGrid(xs);
      expect(furrowLevels(refOf(xs)).map((L) => furrowChains(g, L).chains.length))
        .toEqual([1, 1, 1, 1, 1, 1]);
    }
  });

  it("the ring point counts are the printer's", () => {
    expect(pointCounts(clean)).toEqual([76, 72, 68, 58, 50, 42]);   // 366 total
    expect(pointCounts(dirty)).toEqual([80, 70, 66, 62, 54, 48]);   // 380 total
  });

  it("every ring stays inside the band", () => {
    for (const xs of [clean, dirty]) {
      const g = sampleGrid(xs);
      for (const L of furrowLevels(refOf(xs))) {
        for (const p of furrowChains(g, L).chains.flat()) {
          expect(p[0]).toBeGreaterThanOrEqual(1560);
          expect(p[0]).toBeLessThanOrEqual(1800);
          expect(p[1]).toBeGreaterThanOrEqual(630);
          expect(p[1]).toBeLessThanOrEqual(820);
        }
      }
    }
  });

  it("the outermost boxes are the printer's", () => {
    const box = (xs: readonly number[]) => {
      const g = sampleGrid(xs);
      const L = furrowLevels(refOf(xs))[0]; // the outermost ring
      const pts = furrowChains(g, L).chains.flat();
      return [
        Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])),
        Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1])),
      ];
    };
    expect(box(clean)).toEqual(
      [expect.closeTo(1669.05, 2), expect.closeTo(1694.13, 2),
       expect.closeTo(722.98, 2), expect.closeTo(812.78, 2)]);
    expect(box(dirty)).toEqual(
      [expect.closeTo(1670.26, 2), expect.closeTo(1695.81, 2),
       expect.closeTo(698.18, 2), expect.closeTo(789.39, 2)]);
  });
});

describe("the buckets", () => {
  const buildField = (xs: readonly number[]) => { // exactly what recutMap builds
    const ink = new B.Ink();
    drawFurrows(ink, xs);
    drawTicks(ink);
    const best = mle(xs);
    drawCarvedStar(ink, bandX(best.mu), bandY(best.sigma));
    return ink;
  };

  it("the day bucket holds 21 entries on both days", () => {
    expect(buildField(clean).count()).toBe(21);   // 6 furrows + 11 ticks + carve (1 outline + 3 hatch)
    expect(buildField(dirty).count()).toBe(21);
  });

  it("the ticks are eleven strokes — six μ below, five σ detents left", () => {
    const ink = new B.Ink();
    drawTicks(ink);
    expect(ink.count()).toBe(11);
  });

  it("the carve is deterministic across rebuilds", () => {
    const a = new B.Ink(); drawCarvedStar(a, 1681.5867, 785.4229);
    const b = new B.Ink(); drawCarvedStar(b, 1681.5867, 785.4229);
    expect(a.count()).toBe(4);                    // 1 outline + 3 hatch lines — printer, 3/3 both days
    expect(b.count()).toBe(a.count());
  });

  it("the handle bucket is exactly two entries at the day-one position", () => {
    const ink = new B.Ink();
    drawHandleStar(ink, bandX(1), bandY(0.7));
    expect(ink.count()).toBe(2);                  // ring + centre dot — printer
  });
});

describe("the stars — positions, clearance and the day-one embrace", () => {
  it("the carve sits where the arithmetic puts it", () => {
    const bc = mle(clean), bd = mle(dirty);
    expect(bandX(bc.mu)).toBeCloseTo(1681.5867, 3);
    expect(bandY(bc.sigma)).toBeCloseTo(785.4229, 3);
    expect(bandX(bd.mu)).toBeCloseTo(1683.0372, 3);
    expect(bandY(bd.sigma)).toBeCloseTo(758.0165, 3);
  });

  it("the innermost ring clears the carve — accepted to a possible ink-edge kiss", () => {
    const nearest = (xs: readonly number[]) => {
      const g = sampleGrid(xs);
      const levels = furrowLevels(refOf(xs));
      const best = mle(xs);
      const sx = bandX(best.mu), sy = bandY(best.sigma);
      let minD = Infinity;
      for (const p of furrowChains(g, levels[levels.length - 1]).chains.flat()) {
        minD = Math.min(minD, Math.hypot(p[0] - sx, p[1] - sy));
      }
      return minD;
    };
    // Printer: 6.862 (clean) / 7.433 (dirty) from the star centre; minus the star's reach 6 →
    // 0.862 / 1.433 centre-to-centreline. With ink half-widths (~0.55 furrow + ~0.6 star outline)
    // a possible ≤ ~0.25 px kiss at the tightest clean-day spot reads as the carved tip touching
    // its first ring — accepted and documented, pinned here so any geometry drift shows up.
    expect(nearest(clean)).toBeCloseTo(6.862, 2);
    expect(nearest(dirty)).toBeCloseTo(7.433, 2);
  });

  it("on day one the carve shows inside the handle ring", () => {
    const bc = mle(clean);
    const gap = Math.hypot(bandX(1) - bandX(bc.mu), bandY(0.7) - bandY(bc.sigma));
    expect(gap + STAR_R).toBeLessThan(HANDLE_R);  // ≈ 7.9 < 9 — printer's 1.9 px gap
  });
});
```

## Why these numbers

- **The window is the day's own.** Clean ref −18.8924, dirty −38.7931; six half-nat rungs sit
  between 1.5 and 4.5 nats below each day's best, so the rings always embrace the star at a
  readable depth whatever the day. On the heavy day the field re-ploughs around *its* best — the
  copy claims nothing about the valley narrowing (the sack day's σ̂ grows to 0.92; P82's false
  claim is dead here too). The balance above tells the cost story; the map tells the shape story.
- **Chained loops, not per-segment strokes.** The engine drops segments ≤ 0.5 px before `ink.add`,
  and a non-closed 2-point stroke renders zero-width at both ends — per-segment stroking yields
  pinched beads with gaps. A closed outline resamples and swells along the house run/pinch, keeping
  every width above minW 0.16 (worst case ≈ 0.23): six ink entries whatever the point count
  (76…42 per ring). The deterministic walk makes the cut reproducible: same day → same geometry,
  so keyed recuts never show a shimmer.
- **Recut behaviour.** The field is keyed on the day alone — dial and carriage drag within a day
  never recut it; the lever flip costs one rebuild plus a full re-plough at the new day's rungs
  (≈ 150k log-density evaluations once, then silent). The handle bucket is two entries rebuilt per
  pixel of travel — trivial at 60 fps; snap below 1e-4 keeps still frames free.
- **Level means the star rests on the carve.** Day one the handle (μ 1, σ 0.7 → (1680, 784.375))
  stands ≈ 1.9 px from the clean carve (1.066, 0.691) with the carve's reach inside the handle
  ring — the reader sees the estimate carved into the field from the first frame, and the centre
  dot marks the control exactly. Step 3's check reads off this picture.
- **Nothing is crossed.** The band (x 1560…1800, y 630…820) sits inside the trimmed frame with a
  20 px left margin holding the σ detent ticks (1553–1560) and a 40 px headroom above; μ ticks hang
  in the strip below the band (820–827); the footnote baseline 850 sits between band bottom and
  frame bottom. The balance's plinth (bottom 570) still clears the frame top (590) by P83's 20;
  P86's rods end at 1490, clearing the left edge by 50 — a right-edge trim touches neither pin.
- **The carve is a carve.** Hatch at tone 0.85 and spacing 2 is deliberately darker than house
  shading — it reads as cut into the field, and its three lines are seed-deterministic across
  rebuilds (printer, 3/3 both days).

## Deviations from the design (recorded)

- The inset's right edge moves 1870 → **1840**: the design's box crossed `borderInk`'s hairline at
  x 1841 and left the border (right 1850) entirely. `LAYOUT.map` now references `MAP_INSET`, owned
  by `draw-map.ts` — one source of truth. P83's `Scene.test.tsx` pins only controls/aria, so the
  trim is safe; the frame centre (1690) carries the footnote.
- The printer's saddle branch returned bare edge-index pairs where every other case returns points.
  No saddle cell occurs on either fixture day — the printer's bounding boxes and single-chain
  counts prove it — so the port maps the same pairs through `eP`: identical behaviour on the plate,
  and no branch that could leak raw indices into the geometry for any other field.

## Steps

1. Create `draw-map.test.ts` exactly as above. Run it: the suite is red — `./draw-map` does not
   exist yet.
2. Create `draw-map.ts` with the source above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/draw-map.test.ts` until green.
3. Apply the six scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/maximum-likelihood/Scene.test.tsx` — P83's four tests are
   still green untouched: no DOM surface changed, and both recuts run inside the registration feed
   the harness already exercises.
4. Run the folder check below — every suite green (P80's model, P81's checks, P83's frame, P84's
   floor, P85's rack, P86's stems, P87's scale, P88's map).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): the furrow map — the day's loss ploughed every half nat